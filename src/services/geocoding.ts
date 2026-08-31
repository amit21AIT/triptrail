import { CURATED_DESTINATIONS, GLOBAL_DESTINATIONS_CATALOG, getDestinationCenterCoordinates } from './destinationsData';

export interface PlaceSuggestion {
  id: string;
  name: string;
  locationName: string;
  city?: string;
  country?: string;
  coordinates: [number, number];
  category: 'sightseeing' | 'food' | 'nature' | 'culture' | 'stay' | 'wellness' | 'shopping' | 'adventure';
  photoUrl?: string;
  durationMinutes?: number;
  timeOfDay?: 'morning' | 'afternoon' | 'evening' | 'night';
  description?: string;
  vibeTag?: string;
  type?: string;
  flag?: string;
  placeType?: 'city' | 'town' | 'region' | 'country' | 'island' | 'landmark' | 'poi';
}

export interface DestinationSuggestion {
  id: string;
  name: string;
  locationName: string;
  city?: string;
  country: string;
  type: 'city' | 'town' | 'region' | 'country' | 'island' | 'landmark';
  flag?: string;
  coordinates: [number, number];
  photoUrl: string;
  tagline?: string;
  category?: string;
  vibeTag?: string;
}

// In-memory caches for fast responsive typing and coordinate caching
const placeAutocompleteCache = new Map<string, PlaceSuggestion[]>();
const destAutocompleteCache = new Map<string, DestinationSuggestion[]>();
const destinationCoordinatesCache = new Map<string, [number, number]>();

/**
 * Resolves the true real-world center coordinates [lat, lng] for ANY destination worldwide.
 * Uses local catalogs first, then live OpenStreetMap Nominatim with caching.
 */
