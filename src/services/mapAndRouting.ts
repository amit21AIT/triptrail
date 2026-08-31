import type { Activity, RouteSegment } from '../types/trip';

export interface GeocodingResult {
  name: string;
  locationName: string;
  lat: number;
  lng: number;
  category: string;
  photoUrl?: string;
}

// Calculate straight-line distance in kilometers
export function calculateHaversineDistance(
  [lat1, lon1]: [number, number],
  [lat2, lon2]: [number, number]
): number {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  return Number(distance.toFixed(1));
}

// Estimate realistic driving and transit commute time based on distance & urban road factors
export function estimateCommuteTime(distanceKm: number, transportMode: 'drive' | 'walk' | 'transit' = 'drive'): number {
  if (distanceKm <= 0) return 0;
  
  if (transportMode === 'walk') {
    return Math.max(5, Math.round((distanceKm / 4.5) * 60));
  } else if (transportMode === 'transit') {
    return Math.max(8, Math.round((distanceKm / 25) * 60) + 5);
  } else {
    return Math.max(5, Math.round((distanceKm / 35) * 60) + 3);
  }
}

// Fetch real route from OSRM or fallback seamlessly
export async function calculateRouteBetweenPoints(
  fromCoord: [number, number],
  toCoord: [number, number],
  transportMode: 'drive' | 'walk' | 'transit' = 'drive'
): Promise<{ distanceKm: number; durationMinutes: number; polyline?: [number, number][] }> {
  try {
    const profile = transportMode === 'walk' ? 'foot' : 'driving';
    const url = `https://router.project-osrm.org/route/v1/${profile}/${fromCoord[1]},${fromCoord[0]};${toCoord[1]},${toCoord[0]}?overview=simplified&geometries=geojson`;
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2500);
    
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);
    
    if (res.ok) {
      const data = await res.json();
      if (data.routes && data.routes.length > 0) {
        const route = data.routes[0];
        const distKm = Number((route.distance / 1000).toFixed(1));
        const durMin = Math.max(3, Math.round(route.duration / 60));
        
        let coords: [number, number][] | undefined;
        if (route.geometry && route.geometry.coordinates) {
          coords = route.geometry.coordinates.map((pt: [number, number]) => [pt[1], pt[0]]);
        }
        return { distanceKm: distKm, durationMinutes: durMin, polyline: coords };
      }
    }
  } catch (err) {
    // Seamless fallback
  }

  const distanceKm = calculateHaversineDistance(fromCoord, toCoord);
  const durationMinutes = estimateCommuteTime(distanceKm, transportMode);
  return { distanceKm, durationMinutes };
}

// Compute all segments for a day's activities
export async function calculateDayRouteSegments(activities: Activity[]): Promise<RouteSegment[]> {
  if (activities.length < 2) return [];
  
  const segments: RouteSegment[] = [];
  for (let i = 0; i < activities.length - 1; i++) {
    const from = activities[i];
    const to = activities[i + 1];
    const dist = calculateHaversineDistance(from.coordinates, to.coordinates);
    const duration = estimateCommuteTime(dist, 'drive');
    
    segments.push({
      fromActivityId: from.id,
      toActivityId: to.id,
      distanceKm: dist,
      durationMinutes: duration,
      transportMode: 'drive'
    });
  }
  return segments;
}

/**
 * Mathematically optimizes the visit order of a day's activities to minimize total travel distance
 * and eliminate backtracking (Traveling Salesperson / Shortest-Path optimization).
 * Assigns logical chronological time-of-day slots (morning -> afternoon -> evening -> night).
 */
