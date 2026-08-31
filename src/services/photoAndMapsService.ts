import { getRandomPlacePhoto, CURATED_DESTINATIONS, GLOBAL_DESTINATIONS_CATALOG, type CuratedPOI } from './destinationsData';
import { calculateHaversineDistance } from './mapAndRouting';

// ── In-Memory Photo and Place Cache ──
const placePhotoCache = new Map<string, string>();
const photoCacheKey = (name: string, loc: string) => `${name.toLowerCase().trim()}|${loc.toLowerCase().trim()}`;

/**
 * Filter out undesirable image types from Wikipedia (e.g. logos, SVG icons, flag icons, maps).
 */
function isValidPhotoUrl(url: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const lower = url.toLowerCase();
  if (lower.endsWith('.svg') || lower.includes('.svg/')) return false;
  if (lower.includes('flag_of_') || lower.includes('coat_of_arms') || lower.includes('insignia') || lower.includes('locator_map')) return false;
  if (lower.includes('wikimedia_commons') || lower.includes('ambox_') || lower.includes('edit-clear')) return false;
  return true;
}

/**
 * Fetches the real verified display photograph for ANY landmark or place worldwide
 * using the Wikimedia Commons / Wikipedia API, with graceful fallback to curated photography.
 */
export async function fetchRealPlacePhoto(
  placeName: string,
  locationContext: string = '',
  category: string = 'sightseeing'
): Promise<string> {
  const cleanName = placeName.trim();
  if (!cleanName) return getRandomPlacePhoto('travel', category);

  const key = photoCacheKey(cleanName, locationContext);
  if (placePhotoCache.has(key)) {
    return placePhotoCache.get(key)!;
  }

  // 1. Try local storage cache for instant rendering
  try {
    const cached = localStorage.getItem(`tt_photo_${key}`);
    if (cached && isValidPhotoUrl(cached)) {
      placePhotoCache.set(key, cached);
      return cached;
    }
  } catch {}

  // 2. Search queries: Try English parenthesis name, plain clean name, with and without location context
  const insideParen = cleanName.match(/\((.*?)\)/)?.[1]?.trim() || '';
  const pureName = cleanName.replace(/\(.*?\)/g, '').trim();

  const queries = [
    insideParen && locationContext ? `${insideParen} ${locationContext}` : null,
    pureName && locationContext ? `${pureName} ${locationContext}` : null,
    insideParen || null,
    pureName || null,
    cleanName
  ].filter(Boolean) as string[];

  for (const query of queries) {
    try {
      const url = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(query)}&gsrlimit=3&prop=pageimages&pithumbsize=1200&format=json&origin=*`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2400);

      const res = await fetch(url, {
        signal: controller.signal,
        headers: { 'Accept': 'application/json' }
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        const pages = data?.query?.pages;
        if (pages) {
          for (const page of Object.values<any>(pages)) {
            const thumbUrl = page?.thumbnail?.source;
            if (thumbUrl && isValidPhotoUrl(thumbUrl)) {
              placePhotoCache.set(key, thumbUrl);
              try {
                localStorage.setItem(`tt_photo_${key}`, thumbUrl);
              } catch {}
              return thumbUrl;
            }
          }
        }
      }
    } catch {
      // Fall through to next query or fallback
    }
  }

  // 3. Fallback to curated category match
  const fallback = getRandomPlacePhoto(cleanName, category);
  placePhotoCache.set(key, fallback);
  return fallback;
}

/**
 * Builds a direct Google Maps search URL for any place.
 */
export function buildGoogleMapsUrl(
  placeName: string,
  locationName: string = '',
  coordinates?: [number, number]
): string {
  if (coordinates && (coordinates[0] !== 0 || coordinates[1] !== 0)) {
    return `https://www.google.com/maps/search/?api=1&query=${coordinates[0]},${coordinates[1]}`;
  }
  const query = [placeName.trim(), locationName.trim()].filter(Boolean).join(', ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

/**
 * Resolves famous places for a destination or near existing day coordinates.
 * Criterion 1: When no places are added on the day -> returns top famous destination POIs.
 * Criterion 2: When places already exist on the day -> returns famous places sorted by proximity to the reference coordinates.
 */
export async function getContextualFamousPlaces(
  destination: string,
  referenceCoords: [number, number],
  existingPlaceNames: string[] = [],
  isDayEmpty: boolean = true
): Promise<(CuratedPOI & { distanceKm?: number })[]> {
  const existingSet = new Set(existingPlaceNames.map(n => n.toLowerCase().trim()));
  const allKnownPOIs: CuratedPOI[] = [];

  const destClean = destination.toLowerCase().trim();

  // 1. Gather all catalog POIs for the destination
  for (const [key, dest] of Object.entries(CURATED_DESTINATIONS)) {
    if (destClean.includes(key) || key.includes(destClean) || destClean.includes(dest.name.toLowerCase()) || dest.name.toLowerCase().includes(destClean)) {
      allKnownPOIs.push(...dest.pois);
    }
  }

  // Also search country / region in global catalog if multi-city (e.g. Vietnam, Japan)
  for (const dest of GLOBAL_DESTINATIONS_CATALOG) {
    if (destClean.includes(dest.name.toLowerCase()) || destClean.includes(dest.country.toLowerCase())) {
      const match = CURATED_DESTINATIONS[dest.name.toLowerCase().replace(/\s+/g, '-')];
      if (match && match.pois) {
        match.pois.forEach(p => {
          if (!allKnownPOIs.some(k => k.name.toLowerCase() === p.name.toLowerCase())) {
            allKnownPOIs.push(p);
          }
        });
      }
    }
  }

  // Filter out already added places
  const availablePOIs = allKnownPOIs.filter(p => !existingSet.has(p.name.toLowerCase().trim()));

  const [refLat, refLng] = referenceCoords;
  const hasValidCoords = refLat !== 0 || refLng !== 0;

  let nearbyResults: (CuratedPOI & { distanceKm?: number })[] = [];

  if (availablePOIs.length > 0) {
    if (isDayEmpty || !hasValidCoords) {
      nearbyResults.push(...availablePOIs.slice(0, 10));
    } else {
      // Criterion 2: Strictly filter for places within 100km and sort by distance
      const withDistance = availablePOIs
        .map(poi => ({
          ...poi,
          distanceKm: Math.round(calculateHaversineDistance([refLat, refLng], [poi.lat, poi.lng]) * 10) / 10
        }))
        .filter(poi => (poi.distanceKm || 0) <= 100)
        .sort((a, b) => (a.distanceKm || 0) - (b.distanceKm || 0));

      nearbyResults.push(...withDistance);
    }
  }

  // If we have 10 or more verified POIs within 100km, return top 10
  if (nearbyResults.length >= 10) {
    return nearbyResults.slice(0, 10);
  }

  // Otherwise query Wikipedia Geosearch for verified famous landmarks & sights within range (completely rate-limit free)
  try {
    if (hasValidCoords) {
      const radiusMeters = 25000; // 25 km radius
      const wikiUrl = `https://en.wikipedia.org/w/api.php?action=query&list=geosearch&gscoord=${refLat}|${refLng}&gsradius=${radiusMeters}&gslimit=15&format=json&origin=*`;

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);

      const res = await fetch(wikiUrl, { signal: controller.signal });
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        const items = data?.query?.geosearch || [];
        const seenNames = new Set(nearbyResults.map(p => p.name.toLowerCase().trim()));

        for (const item of items) {
          const name = item.title?.trim();
          if (!name || seenNames.has(name.toLowerCase()) || existingSet.has(name.toLowerCase())) {
            continue;
          }

          const lat = item.lat;
          const lng = item.lon;
          const distanceKm = Math.round(calculateHaversineDistance([refLat, refLng], [lat, lng]) * 10) / 10;

          if (distanceKm > 100) continue;

          const nameLower = name.toLowerCase();
          let category: CuratedPOI['category'] = 'sightseeing';
          let vibeTag = 'Landmark';

          if (nameLower.includes('park') || nameLower.includes('garden') || nameLower.includes('lake') || nameLower.includes('beach') || nameLower.includes('hill')) {
            category = 'nature';
            vibeTag = 'Scenic Nature / Park';
          } else if (nameLower.includes('temple') || nameLower.includes('church') || nameLower.includes('palace') || nameLower.includes('museum') || nameLower.includes('fort') || nameLower.includes('monument')) {
            category = 'culture';
            vibeTag = 'Monument / Heritage';
          } else if (nameLower.includes('cafe') || nameLower.includes('restaurant') || nameLower.includes('bazaar') || nameLower.includes('market')) {
            category = 'food';
            vibeTag = 'Famous Food & Market';
          }

          seenNames.add(name.toLowerCase());
          nearbyResults.push({
            name,
            locationName: `${name}, ${destination}`,
            category,
            lat,
            lng,
            durationMinutes: category === 'food' ? 60 : 90,
            timeOfDay: 'morning',
            photoUrl: getRandomPlacePhoto(name, category),
            description: `Notable ${vibeTag.toLowerCase()} in ${destination}.`,
            vibeTag,
            distanceKm
          });
        }
      }
    }
  } catch {}

  // Final sort by distance if reference coordinates exist
  if (!isDayEmpty && hasValidCoords) {
    nearbyResults = nearbyResults
      .filter(p => typeof p.distanceKm === 'number' && p.distanceKm <= 100)
      .sort((a, b) => (a.distanceKm || 0) - (b.distanceKm || 0));
  }

  // Strictly keep top 10
  return nearbyResults.slice(0, 10);
}