export async function resolveDestinationCoordinates(destinationName: string): Promise<[number, number]> {
  if (!destinationName || !destinationName.trim()) {
    return [28.6139, 77.2090]; // New Delhi / Global default
  }

  const clean = destinationName.trim().toLowerCase();
  if (destinationCoordinatesCache.has(clean)) {
    return destinationCoordinatesCache.get(clean)!;
  }

  // 1. Check curated destinations
  for (const [key, dest] of Object.entries(CURATED_DESTINATIONS)) {
    if (clean === key || clean === dest.name.toLowerCase() || clean.includes(key) || key.includes(clean)) {
      destinationCoordinatesCache.set(clean, dest.center);
      return dest.center;
    }
  }

  // 2. Check global destinations catalog
  for (const dest of GLOBAL_DESTINATIONS_CATALOG) {
    if (clean === dest.name.toLowerCase() || clean === dest.country.toLowerCase() || dest.name.toLowerCase().includes(clean)) {
      destinationCoordinatesCache.set(clean, dest.coordinates);
      return dest.coordinates;
    }
  }

  // 3. Live Geocoding via Photon (fast, rate-limit free)
  try {
    const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(destinationName)}&limit=1`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2500);

    const res = await fetch(photonUrl, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      if (data && Array.isArray(data.features) && data.features.length > 0) {
        const coords = data.features[0].geometry?.coordinates;
        if (coords && coords.length >= 2) {
          const latLng: [number, number] = [coords[1], coords[0]];
          destinationCoordinatesCache.set(clean, latLng);
          return latLng;
        }
      }
    }
  } catch (err) {
    console.warn('[Geocoding] Live destination lookup error:', err);
  }

  // 4. Fallback from synchronous catalog dictionary
  const fallbackCoords = getDestinationCenterCoordinates(destinationName);
  destinationCoordinatesCache.set(clean, fallbackCoords);
  return fallbackCoords;
}

// Curated photo keywords matching with high quality Unsplash photography
export function getPhotobankMatch(name: string, category: string): string {
  const q = name.toLowerCase();
  
  if (q.includes('temple') || q.includes('shrine') || q.includes('pagoda') || q.includes('torii') || q.includes('monastery')) {
    return 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=800&q=80';
  }
  if (q.includes('beach') || q.includes('coast') || q.includes('cliff') || q.includes('cove') || q.includes('island') || q.includes('bay')) {
    return 'https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=800&q=80';
  }
  if (q.includes('waterfall') || q.includes('falls') || q.includes('cascade')) {
    return 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=800&q=80';
  }
  if (q.includes('mountain') || q.includes('peak') || q.includes('glacier') || q.includes('alps') || q.includes('crater') || q.includes('volcano')) {
    return 'https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&w=800&q=80';
  }
  if (q.includes('cafe') || q.includes('coffee') || q.includes('bakery') || q.includes('patisserie') || q.includes('tea')) {
    return 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=800&q=80';
  }
  if (q.includes('restaurant') || q.includes('pasta') || q.includes('ramen') || q.includes('bistro') || q.includes('tapas') || q.includes('food') || q.includes('dining') || q.includes('street food')) {
    return 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80';
  }
  if (q.includes('museum') || q.includes('art') || q.includes('gallery') || q.includes('exhibit')) {
    return 'https://images.unsplash.com/photo-1565008447742-97f6f38c985c?auto=format&fit=crop&w=800&q=80';
  }
  if (q.includes('palace') || q.includes('castle') || q.includes('fort') || q.includes('pyramid') || q.includes('ruins') || q.includes('basilica') || q.includes('cathedral') || q.includes('church') || q.includes('tower')) {
    return 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=800&q=80';
  }
  if (q.includes('park') || q.includes('garden') || q.includes('forest') || q.includes('grove') || q.includes('nature') || q.includes('terrace')) {
    return 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80';
  }
  if (q.includes('spa') || q.includes('wellness') || q.includes('springs') || q.includes('bath') || q.includes('pool') || q.includes('retreat')) {
    return 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80';
  }
  if (q.includes('hotel') || q.includes('resort') || q.includes('villa') || q.includes('chalet') || q.includes('stay')) {
    return 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80';
  }
  if (q.includes('market') || q.includes('souk') || q.includes('bazaar') || q.includes('shop') || q.includes('mall')) {
    return 'https://images.unsplash.com/photo-1472851294608-062f824d29cc?auto=format&fit=crop&w=800&q=80';
  }
  
  // Default category images
  const defaults: Record<string, string> = {
    food: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
    nature: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=800&q=80',
    culture: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=800&q=80',
    sightseeing: 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=800&q=80',
    wellness: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80',
    stay: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
    shopping: 'https://images.unsplash.com/photo-1472851294608-062f824d29cc?auto=format&fit=crop&w=800&q=80',
    adventure: 'https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=800&q=80'
  };

  return defaults[category] || 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=800&q=80';
}

function mapOsmTypeToCategory(type?: string, osmClass?: string): { category: 'sightseeing' | 'food' | 'nature' | 'culture' | 'stay' | 'wellness' | 'shopping' | 'adventure'; vibeTag?: string } {
  const t = (type || '').toLowerCase();
  const c = (osmClass || '').toLowerCase();

  if (['nightclub', 'dance', 'bar', 'pub', 'lounge'].includes(t)) {
    return { category: 'culture', vibeTag: 'Nightlife / Club' };
  }
  if (c === 'amenity') {
    if (['restaurant', 'cafe', 'fast_food', 'bar', 'pub', 'food_court', 'bistro', 'bakery', 'ice_cream', 'biergarten'].includes(t)) {
      return { category: 'food', vibeTag: t === 'cafe' ? 'Cafe / Coffee' : 'Restaurant & Dining' };
    }
    if (['place_of_worship', 'theatre', 'arts_centre', 'monastery', 'cinema', 'community_centre'].includes(t)) {
      return { category: 'culture', vibeTag: 'Culture & Arts' };
    }
    if (['spa', 'sauna', 'public_bath', 'massage'].includes(t)) {
      return { category: 'wellness', vibeTag: 'Wellness & Spa' };
    }
  }
  if (c === 'tourism') {
    if (['hotel', 'motel', 'hostel', 'guest_house', 'apartment', 'resort', 'camp_site'].includes(t)) {
      return { category: 'stay', vibeTag: 'Hotel / Stay' };
    }
    if (['museum', 'artwork', 'gallery'].includes(t)) {
      return { category: 'culture', vibeTag: 'Museum & Art' };
    }
    if (['attraction', 'viewpoint', 'theme_park', 'zoo', 'aquarium'].includes(t)) {
      return { category: 'sightseeing', vibeTag: 'Top Attraction' };
    }
  }
  if (c === 'historic') {
    return { category: 'culture', vibeTag: 'Historical Landmark' };
  }
  if (c === 'leisure') {
    if (['park', 'nature_reserve', 'garden', 'dog_park', 'recreation_ground'].includes(t)) {
      return { category: 'nature', vibeTag: 'Park & Outdoors' };
    }
    if (['water_park', 'sports_centre', 'pitch', 'track', 'marina'].includes(t)) {
      return { category: 'adventure', vibeTag: 'Adventure & Sport' };
    }
    if (['nightclub', 'dance', 'bowling_alley', 'amusement_arcade'].includes(t)) {
      return { category: 'culture', vibeTag: 'Nightlife & Entertainment' };
    }
  }
  if (c === 'shop') {
    return { category: 'shopping', vibeTag: 'Shopping & Market' };
  }
  if (c === 'natural') {
    if (['beach', 'peak', 'volcano', 'cliff', 'water', 'bay', 'cave_entrance'].includes(t)) {
      return { category: 'nature', vibeTag: 'Nature & Scenery' };
    }
  }

  return { category: 'sightseeing', vibeTag: 'Attraction' };
}

/**
 * Real-time Autocomplete specifically optimized for Cities, Towns, Regions & Countries (Landing Screen)
 */
export async function searchDestinationsAutocomplete(
  query: string,
  limit = 8,
  signal?: AbortSignal
): Promise<DestinationSuggestion[]> {
  const cleanQ = query.trim();
  if (!cleanQ || cleanQ.length < 2) return [];

  const queryLower = cleanQ.toLowerCase();
  if (destAutocompleteCache.has(queryLower)) {
    return destAutocompleteCache.get(queryLower)!;
  }

  const scoredMatches: { item: DestinationSuggestion; score: number }[] = [];

  const isWordPrefix = (text: string, q: string) => {
    const words = text.toLowerCase().split(/[\s,()/-]+/);
    return words.some(w => w.startsWith(q));
  };

  // 1. Search in GLOBAL_DESTINATIONS_CATALOG (countries, cities, towns, islands, regions)
  GLOBAL_DESTINATIONS_CATALOG.forEach(dest => {
    const nameLower = dest.name.toLowerCase();
    const countryLower = dest.country.toLowerCase();

    const nameExact = nameLower === queryLower;
    const namePrefix = nameLower.startsWith(queryLower);
    const nameWordPrefix = isWordPrefix(dest.name, queryLower);
    const countryExact = countryLower === queryLower;
    const countryPrefix = countryLower.startsWith(queryLower);
    const locWordPrefix = isWordPrefix(dest.locationName, queryLower);

    if (nameExact || namePrefix || nameWordPrefix || countryExact || countryPrefix || locWordPrefix) {
      let score = 30;
      if (nameExact) score += 120;
      else if (namePrefix) score += 80;
      else if (nameWordPrefix) score += 60;

      if (countryExact) score += 90;
      else if (countryPrefix) score += 50;

      if (dest.type === 'country') score += 20;
      else if (dest.type === 'city') score += 15;
      else if (dest.type === 'island') score += 12;
      else if (dest.type === 'town') score += 10;

      scoredMatches.push({
        score,
        item: {
          id: dest.id,
          name: dest.name,
          locationName: dest.locationName,
          city: dest.type === 'city' || dest.type === 'town' ? dest.name : undefined,
          country: dest.country,
          type: dest.type,
          flag: dest.flag,
          coordinates: dest.coordinates,
          photoUrl: dest.coverImage,
          tagline: dest.tagline,
          category: 'sightseeing',
          vibeTag: dest.recommendedVibes[0]
        }
      });
    }
  });

  // 2. Check in CURATED_DESTINATIONS (in case of extras or landmarks)
  Object.values(CURATED_DESTINATIONS).forEach(dest => {
    const nameLower = dest.name.toLowerCase();
    const countryLower = dest.country.toLowerCase();
    const nameExact = nameLower === queryLower;
    const namePrefix = nameLower.startsWith(queryLower);
    const nameWordPrefix = isWordPrefix(dest.name, queryLower);
    const countryExact = countryLower === queryLower;
    const countryPrefix = countryLower.startsWith(queryLower);

    if (!scoredMatches.some(m => m.item.name.toLowerCase() === nameLower)) {
      if (nameExact || namePrefix || nameWordPrefix || countryExact || countryPrefix) {
        let score = 40;
        if (nameExact) score += 100;
        else if (namePrefix) score += 70;
        else if (nameWordPrefix) score += 50;
        if (countryExact) score += 80;
        else if (countryPrefix) score += 40;

        scoredMatches.push({
          score,
          item: {
            id: `curated-${dest.name.toLowerCase().replace(/\s+/g, '-')}`,
            name: dest.name,
            locationName: `${dest.name}, ${dest.country}`,
            city: dest.name,
            country: dest.country,
            type: 'city',
            flag: '📍',
            coordinates: dest.center,
            photoUrl: dest.coverImage,
            tagline: dest.tagline,
            category: 'sightseeing',
            vibeTag: dest.recommendedVibes[0]
          }
        });
      }
    }

    // Check iconic POIs (e.g. "Eiffel Tower" -> "Paris, France")
    dest.pois.forEach((poi, pIdx) => {
      const poiNameLower = poi.name.toLowerCase();
      const poiExact = poiNameLower === queryLower;
      const poiPrefix = poiNameLower.startsWith(queryLower);
      const poiWordPrefix = isWordPrefix(poi.name, queryLower);

      if (poiExact || poiPrefix || poiWordPrefix) {
        let score = 25;
        if (poiExact) score += 80;
        else if (poiPrefix) score += 50;
        else if (poiWordPrefix) score += 35;

        scoredMatches.push({
          score,
          item: {
            id: `landmark-${dest.name.toLowerCase()}-${pIdx}`,
            name: poi.name,
            locationName: `${poi.locationName}, ${dest.name}`,
            city: dest.name,
            country: dest.country,
            type: 'landmark',
            flag: '🏛️',
            coordinates: [poi.lat, poi.lng],
            photoUrl: poi.photoUrl || getPhotobankMatch(poi.name, poi.category),
            tagline: poi.description,
            category: poi.category,
            vibeTag: poi.vibeTag
          }
        });
      }
    });
  });

  // Sort local matches by score descending and deduplicate by name
  scoredMatches.sort((a, b) => b.score - a.score);
  const dedupedLocal = new Map<string, DestinationSuggestion>();
  scoredMatches.forEach(m => {
    const key = `${m.item.name.toLowerCase()}_${m.item.country.toLowerCase()}`;
    if (!dedupedLocal.has(key)) {
      dedupedLocal.set(key, m.item);
    }
  });

  const localResults = Array.from(dedupedLocal.values());
  if (localResults.length >= 6) {
    const finalResults = localResults.slice(0, limit);
    destAutocompleteCache.set(queryLower, finalResults);
    return finalResults;
  }

  // 3. Fallback to Photon API for live international cities / towns (completely rate-limit free)
  try {
    const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(cleanQ)}&limit=${limit}`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);

    if (signal) {
      signal.addEventListener('abort', () => controller.abort());
    }

    const res = await fetch(photonUrl, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      if (data && Array.isArray(data.features) && data.features.length > 0) {
        const liveResults: DestinationSuggestion[] = data.features.map((feature: any) => {
          const props = feature.properties || {};
          const geom = feature.geometry || {};
          const coords = geom.coordinates || [0, 0]; // [lon, lat]
          const lat = coords[1];
          const lon = coords[0];

          const name = props.name || cleanQ;
          const city = props.city || props.town || (props.type === 'city' || props.type === 'town' ? name : undefined);
          const state = props.state || '';
          const country = props.country || '';

          const locParts = [city || name, state, country].filter(Boolean);
          const locationName = Array.from(new Set(locParts)).join(', ');

          const type: 'city' | 'town' | 'region' | 'country' | 'island' =
            props.type === 'country' || props.osm_value === 'country' ? 'country' :
            props.type === 'island' || props.osm_value === 'island' ? 'island' :
            props.type === 'state' || props.type === 'county' || props.type === 'region' ? 'region' :
            props.type === 'village' || props.type === 'town' ? 'town' : 'city';

          return {
            id: `photon-dest-${props.osm_type || 'p'}-${props.osm_id || Math.random()}`,
            name,
            locationName,
            city,
            country,
            type,
            flag: type === 'country' ? '🌍' : type === 'island' ? '🏝️' : type === 'town' ? '🏞️' : '🏙️',
            coordinates: [lat, lon] as [number, number],
            photoUrl: getPhotobankMatch(name || country, 'sightseeing'),
            tagline: `Discover iconic attractions and cultural gems in ${locationName}`,
            category: 'sightseeing',
            vibeTag: type === 'country' ? 'Country Destination' : 'City Destination'
          };
        });

        // Merge results
        localResults.forEach(item => dedupedLocal.set(`${item.name.toLowerCase()}_${item.country.toLowerCase()}`, item));
        liveResults.forEach(item => {
          const key = `${item.name.toLowerCase()}_${item.country.toLowerCase()}`;
          if (!dedupedLocal.has(key)) {
            dedupedLocal.set(key, item);
          }
        });

        const finalMerged = Array.from(dedupedLocal.values()).slice(0, limit);
        destAutocompleteCache.set(queryLower, finalMerged);
        return finalMerged;
      }
    }
  } catch (err: any) {
    if (err.name !== 'AbortError') {
      console.warn('Photon destination lookup error, fallback to local catalog:', err);
    }
  }

  const fallback = localResults.slice(0, limit);
  destAutocompleteCache.set(queryLower, fallback);
  return fallback;
}