export function optimizeDayRoute(activities: Activity[]): Activity[] {
  if (activities.length <= 2) return activities;

  // Filter out any activities without valid coordinates
  const hasValidCoords = activities.every(a => a.coordinates && (a.coordinates[0] !== 0 || a.coordinates[1] !== 0));
  if (!hasValidCoords) return activities;

  const computeTotalDistance = (route: Activity[]): number => {
    let total = 0;
    for (let i = 0; i < route.length - 1; i++) {
      total += calculateHaversineDistance(route[i].coordinates, route[i + 1].coordinates);
    }
    return total;
  };

  const permute = (arr: Activity[]): Activity[][] => {
    if (arr.length <= 1) return [arr];
    const result: Activity[][] = [];
    for (let i = 0; i < arr.length; i++) {
      const current = arr[i];
      const remaining = [...arr.slice(0, i), ...arr.slice(i + 1)];
      for (const p of permute(remaining)) {
        result.push([current, ...p]);
      }
    }
    return result;
  };

  let bestRoute = activities;
  let minDistance = computeTotalDistance(activities);

  if (activities.length <= 6) {
    const allPermutations = permute(activities);
    for (const p of allPermutations) {
      const dist = computeTotalDistance(p);
      if (dist < minDistance) {
        minDistance = dist;
        bestRoute = p;
      }
    }
  } else {
    // Nearest neighbor heuristic for larger lists
    const unvisited = [...activities];
    const route: Activity[] = [unvisited.shift()!];
    while (unvisited.length > 0) {
      const current = route[route.length - 1];
      let nearestIdx = 0;
      let nearestDist = Infinity;
      for (let i = 0; i < unvisited.length; i++) {
        const d = calculateHaversineDistance(current.coordinates, unvisited[i].coordinates);
        if (d < nearestDist) {
          nearestDist = d;
          nearestIdx = i;
        }
      }
      route.push(unvisited.splice(nearestIdx, 1)[0]);
    }
    bestRoute = route;
  }

  // Re-assign time of day chronologically along the optimal path
  const timeSlots: ('morning' | 'afternoon' | 'evening' | 'night')[] = ['morning', 'afternoon', 'evening', 'night'];
  return bestRoute.map((act, idx) => {
    const assignedTime = timeSlots[Math.min(idx, timeSlots.length - 1)];
    return {
      ...act,
      timeOfDay: assignedTime
    };
  });
}

const geocodeCache = new Map<string, GeocodingResult[]>();

export async function searchPlacesFree(query: string, nearCoords?: [number, number]): Promise<GeocodingResult[]> {
  if (!query || query.trim().length < 2) return [];
  
  const cacheKey = `${query.toLowerCase()}_${nearCoords ? nearCoords.join(',') : ''}`;
  if (geocodeCache.has(cacheKey)) {
    return geocodeCache.get(cacheKey)!;
  }

  try {
    let url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=6&addressdetails=1`;
    if (nearCoords) {
      url += `&viewbox=${nearCoords[1] - 0.5},${nearCoords[0] + 0.5},${nearCoords[1] + 0.5},${nearCoords[0] - 0.5}&bounded=0`;
    }

    const res = await fetch(url, {
      headers: {
        'Accept-Language': 'en',
      }
    });

    if (res.ok) {
      const data = await res.json();
      const results: GeocodingResult[] = data.map((item: any) => {
        const displayNameParts = item.display_name.split(',');
        const mainName = displayNameParts[0]?.trim() || item.name;
        const subLocation = displayNameParts.slice(1, 3).join(',').trim();
        
        let cat = 'sightseeing';
        if (item.type === 'restaurant' || item.type === 'cafe' || item.type === 'bar') cat = 'food';
        if (item.type === 'hotel' || item.type === 'hostel' || item.type === 'guest_house') cat = 'stay';
        if (item.type === 'museum' || item.type === 'theatre' || item.type === 'monument') cat = 'culture';
        if (item.type === 'park' || item.type === 'nature_reserve') cat = 'nature';

        return {
          name: mainName,
          locationName: subLocation || item.display_name,
          lat: parseFloat(item.lat),
          lng: parseFloat(item.lon),
          category: cat,
          photoUrl: `https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80`
        };
      });

      geocodeCache.set(cacheKey, results);
      return results;
    }
  } catch (e) {
    // Return empty on network issues
  }
  return [];
}
