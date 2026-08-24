import { GoogleGenAI } from '@google/genai';
import { formatDateRange, getSeasonFromDate, formatCurrency, sortActivitiesByTime } from '../types/trip';
import type { AITripTemplate, PartyType, DayPlan, Activity } from '../types/trip';
import { getRandomPlacePhoto, getCuratedDestination, getDestinationCenterCoordinates } from './destinationsData';
import { logAIGenerationRun } from './aiLogger';
import { api } from './apiClient';

const LOCAL_STORAGE_KEY = 'user_gemini_api_key';

export function getGeminiApiKey(): string {
  const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
  if (stored && stored.trim()) return stored.trim();
  return (import.meta.env.VITE_GEMINI_API_KEY || 'REDACTED').trim();
}

export function saveGeminiApiKey(key: string): void {
  if (key && key.trim()) {
    localStorage.setItem(LOCAL_STORAGE_KEY, key.trim());
  } else {
    localStorage.removeItem(LOCAL_STORAGE_KEY);
  }
}

interface RawGeminiActivity {
  name: string;
  locationName?: string;
  category?: 'sightseeing' | 'food' | 'culture' | 'nature' | 'adventure' | 'wellness' | 'shopping';
  timeOfDay?: 'morning' | 'afternoon' | 'evening' | 'night';
  durationMinutes?: number;
  notes?: string;
  photoUrl?: string;
  lat?: number | string;
  lng?: number | string;
}

interface RawGeminiDay {
  dayNumber: number;
  title?: string;
  theme?: string;
  hotel?: {
    name: string;
    notes?: string;
  };
  activities?: RawGeminiActivity[];
}

interface RawGeminiBlueprint {
  id?: string;
  title: string;
  tagline: string;
  summary?: string;
  style: string;
  pace: 'Relaxed' | 'Balanced' | 'Active';
  budget?: number;
  vibeHighlights?: string[];
  importantLocations?: string[];
  hotel?: {
    name: string;
    notes?: string;
  };
  days: RawGeminiDay[];
}

interface RawGeminiResponse {
  blueprints: RawGeminiBlueprint[];
}

export class AIQuotaExceededError extends Error {
  isQuotaExceeded = true;
  constructor(message = 'Free AI credits expired. You have reached the limit of 5 free AI trip generations.') {
    super(message);
    this.name = 'AIQuotaExceededError';
  }
}

