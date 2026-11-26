import { formatDateRange, getSeasonFromDate, formatCurrency, normalizeCurrencyCode, sortActivitiesByTime } from '../types/trip';
import type { AITripTemplate, PartyType, DayPlan, Activity } from '../types/trip';
import { CURATED_DESTINATIONS, getRandomPlacePhoto } from './destinationsData';
import { resolveDestinationCoordinates } from './geocoding';
import { optimizeDayRoute } from './mapAndRouting';
import { logAIGenerationRun } from './aiLogger';
import { api } from './apiClient';
import { fetchRealPlacePhoto, buildGoogleMapsUrl, getContextualFamousPlaces } from './photoAndMapsService';

// ── Post-Generation Coordinate Verification via OpenStreetMap Nominatim ──
// LLMs frequently hallucinate lat/lng values. This function geocodes each
// activity by its real name + destination context against OSM to get verified,
// accurate coordinates that actually point to the real-world place.

const geocodeCache = new Map<string, [number, number] | null>();

async function geocodeSinglePlace(
  placeName: string,
  destination: string,
  baseLat: number,
  baseLng: number,
  locationName: string = ''
): Promise<[number, number] | null> {
  const cacheKey = `${placeName.toLowerCase()}|${destination.toLowerCase()}`;
  if (geocodeCache.has(cacheKey)) {
    return geocodeCache.get(cacheKey)!;
  }

  const insideParen = placeName.match(/\((.*?)\)/)?.[1]?.trim() || '';
  const pureName = placeName.replace(/\(.*?\)/g, '').trim();

  const queries = [
    insideParen && locationName ? `${insideParen}, ${locationName}` : null,
    pureName && locationName ? `${pureName}, ${locationName}` : null,
    locationName ? `${pureName}, ${destination}` : null,
    insideParen ? `${insideParen}, ${destination}` : null,
    pureName || null,
    placeName
  ].filter(Boolean) as string[];

  for (const q of queries) {
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&limit=3&addressdetails=0`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2500);

      const res = await fetch(url, {
        signal: controller.signal,
        headers: { 'Accept-Language': 'en' }
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          // Pick the result closest to the destination center
          let bestResult = data[0];
          let bestDist = Infinity;

          for (const item of data) {
            const lat = parseFloat(item.lat);
            const lng = parseFloat(item.lon);
            if (isNaN(lat) || isNaN(lng)) continue;
            const dist = Math.sqrt(
              Math.pow(lat - baseLat, 2) + Math.pow(lng - baseLng, 2)
            );
            if (dist < bestDist) {
              bestDist = dist;
              bestResult = item;
            }
          }

          const lat = parseFloat(bestResult.lat);
          const lng = parseFloat(bestResult.lon);
          if (!isNaN(lat) && !isNaN(lng)) {
            // Sanity: result should be within ~15° of the destination center (covers nationwide itineraries)
            if (Math.abs(lat - baseLat) <= 15 && Math.abs(lng - baseLng) <= 15) {
              const coords: [number, number] = [lat, lng];
              geocodeCache.set(cacheKey, coords);
              return coords;
            }
          }
        }
      }
    } catch {
      // Silently continue to next query variant
    }
  }

  geocodeCache.set(cacheKey, null);
  return null;
}

/**
 * Batch-geocode and enrich all activities in a template's days:
 * 1. Resolves accurate GPS coordinates from OpenStreetMap Nominatim
 * 2. Fetches real display photographs from Wikimedia / Wikipedia APIs
 * 3. Attaches direct Google Maps location URL
 */
async function enrichAndGeocodeActivities(
  days: DayPlan[],
  destination: string,
  baseLat: number,
  baseLng: number
): Promise<DayPlan[]> {
  const tasks: { dayIdx: number; actIdx: number; name: string; locationName: string; category: string }[] = [];
  for (let di = 0; di < days.length; di++) {
    for (let ai = 0; ai < days[di].activities.length; ai++) {
      const act = days[di].activities[ai];
      tasks.push({
        dayIdx: di,
        actIdx: ai,
        name: act.name,
        locationName: act.locationName,
        category: act.category
      });
    }
  }

  const BATCH_SIZE = 3;
  const BATCH_DELAY_MS = 250;
  const coordResults = new Map<string, [number, number] | null>();
  const photoResults = new Map<string, string>();
  const curatedPlaces = new Map<string, { coordinates: [number, number]; photoUrl: string }>();
  for (const destinationEntry of Object.values(CURATED_DESTINATIONS)) {
    for (const place of destinationEntry.pois) {
      if (Math.abs(place.lat - baseLat) > 15 || Math.abs(place.lng - baseLng) > 15) continue;
      curatedPlaces.set(place.name.toLowerCase().trim(), {
        coordinates: [place.lat, place.lng],
        photoUrl: place.photoUrl
      });
    }
  }

  const geocodeAll = async () => {
    for (let i = 0; i < tasks.length; i += BATCH_SIZE) {
      const batch = tasks.slice(i, i + BATCH_SIZE);
      const results = await Promise.all(batch.map(t => {
        const curated = curatedPlaces.get(t.name.toLowerCase().trim());
        return curated
          ? Promise.resolve(curated.coordinates)
          : geocodeSinglePlace(t.name, destination, baseLat, baseLng, t.locationName);
      }));
      batch.forEach((t, idx) => coordResults.set(`${t.dayIdx}-${t.actIdx}`, results[idx]));
      if (i + BATCH_SIZE < tasks.length) {
        await new Promise(resolve => setTimeout(resolve, BATCH_DELAY_MS));
      }
    }
  };

  const fetchAllPhotos = async () => {
    for (let i = 0; i < tasks.length; i += BATCH_SIZE) {
      const batch = tasks.slice(i, i + BATCH_SIZE);
      const results = await Promise.all(batch.map(t => {
        const curated = curatedPlaces.get(t.name.toLowerCase().trim());
        return curated?.photoUrl
          ? Promise.resolve(curated.photoUrl)
          : fetchRealPlacePhoto(t.name, t.locationName || destination, t.category);
      }));
      batch.forEach((t, idx) => {
        if (results[idx]) photoResults.set(`${t.dayIdx}-${t.actIdx}`, results[idx]);
      });
    }
  };

  // Both enrichments are independent. A slow photo lookup should not stall geocoding.
  await Promise.all([geocodeAll(), fetchAllPhotos()]);

  // Apply verified coordinates, real photo, and Google Maps URL back to activities
  return days.map((day, di) => ({
    ...day,
    activities: day.activities.map((act, ai) => {
      const key = `${di}-${ai}`;
      const verified = coordResults.get(key) || act.coordinates;
      const realPhoto = photoResults.get(key) || act.photoUrl;
      const googleMapsUrl = buildGoogleMapsUrl(act.name, act.locationName || destination, verified);

      return {
        ...act,
        coordinates: verified,
        photoUrl: realPhoto,
        googleMapsUrl
      };
    })
  }));
}

const GROQ_STORAGE_KEY = 'user_groq_api_key';

export function getGroqApiKey(): string {
  const stored = localStorage.getItem(GROQ_STORAGE_KEY);
  if (stored && stored.trim()) return stored.trim();
  return '';
}

export function saveGroqApiKey(key: string): void {
  if (key && key.trim()) {
    localStorage.setItem(GROQ_STORAGE_KEY, key.trim());
  } else {
    localStorage.removeItem(GROQ_STORAGE_KEY);
  }
}

// Legacy aliases for backward compatibility
export const getGeminiApiKey = getGroqApiKey;
export const saveGeminiApiKey = saveGroqApiKey;

interface RawActivity {
  name: string;
  locationName?: string;
  category?: 'sightseeing' | 'food' | 'culture' | 'nature' | 'adventure' | 'wellness' | 'shopping';
  placeType?: string;
  rating?: number;
  openingHours?: string;
  priceLevel?: string;
  timeOfDay?: 'morning' | 'afternoon' | 'evening' | 'night';
  durationMinutes?: number;
  notes?: string;
  photoUrl?: string;
  lat?: number | string;
  lng?: number | string;
}

interface RawDay {
  dayNumber: number;
  title?: string;
  theme?: string;
  hotel?: {
    name: string;
    notes?: string;
  };
  activities?: RawActivity[];
}

interface RawBlueprint {
  id?: string;
  title: string;
  tagline: string;
  summary?: string;
  style: string;
  pace: 'Relaxed' | 'Balanced' | 'Active';
  budget?: number;
  vibeHighlights?: string[];
  importantLocations?: string[];
  keyLocations?: string[];
  hotel?: {
    name: string;
    notes?: string;
  };
  days: RawDay[];
}

const GROQ_CANDIDATE_MODELS = [
  'openai/gpt-oss-120b',
  'qwen/qwen3.8-27b',
  'openai/gpt-oss-20b',
  'qwen/qwen3.6-27b'
];

/**
 * Intelligent parameter calibration for extreme days and unrealistic budgets.
 */
export interface CalibratedParams {
  calibratedDays: number;
  calibratedBudget: number;
  calibrationNote?: string;
}

export function calibrateTripParameters(
  destination: string,
  requestedDays: number,
  requestedBudget: number,
  currency: string
): CalibratedParams {
  let calibratedDays = requestedDays;
  let calibratedBudget = requestedBudget;
  const notes: string[] = [];

  // 1. Extreme Days Calibration
  if (calibratedDays <= 0) {
    calibratedDays = 3;
    notes.push('Trip duration set to 3 days (ideal explorer baseline).');
  } else if (calibratedDays > 14) {
    calibratedDays = 10;
    notes.push(`Trip duration optimized to a 10-day comprehensive circuit for ${destination} to cover prime highlights without fatigue.`);
  }

  // 2. Extreme Budget Calibration
  const currCode = (currency || 'INR').toUpperCase();
  let minDailyRate = 2500; // INR baseline
  let luxuryDailyRate = 45000; // INR luxury

  if (currCode === 'USD' || currCode === 'EUR' || currCode === 'GBP' || currCode === 'AUD' || currCode === 'CAD' || currCode === 'SGD' || currCode === 'AED') {
    minDailyRate = 65;
    luxuryDailyRate = 1200;
  } else if (currCode === 'JPY') {
    minDailyRate = 8500;
    luxuryDailyRate = 150000;
  } else if (currCode === 'THB') {
    minDailyRate = 1600;
    luxuryDailyRate = 35000;
  }

  const minTripFloor = minDailyRate * calibratedDays;
  const luxuryTripCeiling = luxuryDailyRate * calibratedDays;

  if (calibratedBudget <= 0 || calibratedBudget < minTripFloor * 0.4) {
    calibratedBudget = minTripFloor;
    notes.push(`Budget calibrated to a realistic explorer tier for ${destination} (${formatCurrency(calibratedBudget, currency)}).`);
  } else if (calibratedBudget > luxuryTripCeiling * 8) {
    calibratedBudget = luxuryTripCeiling;
    notes.push(`Budget optimized to an ultra-luxury 5-star experience tier (${formatCurrency(calibratedBudget, currency)}).`);
  }

  return {
    calibratedDays,
    calibratedBudget,
    calibrationNote: notes.length > 0 ? notes.join(' ') : undefined
  };
}

function buildSingleBlueprintPrompt(
  destination: string,
  _baseLat: number,
  _baseLng: number,
  daysCount: number,
  formattedDates: string,
  monthName: string,
  year: number,
  season: string,
  partyType: PartyType,
  vibes: string[],
  budget: number,
  currency: string,
  paceType?: 'balanced' | 'fast',
  specialInstructions?: string,
  famousLandmarksSeed: string[] = []
): string {
  const isFastPace = paceType ? paceType === 'fast' : daysCount < 7;
  const seed = famousLandmarksSeed.length > 0
    ? `\nMANDATORY MUST-FEATURE LANDMARKS IN ${destination.toUpperCase()}: [${famousLandmarksSeed.slice(0, 15).join(', ')}]. Feature these signature landmarks across the days!`
    : '';

  const paceInstructions = isFastPace
    ? '4. FAST-PACED ITINERARY (< 7 Days): Include a lot of places (4-5 top places/activities per day) with high energy, early starts, landmark-packed afternoons, and vibrant evening spots.'
    : '4. MODERATE-PACED ITINERARY (>= 7 Days): Include a bit of lesser places per day (2-3 top places/activities per day) allowing deeper exploration, relaxed transit between regions, and no travel burnout on longer journeys.';

  return `Expert destination architect for ${destination}.
PRIMARY REQUIREMENT — TRIPADVISOR & GOOGLE MAPS TOP 10 FAMOUS ATTRACTIONS ONLY:
Design a premier, high-fidelity day-by-day itinerary with exact map locations, authentic star ratings, location categories, and signature landmark photography.
STRICT RULES:
1. ONLY WORLD-FAMOUS SIGNATURE PLACES: Every "name" must be an iconic signature attraction travelers visit (e.g. "Hoàn Kiếm Lake", "Nhà Thờ Lớn Hà Nội (St. Joseph's Cathedral)", "Golden Bridge (Ba Na Hills)", "Dragon Bridge", "Independence Palace", "Eiffel Tower", "Colosseum", "Senso-ji"). Include native name + English in parentheses where applicable.${seed}
2. GEOGRAPHIC PROGRESSION (NO BACKTRACKING):
   - For multi-city / country tours (e.g. Vietnam, Japan, Italy): Group consecutive days by region in logical geographic sequence (e.g. For Vietnam: Hanoi -> Halong Bay -> Hoi An -> Da Nang -> Ho Chi Minh City -> Mekong Delta).
   - Format Day title as: "Day X: {Region/City} – {Theme}" (e.g. "Day 1: Hanoi – The Old Quarter & Lakes", "Day 7: Da Nang – Modern Wonders & Coastal Sights").
3. REAL GOOGLE MAPS METADATA:
   - "rating": real Google rating (e.g. 4.3 to 4.8)
   - "placeType": specific location type (e.g. "Historical landmark", "Place of worship", "Island", "Lake", "Buddhist temple", "Tourist attraction", "Scenic spot", "Beach", "Bridge", "Museum", "Market", "Restaurant", "Nightclub", "Performing arts theater")
   - "timeOfDay": "morning" | "afternoon" | "evening"
   - "durationMinutes": time required to visit in minutes (e.g. 60, 90, 120, 180, 240, 480)
   - "notes": concise 1-2 sentence actionable description of what to experience.
   - "lat", "lng": accurate GPS coordinates.
${paceInstructions}

${daysCount}-day trip: ${destination}, ${formattedDates}, ${monthName} ${year} (${season}), ${partyType}, ${formatCurrency(budget, currency)} (${currency}), Vibes: ${vibes.length > 0 ? vibes.join(', ') : 'Iconic Landmarks, Culture, Highlights'}${specialInstructions ? `, Notes: "${specialInstructions}"` : ''}

Return ONLY valid JSON matching this schema:
{"blueprint":{"title":"str","tagline":"str","summary":"str","style":"Curated Itinerary","pace":"${isFastPace ? 'Active' : 'Moderate'}","budget":${Math.round(budget)},"vibeHighlights":["str"],"keyLocations":["str"],"days":[{"dayNumber":1,"title":"City – Regional Theme","theme":"str","activities":[{"name":"Official Landmark Name (English Name)","locationName":"District/Area, ${destination}","category":"sightseeing","placeType":"Island","rating":4.8,"timeOfDay":"morning","durationMinutes":120,"notes":"1-2 sentence highlight of what to see.","lat":0.0,"lng":0.0}]}]}}`;
}



async function callGroqSingleBlueprint(
  groqKey: string,
  destination: string,
  baseLat: number,
  baseLng: number,
  daysCount: number,
  partyType: PartyType,
  vibes: string[],
  budget: number,
  currency: string,
  paceType: 'balanced' | 'fast',
  formattedDates: string,
  monthName: string,
  year: number,
  season: string,
  specialInstructions?: string,
  famousLandmarksSeed: string[] = []
): Promise<RawBlueprint | null> {
  const prompt = buildSingleBlueprintPrompt(
    destination,
    baseLat,
    baseLng,
    daysCount,
    formattedDates,
    monthName,
    year,
    season,
    partyType,
    vibes,
    budget,
    currency,
    paceType,
    specialInstructions,
    famousLandmarksSeed
  );

  for (const model of GROQ_CANDIDATE_MODELS) {
    try {
      console.info(`⚡ [Groq AI] Generating ${paceType} blueprint with ${model}...`);
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${groqKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model,
          messages: [
            {
              role: 'system',
              content: 'Return ONLY valid JSON. Every place name must be a real Google Maps location. No generic/placeholder names. Include lat/lng.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          response_format: { type: 'json_object' },
          max_tokens: 4096,
          temperature: 0.3
        })
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson?.error?.message || `HTTP ${response.status}`);
      }

      const data = await response.json();
      const content = data?.choices?.[0]?.message?.content;
      if (content && content.trim()) {
        const clean = content.replace(/```json/gi, '').replace(/```/g, '').trim();
        const parsed = JSON.parse(clean);
        const bp: RawBlueprint = parsed.blueprint || parsed.blueprints?.[0] || parsed;
        if (bp && bp.days && bp.days.length > 0) {
          return bp;
        }
      }
    } catch (err: any) {
      console.warn(`[Groq AI] Model ${model} failed for ${paceType} plan (${err?.message || err})`);
    }
  }

  return null;
}

async function mapRawBlueprintToTemplate(
  bp: RawBlueprint,
  destination: string,
  partyType: PartyType,
  vibes: string[],
  budget: number,
  currency: string,
  _paceType?: 'balanced' | 'fast',
  startDate?: string,
  endDate?: string,
  specialInstructions?: string,
  destinationCenter: [number, number] = [0, 0],
  baseLat: number = 0,
  baseLng: number = 0,
  monthName: string = 'Current Season',
  calibrationInfo?: CalibratedParams
): Promise<AITripTemplate> {
  const defaultPace: 'Balanced' | 'Active' = 'Active';
  const defaultStyle = 'Curated Itinerary';
  const templateBudget = bp.budget || budget;

  // Banned generic name patterns — if the LLM sneaks through generic names, filter them out
  const BANNED_PATTERNS = [
    /^historic\s/i, /^local\s/i, /^nearby\s/i, /^famous\s/i, /^popular\s/i,
    /^traditional\s/i, /^ancient\s/i, /^scenic\s/i, /^cultural\s/i,
    /^heritage\s/i, /^city\s+(park|center|museum|market)/i,
    /discovery\s*trail/i, /experience\s*center/i, /sunset\s*trail/i,
    /serene\s*lake/i, /sunrise\s*point/i, /riverside\s*walk/i,
    /old\s*town\s*square$/i, /night\s*market\s*area$/i
  ];
  const isGenericName = (name: string) => BANNED_PATTERNS.some(p => p.test(name.trim()));

  const usedPlaceNames = new Set<string>();
  const mappedDays: DayPlan[] = (bp.days || []).map((sourceDay, dayIdx) => {
    const dayNumber = sourceDay.dayNumber || dayIdx + 1;
    const activities: Activity[] = (sourceDay.activities || [])
      .filter(act => act.name && !isGenericName(act.name))
      .map((act, actIdx) => {
        const actCategory = (['sightseeing', 'food', 'culture', 'nature', 'adventure', 'wellness', 'shopping'].includes(act.category || '')
          ? act.category
          : 'sightseeing') as Activity['category'];

        const actTime = (['morning', 'afternoon', 'evening'].includes(act.timeOfDay || '')
          ? act.timeOfDay
          : actIdx === 0 ? 'morning' : actIdx === 1 ? 'afternoon' : 'evening') as Activity['timeOfDay'];

        const parsedLat = typeof act.lat === 'number' ? act.lat : parseFloat(String(act.lat || ''));
        const parsedLng = typeof act.lng === 'number' ? act.lng : parseFloat(String(act.lng || ''));

        // LLM coordinates as initial fallback (will be overwritten by geocoding verification)
        const isReasonable = !isNaN(parsedLat) && !isNaN(parsedLng) &&
          Math.abs(parsedLat - baseLat) <= 3 && Math.abs(parsedLng - baseLng) <= 3 &&
          (parsedLat !== 0 || parsedLng !== 0);

        const finalLat = isReasonable ? parsedLat : baseLat + (dayIdx * 0.003) + (actIdx * 0.001);
        const finalLng = isReasonable ? parsedLng : baseLng + (dayIdx * 0.002) - (actIdx * 0.001);

        const actName = act.name && !usedPlaceNames.has(act.name.toLowerCase())
          ? act.name
          : `${act.name || 'Attraction'} (Day ${dayNumber})`;
        usedPlaceNames.add(actName.toLowerCase());

        const photoUrl = (act.photoUrl && act.photoUrl.startsWith('http'))
          ? act.photoUrl
          : getRandomPlacePhoto(actName, actCategory);

        const parsedRating = typeof act.rating === 'number'
          ? act.rating
          : (parseFloat(String(act.rating || '')) || (4.4 + ((actIdx * 3 + dayNumber) % 5) * 0.1));

        return {
          id: `ai-act-${dayNumber}-${actIdx + 1}-${Date.now()}`,
          name: actName,
          locationName: act.locationName || destination,
          category: actCategory,
          coordinates: [finalLat, finalLng] as [number, number],
          durationMinutes: act.durationMinutes || (actCategory === 'food' ? 90 : 120),
          timeOfDay: actTime,
          notes: act.notes || '',
          rating: Number(parsedRating.toFixed(1)),
          placeType: act.placeType || (actCategory === 'culture' ? 'Historical landmark' : actCategory === 'food' ? 'Restaurant' : actCategory === 'nature' ? 'Natural feature' : 'Tourist attraction'),
          openingHours: act.openingHours,
          priceLevel: act.priceLevel,
          photoUrl,
          booking: undefined
        };
      });

    return {
      dayNumber,
      title: sourceDay.title || `Day ${dayNumber}: Highlights & Exploration`,
      theme: sourceDay.theme || 'Iconic Landmarks & Culture',
      activities: sortActivitiesByTime(activities),
      notes: `Tailored itinerary for ${partyType} travelers visiting in ${monthName}.`
    };
  });

  // ── POST-GENERATION COORDINATE & REAL PHOTO ENRICHMENT ──
  // 1. Geocode every activity against OpenStreetMap Nominatim for real coordinates
  // 2. Fetch real display photographs from Wikimedia / Wikipedia APIs
  // 3. Attach direct Google Maps links
  console.info(`🗺️ [Enrichment] Verifying coordinates, Google Maps & Wikipedia photos for ${mappedDays.reduce((s, d) => s + d.activities.length, 0)} activities...`);
  const geocodedDays = await enrichAndGeocodeActivities(mappedDays, destination, baseLat, baseLng);

  // Re-run route optimization with verified coordinates
  const optimizedDays = geocodedDays.map(day => ({
    ...day,
    activities: optimizeDayRoute(day.activities)
  }));

  const rawLocations = (bp.keyLocations && bp.keyLocations.length > 0)
    ? bp.keyLocations
    : (bp.importantLocations && bp.importantLocations.length > 0)
    ? bp.importantLocations
    : Array.from(new Set(optimizedDays.flatMap(d => d.activities.map(a => a.name))));

  const placesList = rawLocations
    .map((p: string) => {
      let clean = p.split(' (')[0].split(' - ')[0].trim();
      if (destination && clean.toLowerCase().startsWith(destination.toLowerCase() + ' ')) {
        const stripped = clean.slice(destination.length).trim();
        if (stripped.length >= 3) clean = stripped;
      }
      return clean;
    })
    .filter(Boolean)
    .slice(0, 5);

  const effectiveDaysCount = optimizedDays.length;

  return {
    id: bp.id || `tpl-${Date.now()}`,
    title: bp.title || `The ${destination} Signature Experience`,
    tagline: bp.tagline || `Curated iconic highlights, local culture & vibrant spots`,
    summary: bp.summary || `A personalized ${effectiveDaysCount}-day journey crafted for ${partyType} travelers in ${destination} within ${formatCurrency(templateBudget, currency)} budget.`,
    style: defaultStyle,
    pace: defaultPace,
    budget: templateBudget,
    budgetTier: templateBudget > 200000 ? 'luxury' : templateBudget > 75000 ? 'moderate' : 'budget',
    vibeHighlights: bp.vibeHighlights && bp.vibeHighlights.length > 0 ? bp.vibeHighlights : vibes.slice(0, 3),
    keyLocations: placesList,
    days: optimizedDays,
    specialInstructions: specialInstructions?.trim() || undefined,
    startDate,
    endDate,
    centerCoordinates: destinationCenter,
    calibrationNote: calibrationInfo?.calibrationNote,
    calibratedDays: calibrationInfo?.calibratedDays,
    calibratedBudget: calibrationInfo?.calibratedBudget
  };
}

/**
 * Generate 2 distinct blueprints (Balanced vs Fast Paced) with famous, verified places using Groq Cloud.
 */
export async function callGroqTripBlueprints(
  groqKey: string,
  destination: string,
  daysCount: number,
  partyType: PartyType,
  vibes: string[],
  budget: number,
  currency: string,
  startDate?: string,
  endDate?: string,
  specialInstructions?: string,
  selectedCoordinates?: [number, number]
): Promise<AITripTemplate[] | null> {
  const startTime = Date.now();

  // 1. Dynamic Destination Geocoding
  const destinationCenter = selectedCoordinates || await resolveDestinationCoordinates(destination);
  const baseLat = destinationCenter[0];
  const baseLng = destinationCenter[1];

  // 2. Intelligent Parameter Calibration
  const calibration = calibrateTripParameters(destination, daysCount, budget, currency);
  const effectiveDays = calibration.calibratedDays;
  const effectiveBudget = calibration.calibratedBudget;

  const formattedDates = formatDateRange(startDate, endDate) || `${effectiveDays} Days`;
  const { season, monthName, year } = getSeasonFromDate(startDate);

  // 3. Seed with known iconic landmarks from curated catalog and contextual intelligence
  const contextualPois = await getContextualFamousPlaces(destination, [baseLat, baseLng], [], true);
  const famousLandmarksSeed = contextualPois.map(p => p.name);

  // 4. Generate blueprint (Fast-paced with 4-5 places/day if < 7 days, Moderate with 2-3 places/day if >= 7 days)
  const paceType: 'fast' | 'balanced' = effectiveDays < 7 ? 'fast' : 'balanced';

  const bp = await callGroqSingleBlueprint(
    groqKey,
    destination,
    baseLat,
    baseLng,
    effectiveDays,
    partyType,
    vibes,
    Math.round(effectiveBudget),
    currency,
    paceType,
    formattedDates,
    monthName,
    year,
    season,
    specialInstructions,
    famousLandmarksSeed
  );

  if (!bp) {
    return null;
  }

  const template = await mapRawBlueprintToTemplate(
    bp, destination, partyType, vibes,
    Math.round(effectiveBudget), currency, paceType,
    startDate, endDate, specialInstructions,
    destinationCenter, baseLat, baseLng, monthName, calibration
  );

  const templates: AITripTemplate[] = [template];

  logAIGenerationRun({
    destination,
    daysCount: effectiveDays,
    startDate,
    endDate,
    partyType,
    vibes,
    budget: effectiveBudget,
    specialInstructions,
    durationMs: Date.now() - startTime,
    status: 'success',
    model: 'groq:parallel',
    blueprintTitles: templates.map(b => b.title)
  });

  return templates;
}

/**
 * Generate 2 live tailored AI trip blueprints exclusively powered by Groq.
 */
export async function generateGeminiTripBlueprints(
  destination: string,
  daysCount: number,
  partyType: PartyType,
  vibes: string[],
  budget: number = 75000,
  specialInstructions?: string,
  startDate?: string,
  endDate?: string,
  selectedCoordinates?: [number, number],
  currency: string = 'INR'
): Promise<AITripTemplate[]> {
  const startTime = Date.now();

  // The server owns the provider key and the daily quota. Never call Groq
  // directly from the browser, even if an old local setting contains a key.
  try {
    const cleanCurrency = normalizeCurrencyCode(currency);
    const destinationCenter = selectedCoordinates || await resolveDestinationCoordinates(destination);
    const backendRes = await api.generateAIBlueprints(
      {
        destination,
        daysCount,
        partyType,
        vibes,
        budget,
        currency: cleanCurrency,
        specialInstructions,
        startDate,
        endDate,
        centerCoordinates: destinationCenter
      }
    );

    if (backendRes.limitReached) {
      throw new Error(backendRes.error || 'The AI service is temporarily busy. Please try again in a moment.');
    }
    if (!backendRes.success) {
      throw new Error(backendRes.error || 'AI generation is temporarily unavailable.');
    }

    if (backendRes.success && backendRes.data?.blueprints && backendRes.data.blueprints.length > 0) {
      const calibrationNote = backendRes.data.calibrationNote;
      console.info('✨ AI Blueprints generated via secure backend proxy');
      return backendRes.data.blueprints.slice(0, 2).map((bp: any, idx: number) => ({
        id: bp.id || `ai-tpl-${idx === 0 ? 'balanced' : 'fast'}-${Date.now()}`,
        title: bp.title || (idx === 0 ? `The ${destination} Signature Experience` : `The ${destination} High-Energy Sprint`),
        tagline: bp.tagline || bp.subtitle || (idx === 0 ? `Curated iconic highlights & authentic local culture` : `Action-packed must-see landmarks & vibrant evening spots`),
        summary: bp.summary || `Crafted for ${partyType} travelers exploring ${destination}.`,
        style: bp.style || (idx === 0 ? 'Balanced Trail' : 'Fast-Paced Explorer'),
        pace: bp.pace || (idx === 0 ? 'Balanced' : 'Active'),
        budget: bp.budget || budget,
        budgetTier: (bp.budget || budget) > 200000 ? 'luxury' : (bp.budget || budget) > 75000 ? 'moderate' : 'budget',
        vibeHighlights: bp.vibeHighlights || bp.highlights || vibes.slice(0, 3),
        keyLocations: bp.keyLocations || bp.highlights || [destination],
        days: (bp.days || []).map((d: any, dIdx: number) => ({
          dayNumber: d.dayNumber || dIdx + 1,
          title: d.title || `Day ${d.dayNumber || dIdx + 1}`,
          theme: d.theme || (idx === 0 ? 'Culture & Discovery' : 'Iconic Sights'),
          activities: sortActivitiesByTime((d.activities || []).map((a: any, aIdx: number) => {
            const hasValidCoords = Array.isArray(a.coordinates) &&
              typeof a.coordinates[0] === 'number' &&
              typeof a.coordinates[1] === 'number' &&
              (a.coordinates[0] !== 0 || a.coordinates[1] !== 0);
            const actCoords: [number, number] = hasValidCoords
              ? [a.coordinates[0], a.coordinates[1]]
              : [
                  destinationCenter[0] + (dIdx * 0.004) + (aIdx * 0.002),
                  destinationCenter[1] + (dIdx * 0.003) - (aIdx * 0.002)
                ];
            const actLoc = a.locationName || destination;
            return {
              id: `act_${idx}_${dIdx + 1}_${aIdx + 1}_${Date.now().toString(36)}`,
              name: a.name || `Highlight ${aIdx + 1}`,
              locationName: actLoc,
              category: a.category || 'sightseeing',
              coordinates: actCoords,
              durationMinutes: a.durationMinutes || (idx === 0 ? 120 : 90),
              timeOfDay: a.timeOfDay || 'morning',
              notes: a.notes || undefined,
              costEstimate: a.costEstimate || undefined,
              googleMapsUrl: buildGoogleMapsUrl(a.name || destination, actLoc, actCoords),
              photoUrl: a.photoUrl || getRandomPlacePhoto(a.name || destination, a.category || 'sightseeing')
            };
          }))
        })),
        specialInstructions: specialInstructions?.trim() || undefined,
        startDate,
        endDate,
        centerCoordinates: destinationCenter,
        calibrationNote
      }));
    }
  } catch (error) {
    if (error instanceof Error) throw error;
    throw new Error('AI generation is temporarily unavailable.');
  }

  const err = new Error('AI generation is temporarily unavailable. Please try again later.');
  logAIGenerationRun({
    destination,
    daysCount,
    startDate,
    endDate,
    partyType,
    vibes,
    budget,
    specialInstructions,
    durationMs: Date.now() - startTime,
    status: 'error',
    model: 'none',
    errorMessage: err.message
  });
  throw err;
}

export const generateAITripBlueprints = generateGeminiTripBlueprints;