/**
 * Intelligent Real-Time Autocomplete Engine for Activities / POIs inside a trip
 */
export async function searchPlacesAutocomplete(
  query: string,
  options?: {
    destinationContext?: string;
    centerCoordinates?: [number, number];
    limit?: number;
    signal?: AbortSignal;
  }
): Promise<PlaceSuggestion[]> {
  const cleanQ = query.trim();
  if (!cleanQ || cleanQ.length < 2) return [];

  const contextLower = (options?.destinationContext || '').toLowerCase().trim();
  const cacheKey = `${cleanQ.toLowerCase()}_${contextLower}`;
  if (placeAutocompleteCache.has(cacheKey)) {
    return placeAutocompleteCache.get(cacheKey)!;
  }

  const queryLower = cleanQ.toLowerCase();
  const scoredMatches: { item: PlaceSuggestion; score: number }[] = [];

  // 1. Check local curated destinations & POIs
  Object.values(CURATED_DESTINATIONS).forEach(dest => {
    const destNameLower = dest.name.toLowerCase();
    const destCountryLower = dest.country.toLowerCase();
    const isContextDest = contextLower && (destNameLower.includes(contextLower) || contextLower.includes(destNameLower));

    // Check Destination match
    if (destNameLower.includes(queryLower) || destCountryLower.includes(queryLower)) {
      let score = 50;
      if (destNameLower.startsWith(queryLower)) score += 30;
      if (isContextDest) score += 40;

      scoredMatches.push({
        score,
        item: {
          id: `dest-${dest.name.toLowerCase().replace(/\s+/g, '-')}`,
          name: dest.name,
          locationName: `${dest.name}, ${dest.country}`,
          city: dest.name,
          country: dest.country,
          coordinates: dest.center,
          category: 'sightseeing',
          photoUrl: dest.coverImage,
          description: dest.tagline,
          vibeTag: dest.recommendedVibes[0] || 'Top Destination',
          placeType: 'city'
        }
      });
    }

    // Check POIs match
    dest.pois.forEach((poi, pIdx) => {
      const poiNameLower = poi.name.toLowerCase();
      const poiLocLower = poi.locationName.toLowerCase();
      const poiDescLower = (poi.description || '').toLowerCase();
      const poiVibeLower = (poi.vibeTag || '').toLowerCase();
      const poiCatLower = poi.category.toLowerCase();

      const matchesName = poiNameLower.includes(queryLower);
      const matchesLoc = poiLocLower.includes(queryLower);
      const matchesDest = destNameLower.includes(queryLower) || destCountryLower.includes(queryLower);
      const matchesDesc = poiDescLower.includes(queryLower) || poiVibeLower.includes(queryLower) || poiCatLower.includes(queryLower);

      if (matchesName || matchesLoc || matchesDest || matchesDesc) {
        let score = 60;
        if (matchesName) {
          score += 40;
          if (poiNameLower.startsWith(queryLower)) score += 25;
        }
        if (isContextDest) {
          score += 60; // Highly prioritize POIs belonging to the current trip's destination
        }
        if (matchesLoc) score += 15;

        scoredMatches.push({
          score,
          item: {
            id: `poi-${dest.name.toLowerCase().replace(/\s+/g, '-')}-${pIdx}`,
            name: poi.name,
            locationName: `${poi.locationName}, ${dest.name}`,
            city: dest.name,
            country: dest.country,
            coordinates: [poi.lat, poi.lng],
            category: poi.category,
            photoUrl: poi.photoUrl || getPhotobankMatch(poi.name, poi.category),
            durationMinutes: poi.durationMinutes,
            timeOfDay: poi.timeOfDay,
            description: poi.description,
            vibeTag: poi.vibeTag,
            placeType: 'poi'
          }
        });
      }
    });
  });

  // Sort local matches by relevance score descending
  scoredMatches.sort((a, b) => b.score - a.score);
  const localMatches = scoredMatches.map(m => m.item);

  // 2. Fetch live results using Photon (Komoot search-as-you-type API powered by OpenStreetMap)
  // Designed specifically for high-speed autocomplete without Nominatim's 1-req/sec 429 rate limit
  try {
    const refCoords = options?.centerCoordinates;
    const hasValidCoords = refCoords && (refCoords[0] !== 0 || refCoords[1] !== 0);

    const limit = options?.limit || 10;
    const biasParam = hasValidCoords ? `&lat=${refCoords[0]}&lon=${refCoords[1]}` : '';
    const searchQuery = cleanQ;
    const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(searchQuery)}${biasParam}&limit=${limit}`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);

    // If caller provided an AbortSignal, abort our controller if caller aborts
    if (options?.signal) {
      options.signal.addEventListener('abort', () => controller.abort());
    }

    const res = await fetch(photonUrl, {
      signal: controller.signal
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      if (data && Array.isArray(data.features) && data.features.length > 0) {
        const liveResults: PlaceSuggestion[] = data.features.map((feature: any) => {
          const props = feature.properties || {};
          const geom = feature.geometry || {};
          const coords = geom.coordinates || [0, 0]; // [lon, lat] in GeoJSON
          const lat = coords[1];
          const lng = coords[0];

          const name = props.name || props.street || cleanQ;
          const { category: cat, vibeTag } = mapOsmTypeToCategory(props.osm_value || props.type, props.osm_key);

          const locationParts = [
            props.district || props.suburb,
            props.city || props.town || props.village || props.county,
            props.state,
            props.country
          ].filter(Boolean);

          const locationName = locationParts.length > 0
            ? locationParts.slice(0, 3).join(', ')
            : options?.destinationContext || '';

          return {
            id: `photon-${props.osm_type || 'poi'}-${props.osm_id || Math.random()}`,
            name,
            locationName,
            city: props.city || props.town,
            country: props.country,
            coordinates: [lat, lng] as [number, number],
            category: cat,
            photoUrl: getPhotobankMatch(name, cat),
            type: props.osm_value || props.osm_key,
            vibeTag: vibeTag || props.osm_value,
            durationMinutes: cat === 'food' ? 60 : cat === 'culture' ? 120 : cat === 'sightseeing' ? 90 : 60
          };
        });

        // Deduplicate and merge results (local curated matches first, then live universal results)
        const mergedMap = new Map<string, PlaceSuggestion>();
        localMatches.forEach(item => mergedMap.set(item.name.toLowerCase().trim(), item));
        liveResults.forEach(item => {
          const k = item.name.toLowerCase().trim();
          if (!mergedMap.has(k)) {
            mergedMap.set(k, item);
          }
        });

        const finalSuggestions = Array.from(mergedMap.values()).slice(0, options?.limit || 10);
        placeAutocompleteCache.set(cacheKey, finalSuggestions);
        return finalSuggestions;
      }
    }
  } catch (err: any) {
    if (err.name !== 'AbortError') {
      console.warn('Photon live search error, fallback to local catalog:', err);
    }
  }

  const fallbackResults = localMatches.slice(0, options?.limit || 10);
  placeAutocompleteCache.set(cacheKey, fallbackResults);
  return fallbackResults;
}
