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

  // 3. Live OpenStreetMap Geocoding (high precision)
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(destinationName)}&limit=1`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2500);

    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'Accept-Language': 'en' }
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0 && data[0].lat && data[0].lon) {
        const coords: [number, number] = [parseFloat(data[0].lat), parseFloat(data[0].lon)];
        destinationCoordinatesCache.set(clean, coords);
        return coords;
      }
    }
  } catch (err) {
    console.warn('[Geocoding] Live destination geocoding lookup error:', err);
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

function mapOsmTypeToCategory(type?: string, osmClass?: string): 'sightseeing' | 'food' | 'nature' | 'culture' | 'stay' | 'wellness' | 'shopping' | 'adventure' {
  if (osmClass === 'amenity') {
    if (type === 'restaurant' || type === 'cafe' || type === 'fast_food' || type === 'bar' || type === 'pub' || type === 'food_court') return 'food';
    if (type === 'place_of_worship' || type === 'theatre' || type === 'arts_centre' || type === 'monastery') return 'culture';
    if (type === 'spa' || type === 'sauna' || type === 'public_bath') return 'wellness';
  }
  if (osmClass === 'tourism') {
    if (type === 'hotel' || type === 'motel' || type === 'hostel' || type === 'guest_house' || type === 'apartment' || type === 'resort') return 'stay';
    if (type === 'museum' || type === 'artwork' || type === 'gallery') return 'culture';
    if (type === 'attraction' || type === 'viewpoint' || type === 'theme_park') return 'sightseeing';
  }
  if (osmClass === 'leisure') {
    if (type === 'park' || type === 'nature_reserve' || type === 'garden') return 'nature';
    if (type === 'water_park' || type === 'sports_centre') return 'adventure';
  }
  if (osmClass === 'shop') return 'shopping';
  if (osmClass === 'natural') {
    if (type === 'beach' || type === 'peak' || type === 'volcano' || type === 'cliff' || type === 'water') return 'nature';
  }

  return 'sightseeing';
}

/**
 * Real-time Autocomplete specifically optimized for Cities, Towns, Regions & Countries (Landing Screen)
 */
export async function searchDestinationsAutocomplete(
  query: string,
  limit = 8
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

  // 3. Fallback to OpenStreetMap Nominatim for live international cities / towns
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(cleanQ)}&addressdetails=1&featuretype=settlement&limit=${limit}`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);

    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'Accept-Language': 'en' }
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      const liveResults: DestinationSuggestion[] = data.map((item: any) => {
        const address = item.address || {};
        const city = address.city || address.town || address.village || address.municipality || item.name || '';
        const country = address.country || '';
        const state = address.state || address.region || '';
        const typeStr = item.type || item.addresstype || 'city';
        const type: 'city' | 'town' | 'region' | 'country' | 'island' =
          typeStr === 'country' ? 'country' :
          typeStr === 'island' ? 'island' :
          typeStr === 'state' || typeStr === 'region' ? 'region' :
          typeStr === 'village' || typeStr === 'town' ? 'town' : 'city';

        const locationName = [city, state, country].filter(Boolean).slice(0, 3).join(', ');

        return {
          id: `osm-dest-${item.place_id}`,
          name: city || item.name || item.display_name.split(',')[0],
          locationName,
          city: type !== 'country' ? city : undefined,
          country,
          type,
          flag: type === 'country' ? '🌍' : type === 'island' ? '🏝️' : type === 'town' ? '🏞️' : '🏙️',
          coordinates: [parseFloat(item.lat), parseFloat(item.lon)] as [number, number],
          photoUrl: getPhotobankMatch(city || country, 'sightseeing'),
          tagline: `Discover iconic attractions and cultural gems in ${locationName}`,
          category: 'sightseeing',
          vibeTag: type === 'country' ? 'Country' : 'City Destination'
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
  } catch (err) {
    console.warn('Live destination geocoding fallback to local catalog:', err);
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

  // If we have enough high-confidence local matches, return them immediately
  if (localMatches.length >= 5) {
    const finalResults = localMatches.slice(0, options?.limit || 8);
    placeAutocompleteCache.set(cacheKey, finalResults);
    return finalResults;
  }

  // 2. Fetch live OpenStreetMap Nominatim results as fallback/expansion
  try {
    const searchQuery = contextLower && !queryLower.includes(contextLower)
      ? `${cleanQ}, ${options?.destinationContext}`
      : cleanQ;

    const limit = options?.limit || 6;
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&addressdetails=1&limit=${limit}`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000); // 3.0s timeout

    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'Accept-Language': 'en'
      }
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      const liveResults: PlaceSuggestion[] = data.map((item: any) => {
        const cat = mapOsmTypeToCategory(item.type, item.class);
        const name = item.name || item.display_name.split(',')[0];
        const address = item.address || {};
        const city = address.city || address.town || address.village || address.municipality || '';
        const country = address.country || '';

        return {
          id: `osm-${item.place_id}`,
          name,
          locationName: item.display_name.split(',').slice(0, 3).join(', ').trim(),
          city,
          country,
          coordinates: [parseFloat(item.lat), parseFloat(item.lon)] as [number, number],
          category: cat,
          photoUrl: getPhotobankMatch(name, cat),
          type: item.type,
          durationMinutes: cat === 'food' ? 75 : cat === 'culture' ? 120 : cat === 'sightseeing' ? 90 : 60
        };
      });

      // Deduplicate and merge results (local curated matches first)
      const mergedMap = new Map<string, PlaceSuggestion>();
      localMatches.forEach(item => mergedMap.set(item.name.toLowerCase(), item));
      liveResults.forEach(item => {
        if (!mergedMap.has(item.name.toLowerCase())) {
          mergedMap.set(item.name.toLowerCase(), item);
        }
      });

      const finalSuggestions = Array.from(mergedMap.values()).slice(0, options?.limit || 8);
      placeAutocompleteCache.set(cacheKey, finalSuggestions);
      return finalSuggestions;
    }
  } catch (err) {
    console.warn('Live geocoding fallback to local catalog:', err);
  }

  const fallbackResults = localMatches.slice(0, options?.limit || 8);
  placeAutocompleteCache.set(cacheKey, fallbackResults);
  return fallbackResults;
}