/**
 * Generate 3 live tailored AI trip blueprints using Google Gemini with accurate map coordinates.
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
  const apiKey = getGeminiApiKey();

  // 1. Try calling the secure backend AI generation endpoint first
  try {
    const backendRes = await api.generateAIBlueprints(
      {
        destination,
        daysCount,
        partyType,
        vibes,
        budget,
        specialInstructions,
        startDate,
        endDate,
        centerCoordinates: selectedCoordinates || getDestinationCenterCoordinates(destination)
      },
      apiKey || undefined
    );

    if (backendRes.limitReached || backendRes.error?.toLowerCase().includes('credits expired')) {
      throw new AIQuotaExceededError(backendRes.error || 'Free AI credits expired. You have used all 5 free AI trip generations.');
    }

    if (backendRes.success && backendRes.data?.blueprints && backendRes.data.blueprints.length > 0) {
      console.info('✨ AI Blueprints generated via secure backend proxy');
      // Format blueprints
      const destinationCenter = selectedCoordinates || getDestinationCenterCoordinates(destination);
      return backendRes.data.blueprints.map((bp: any, idx: number) => ({
        id: bp.id || `ai-tpl-${idx + 1}-${Date.now()}`,
        title: bp.title || `The ${destination} Odyssey`,
        tagline: bp.tagline || bp.subtitle || `Tailored ${daysCount}-day itinerary for ${destination}`,
        summary: bp.summary || `Crafted for ${partyType} travelers exploring ${destination}.`,
        style: bp.style || (idx === 0 ? 'Balanced Trail' : idx === 1 ? 'Mindful & Slow' : 'Active Adventure'),
        pace: bp.pace || (idx === 0 ? 'Balanced' : idx === 1 ? 'Relaxed' : 'Active'),
        budget: bp.budget || budget,
        budgetTier: (bp.budget || budget) > 200000 ? 'luxury' : (bp.budget || budget) > 75000 ? 'moderate' : 'budget',
        vibeHighlights: bp.vibeHighlights || bp.highlights || vibes.slice(0, 3),
        keyLocations: bp.keyLocations || bp.highlights || [destination],
        days: (bp.days || []).map((d: any) => ({
          dayNumber: d.dayNumber,
          title: d.title || `Day ${d.dayNumber}`,
          theme: d.theme || 'Discovery',
          activities: sortActivitiesByTime((d.activities || []).map((a: any) => ({
            id: a.id || `act_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
            name: a.name,
            locationName: a.locationName || destination,
            category: a.category || 'sightseeing',
            coordinates: a.coordinates || destinationCenter,
            durationMinutes: a.durationMinutes || 90,
            timeOfDay: a.timeOfDay || 'morning',
            notes: a.notes || undefined,
            photoUrl: a.photoUrl || getRandomPlacePhoto(a.name, a.category || 'sightseeing')
          })))
        })),
        specialInstructions: specialInstructions?.trim() || undefined,
        startDate,
        endDate,
        centerCoordinates: destinationCenter
      }));
    }
  } catch (backendErr: any) {
    if (backendErr instanceof AIQuotaExceededError || backendErr?.isQuotaExceeded) {
      throw backendErr;
    }
    console.warn('[AI Proxy] Backend AI generation not available, falling back to client-side...', backendErr);
  }

  // 2. Client-side fallback if key is present
  if (!apiKey) {
    const err = new Error('AI generation is momentarily busy.');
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

  // Determine true destination center coordinates
  const curated = getCuratedDestination(destination);
  const destinationCenter = selectedCoordinates || (curated ? curated.center : getDestinationCenterCoordinates(destination));
  const baseLat = destinationCenter[0];
  const baseLng = destinationCenter[1];

  const hasSpecialInstructions = !!(specialInstructions && specialInstructions.trim());
  const formattedDates = formatDateRange(startDate, endDate) || `${daysCount} Days`;
  const { season, monthName, year } = getSeasonFromDate(startDate);

  // Ask AI for the full itinerary length (up to 14 days in detail)
  const targetDaysCount = Math.min(Math.max(daysCount, 1), 14);

  const prompt = `You are a world-class luxury travel curator and master itinerary architect.
Generate exactly 3 distinct, highly realistic, efficient, and 100% NON-REPETITIVE trip blueprint options for:
- Destination: ${destination} (Approx Geographic Center: Lat ${baseLat.toFixed(4)}, Lng ${baseLng.toFixed(4)})
- Trip Length: ${daysCount} Days (Dates: ${formattedDates})
- Season & Timing: ${monthName} ${year} (${season})
- Travel Party: ${partyType}
- Target Vibes: ${vibes.length > 0 ? vibes.join(', ') : 'Highlights, Culture, Local Cuisine'}
- Budget Target: ${formatCurrency(budget, currency)} (${currency.slice(0, 3).toUpperCase()}, excluding flights)
${hasSpecialInstructions ? `- Traveler Special Instructions & Preferences: "${specialInstructions.trim()}"` : ''}

CRITICAL ARCHITECTURE & QUALITY DIRECTIVES:
1. ACCURATE MAP LOCATIONS & COORDINATES:
   - For every activity, provide its true real-world decimal latitude ("lat") and longitude ("lng") situated in ${destination} (in the geographical area of [${baseLat.toFixed(4)}, ${baseLng.toFixed(4)}]).
   - Do NOT default coordinates to Tokyo/Japan unless the destination is in Japan.

2. ZERO REPEATED DAYS OR ACTIVITIES:
   - Every single day from Day 1 to Day ${targetDaysCount} MUST have a completely UNIQUE theme, district, and set of places.
   - NEVER repeat any museum, landmark, neighborhood, restaurant, viewpoint, or activity across different days.
   - Do NOT duplicate Day 1 or cycle through past days. Every day must offer fresh, distinct discoveries.

3. LOGICAL GEOGRAPHICAL CLUSTERING (NO ZIGZAGGING):
   - Within each day, group the morning, afternoon, and evening activities in the SAME neighborhood or adjacent walking/short-transit zone so the traveler enjoys an effortless, efficient flow.

4. 3 DISTINCT BLUEPRINT FLAVORS:
   - Blueprint 1: "Balanced & Iconic Highlights" (The definitive must-sees + balanced pacing, ${formatCurrency(budget, currency)})
   - Blueprint 2: "Mindful Culture & Hidden Corners" (Artisan quarters, tranquil gardens, authentic local life, relaxed pace, ${formatCurrency(budget * 0.85, currency)})
   - Blueprint 3: "Active Adventure & Panoramic Vistas" (High viewpoints, nature trails, vibrant night markets, offbeat spots, active pace, ${formatCurrency(budget * 1.15, currency)})

5. SEASONAL OPTIMIZATION FOR ${monthName.toUpperCase()}:
   - Curate timing, lighting, and activities specifically suited for ${monthName} in ${destination} (e.g. comfortable morning weather, best sunset viewpoints, seasonal foods).

6. COMPLETE DAY COVERAGE & STRICT CHRONOLOGICAL ORDER:
   - Provide exactly ${targetDaysCount} day objects in "days" for each blueprint.
   - Each day MUST contain 3 distinct places strictly ordered by time: "morning" -> "afternoon" -> "evening" (or "night").
   - "name": Exact real-world place or landmark name (e.g. "Hoan Kiem Lake & Ngoc Son Temple", "Old Quarter Street Food Walk", "West Lake Sunset Promenade").
   - "locationName": Specific neighborhood/area in ${destination}.
   - "category": "sightseeing"|"food"|"culture"|"nature"|"adventure"|"wellness"|"shopping".
   - "timeOfDay": "morning"|"afternoon"|"evening"|"night".
   - "durationMinutes": realistic duration in minutes (e.g. 90, 120, 150).
   - "notes": Concise format: "Activities: [What to do]\\nTips: [Practical tip / best time]".
   - "lat", "lng": Accurate decimal coordinates for this place in ${destination}.
   - Do NOT include hotel bookings or flights.

Return ONLY strict valid JSON matching this schema:
{
  "blueprints": [
    {
      "title": "Bespoke ${destination} Highlights",
      "tagline": "Iconic landmarks and culinary gems",
      "summary": "Crafted for ${partyType} travelers seeking a rich balance of culture and cuisine in ${monthName}.",
      "style": "Highlights Trail",
      "pace": "Balanced",
      "budget": ${Math.round(budget)},
      "vibeHighlights": ["Highlights", "Culture", "Local Food"],
      "importantLocations": ["Landmark 1", "District 2", "Viewpoint 3", "Market 4"],
      "days": [
        {
          "dayNumber": 1,
          "title": "Day 1: Historic Heart & Royal Heritage",
          "theme": "Historic Heart",
          "activities": [
            {
              "name": "Specific Iconic Place Name",
              "locationName": "Neighborhood Name",
              "category": "sightseeing",
              "timeOfDay": "morning",
              "durationMinutes": 120,
              "notes": "Activities: Explore the main halls and courtyards.\\nTips: Arrive at opening for tranquil morning light.",
              "lat": ${baseLat.toFixed(4)},
              "lng": ${baseLng.toFixed(4)}
            },
            {
              "name": "Artisan Lunch & Food Hall",
              "locationName": "Neighborhood Name",
              "category": "food",
              "timeOfDay": "afternoon",
              "durationMinutes": 90,
              "notes": "Activities: Sample seasonal specialties.\\nTips: Try the signature chef tasting plates.",
              "lat": ${(baseLat + 0.003).toFixed(4)},
              "lng": ${(baseLng - 0.002).toFixed(4)}
            },
            {
              "name": "Panoramic Sunset Promenade",
              "locationName": "River/Hilltop District",
              "category": "sightseeing",
              "timeOfDay": "evening",
              "durationMinutes": 120,
              "notes": "Activities: Enjoy panoramic golden hour views.\\nTips: Best photography viewpoint from the eastern terrace.",
              "lat": ${(baseLat - 0.004).toFixed(4)},
              "lng": ${(baseLng + 0.005).toFixed(4)}
            }
          ]
        }
      ]
    }
  ]
}`;

  // Candidate models prioritized for maximum speed and cost efficiency
  const candidateModels = [
    'gemini-2.5-flash',
    'gemini-3.7-flash',
    'gemini-3.5-flash-lite',
    'gemini-3.1-flash-lite',
    'gemini-3-flash-preview',
    'gemini-3.5-flash',
    'gemini-3.6-flash'
  ];

  let rawText = '';
  let successfulModel = 'gemini-3.5-flash-lite';
  let lastError: any = null;

  for (const modelName of candidateModels) {
    try {
      console.info(`[TripTrail AI] Requesting high-speed blueprint generation with ${modelName}...`);
      const ai = new GoogleGenAI({ apiKey });

      const is37 = modelName === 'gemini-3.7-flash';
      const genConfig: any = {
        temperature: 0.7,
        responseMimeType: 'application/json'
      };

      // Set low/light thinking budget (1024 tokens) for Gemini 3.7 Flash
      if (is37) {
        genConfig.thinkingConfig = {
          thinkingBudget: 1024
        };
      }

      const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: genConfig
      });

      if (response && response.text && response.text.trim()) {
        rawText = response.text;
        successfulModel = modelName;
        console.info(`[TripTrail AI] Successfully generated blueprints with ${modelName} in ${Date.now() - startTime}ms`);
        break;
      }
    } catch (err: any) {
      lastError = err;
      console.warn(`[TripTrail AI] Model ${modelName} failed (${err?.status || err?.message}) - cascading to next model...`);
    }
  }

  if (!rawText.trim()) {
    const errorMsg = lastError?.message || (lastError?.status ? `HTTP ${lastError.status}` : 'All Gemini candidate models failed (quota/unavailable)');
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
      model: 'cascade-exhausted',
      errorMessage: errorMsg
    });
    throw new Error(errorMsg);
  }

  const cleanedJson = rawText
    .replace(/```json/gi, '')
    .replace(/```/g, '')
    .trim();

  let parsed: RawGeminiResponse;
  try {
    parsed = JSON.parse(cleanedJson);
  } catch (parseErr: any) {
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
      model: successfulModel,
      errorMessage: `JSON Parse Failure: ${parseErr.message}`
    });
    throw new Error(`JSON Parse Failure: ${parseErr.message}`);
  }

  if (!parsed.blueprints || !Array.isArray(parsed.blueprints) || parsed.blueprints.length === 0) {
    const err = new Error('Invalid blueprints array received from AI');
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
      model: successfulModel,
      errorMessage: err.message
    });
    throw err;
  }

  const durationMs = Date.now() - startTime;

  // Track global place names to guarantee 100% uniqueness across days
  const fallbackThemes = [
    'Heritage & Royal Monuments',
    'Old Town Alleys & Hidden Courtyards',
    'Scenic Waterfront & Sunset Promenade',
    'Botanical Sanctuary & Hilltop Views',
    'Artisan Quarter & Local Crafts',
    'Culinary Trails & Night Markets',
    'Mountain Terraces & Forest Walks',
    'Modern Architecture & Skylines',
    'Cultural Museums & Historic Plazas',
    'Lakeside Retreat & Tranquil Gardens',
    'Panoramic Viewpoints & Sunset Dining',
    'Neighborhood Immersion & Cafe Culture',
    'Scenic Excursion & Natural Wonders',
    'Farewell Highlights & Souvenir Trail'
  ];

  // Map to strongly-typed AITripTemplate[]
  const results: AITripTemplate[] = parsed.blueprints.slice(0, 3).map((bp, bpIdx) => {
    const templateBudget = bp.budget || Math.round(budget * (bpIdx === 1 ? 0.85 : bpIdx === 2 ? 1.15 : 1));
    const mappedDays: DayPlan[] = [];
    const sourceDays = bp.days || [];
    const usedPlaceNames = new Set<string>();

    for (let dayIdx = 0; dayIdx < daysCount; dayIdx++) {
      const dayNumber = dayIdx + 1;
      const sourceDay = sourceDays[dayIdx];

      let activities: Activity[] = [];

      if (sourceDay && sourceDay.activities && sourceDay.activities.length > 0) {
        activities = sourceDay.activities.map((act, actIdx) => {
          const actCategory = (['sightseeing', 'food', 'culture', 'nature', 'adventure', 'wellness', 'shopping'].includes(act.category || '')
            ? act.category
            : 'sightseeing') as Activity['category'];

          const actTime = (['morning', 'afternoon', 'evening'].includes(act.timeOfDay || '')
            ? act.timeOfDay
            : actIdx === 0 ? 'morning' : actIdx === 1 ? 'afternoon' : 'evening') as Activity['timeOfDay'];

          // Parse and validate real-world coordinates from AI
          const parsedLat = typeof act.lat === 'number' ? act.lat : parseFloat(String(act.lat || ''));
          const parsedLng = typeof act.lng === 'number' ? act.lng : parseFloat(String(act.lng || ''));
          const isValidCoord = !isNaN(parsedLat) && !isNaN(parsedLng) &&
            parsedLat >= -90 && parsedLat <= 90 &&
            parsedLng >= -180 && parsedLng <= 180 &&
            (parsedLat !== 0 || parsedLng !== 0);

          const finalLat = isValidCoord ? parsedLat : baseLat + (dayIdx * 0.006) + (actIdx * 0.003);
          const finalLng = isValidCoord ? parsedLng : baseLng + (dayIdx * 0.005) - (actIdx * 0.002);

          const actName = act.name && !usedPlaceNames.has(act.name.toLowerCase())
            ? act.name
            : `${act.name || 'Signature Experience'} (Day ${dayNumber})`;

          usedPlaceNames.add(actName.toLowerCase());

          const photoUrl = (act.photoUrl && act.photoUrl.startsWith('http'))
            ? act.photoUrl
            : getRandomPlacePhoto(actName, actCategory);

          return {
            id: `ai-act-${bpIdx + 1}-${dayNumber}-${actIdx + 1}-${Date.now()}`,
            name: actName,
            locationName: act.locationName || destination,
            category: actCategory,
            coordinates: [finalLat, finalLng],
            durationMinutes: act.durationMinutes || (actCategory === 'food' ? 90 : 120),
            timeOfDay: actTime,
            notes: act.notes || 'Activities: Explore the area.\nTips: Wear comfortable shoes.',
            photoUrl,
            booking: undefined
          };
        });
      } else {
        // If AI returned fewer days than requested, generate unique non-repeating themed days
        const theme = fallbackThemes[dayIdx % fallbackThemes.length];
        const times: ('morning' | 'afternoon' | 'evening')[] = ['morning', 'afternoon', 'evening'];
        const subCategories: Activity['category'][] = ['culture', 'food', 'sightseeing'];

        activities = times.map((time, actIdx) => {
          const cat = subCategories[actIdx];
          const actName = `${destination} ${theme} - ${time === 'morning' ? 'Discovery' : time === 'afternoon' ? 'Experience' : 'Sunset Trail'}`;
          const lat = baseLat + (dayIdx * 0.007) + (actIdx * 0.003);
          const lng = baseLng + (dayIdx * 0.005) - (actIdx * 0.002);

          return {
            id: `ai-ext-${bpIdx + 1}-${dayNumber}-${actIdx + 1}-${Date.now()}`,
            name: actName,
            locationName: `${destination} - ${theme}`,
            category: cat,
            coordinates: [lat, lng],
            durationMinutes: cat === 'food' ? 90 : 120,
            timeOfDay: time,
            notes: `Activities: Immerse in ${theme.toLowerCase()}.\nTips: Perfect for ${partyType} travelers in ${monthName}.`,
            photoUrl: getRandomPlacePhoto(actName, cat),
            booking: undefined
          };
        });
      }

      const dayTitle = sourceDay?.title && sourceDay.title.trim()
        ? sourceDay.title
        : `Day ${dayNumber}: ${fallbackThemes[dayIdx % fallbackThemes.length]}`;

      const dayTheme = sourceDay?.theme && sourceDay.theme.trim()
        ? sourceDay.theme
        : fallbackThemes[dayIdx % fallbackThemes.length];

      mappedDays.push({
        dayNumber,
        title: dayTitle,
        theme: dayTheme,
        activities: sortActivitiesByTime(activities),
        notes: `Tailored pace for ${partyType} travelers visiting in ${monthName}.`
      });
    }

    const placesList = (bp.importantLocations && bp.importantLocations.length > 0)
      ? bp.importantLocations
      : Array.from(new Set(mappedDays.flatMap(d => d.activities.map(a => a.name.split(' (')[0].trim())))).slice(0, 6);

    return {
      id: bp.id || `gemini-tpl-${bpIdx + 1}-${Date.now()}`,
      title: bp.title || `The ${destination} Odyssey`,
      tagline: bp.tagline || `Tailored ${daysCount}-day itinerary for ${destination}`,
      summary: bp.summary || `A personalized ${daysCount}-day journey crafted for ${partyType} travelers in ${destination}, balancing iconic sights and local treasures within ${formatCurrency(templateBudget, currency)} budget.`,
      style: bp.style || (bpIdx === 0 ? 'Balanced Trail' : bpIdx === 1 ? 'Mindful & Slow' : 'Active Adventure'),
      pace: bp.pace || (bpIdx === 0 ? 'Balanced' : bpIdx === 1 ? 'Relaxed' : 'Active'),
      budget: templateBudget,
      budgetTier: templateBudget > 200000 ? 'luxury' : templateBudget > 75000 ? 'moderate' : 'budget',
      vibeHighlights: bp.vibeHighlights && bp.vibeHighlights.length > 0 ? bp.vibeHighlights : vibes.slice(0, 3),
      keyLocations: placesList,
      days: mappedDays,
      specialInstructions: specialInstructions?.trim() || undefined,
      startDate,
      endDate,
      centerCoordinates: destinationCenter
    };
  });

  // Log successful run
  logAIGenerationRun({
    destination,
    daysCount,
    startDate,
    endDate,
    partyType,
    vibes,
    budget,
    specialInstructions,
    durationMs,
    status: 'success',
    model: successfulModel,
    blueprintTitles: results.map(b => b.title)
  });

  return results;
}

