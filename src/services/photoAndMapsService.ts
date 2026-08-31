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

  if (availablePOIs.length > 0) {
    if (isDayEmpty) {
      // Criterion 1: Return top famous destination landmarks
      return availablePOIs.slice(0, 8);
    } else {
      // Criterion 2: Sort by distance to the reference coordinates
      const [refLat, refLng] = referenceCoords;
      const sorted = availablePOIs.map(poi => ({
        ...poi,
        distanceKm: Math.round(calculateHaversineDistance([refLat, refLng], [poi.lat, poi.lng]) * 10) / 10
      })).sort((a, b) => (a.distanceKm || 0) - (b.distanceKm || 0));

      return sorted.slice(0, 8);
    }
  }

  // If no curated POIs exist in local catalog, query OpenStreetMap Nominatim for real tourist attractions
  try {
    const queryTerm = isDayEmpty ? `attractions in ${destination}` : `tourism near ${destination}`;
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(queryTerm)}&limit=8&addressdetails=1`;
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
        const osmPOIs: (CuratedPOI & { distanceKm?: number })[] = data
          .map((item: any) => {
            const name = item.name || item.display_name.split(',')[0];
            const lat = parseFloat(item.lat);
            const lng = parseFloat(item.lon);
            const address = item.address || {};
            const locationName = [address.suburb, address.city || address.town, address.country].filter(Boolean).join(', ');

            return {
              name,
              locationName: locationName || destination,
              category: 'sightseeing' as const,
              lat,
              lng,
              durationMinutes: 90,
              timeOfDay: 'morning' as const,
              photoUrl: getRandomPlacePhoto(name, 'sightseeing'),
              description: `Iconic attraction in ${locationName || destination}.`,
              vibeTag: 'Top Attraction',
              distanceKm: referenceCoords[0] !== 0
                ? Math.round(calculateHaversineDistance([referenceCoords[0], referenceCoords[1]], [lat, lng]) * 10) / 10
                : undefined
            };
          })
          .filter(p => !existingSet.has(p.name.toLowerCase().trim()));

        if (!isDayEmpty && referenceCoords[0] !== 0) {
          osmPOIs.sort((a, b) => (a.distanceKm || 0) - (b.distanceKm || 0));
        }

        return osmPOIs.slice(0, 8);
      }
    }
  } catch {}

  return [];
}
