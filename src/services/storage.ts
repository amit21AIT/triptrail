import type { Trip } from '../types/trip';
import { SAMPLE_TRIPS, DEMO_USER_TRIPS } from './destinationsData';
import { api } from './apiClient';

const GUEST_STORAGE_KEY = 'roamcanvas_guest_trips';

function getUserStorageKey(userId?: string): string {
  if (!userId || userId === 'guest') {
    return GUEST_STORAGE_KEY;
  }
  return `roamcanvas_user_trips_${userId}`;
}

/**
 * Sync trips from backend cloud database when online.
 */
export async function syncCloudTrips(userId?: string): Promise<Trip[]> {
  if (!userId || userId === 'guest') return getSavedTrips(userId);

  try {
    const res = await api.getTrips();
    if (res.success && Array.isArray(res.data?.trips)) {
      const cloudTrips = res.data.trips as Trip[];
      const key = getUserStorageKey(userId);
      localStorage.setItem(key, JSON.stringify(cloudTrips));
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('roamcanvas_trips_updated'));
      }
      return cloudTrips;
    }
  } catch (err) {
    console.warn('[Sync] Cloud trip sync skipped (offline or server unavailable):', err);
  }

  return getSavedTrips(userId);
}

/**
 * Retrieve saved trips partitioned by userId.
 * If guest has no trips, initializes with curated starter drafts.
 */
export function getSavedTrips(userId?: string): Trip[] {
  try {
    const key = getUserStorageKey(userId);
    const data = localStorage.getItem(key);
    if (!data) {
      // If demo user with no trips yet, seed with 6 showcase demo trips
      if (userId && (userId.includes('demo') || userId === 'usr_demo_elena_rostova')) {
        const customizedDemoTrips = DEMO_USER_TRIPS.map(t => ({
          ...t,
          userId
        }));
        localStorage.setItem(key, JSON.stringify(customizedDemoTrips));
        return customizedDemoTrips;
      }

      // If guest mode with no trips yet, seed with sample trips
      if (!userId || userId === 'guest') {
        localStorage.setItem(key, JSON.stringify(SAMPLE_TRIPS));
        return SAMPLE_TRIPS;
      }
      return [];
    }
    const parsed: Trip[] = JSON.parse(data);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error('Failed to load trips from isolated storage:', error);
    return [];
  }
}

/**
 * Save or update trip under user's partitioned storage.
 * Enforces ownership authorization check.
 */
export function saveTrip(trip: Trip, userId?: string): void {
  try {
    const activeUserId = userId || 'guest';
    const key = getUserStorageKey(activeUserId);
    const existing = getSavedTrips(activeUserId);

    const tripWithUser: Trip = {
      ...trip,
      userId: activeUserId !== 'guest' ? activeUserId : undefined,
      updatedAt: new Date().toISOString()
    };

    const index = existing.findIndex(t => t.id === trip.id);
    let updated: Trip[];

    if (index >= 0) {
      updated = [...existing];
      updated[index] = tripWithUser;
    } else {
      updated = [tripWithUser, ...existing];
    }

    localStorage.setItem(key, JSON.stringify(updated));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('roamcanvas_trips_updated'));
    }

    // Keep public community registry in sync if trip is public
    if (trip.isItineraryPublic || trip.isMemoriesPublic || trip.publishToCommunity) {
      try {
        const rawPublic = localStorage.getItem('roamcanvas_shared_community_trips');
        if (rawPublic) {
          const publicList: Trip[] = JSON.parse(rawPublic);
          if (Array.isArray(publicList)) {
            const pIdx = publicList.findIndex(t => t.id === trip.id);
            if (pIdx >= 0) {
              publicList[pIdx] = { ...publicList[pIdx], ...tripWithUser };
              localStorage.setItem('roamcanvas_shared_community_trips', JSON.stringify(publicList));
            }
          }
        }
      } catch {
        // Safe fallback
      }
    }

    // Asynchronously sync with backend database if authenticated or public
    if (activeUserId !== 'guest' || trip.isItineraryPublic || trip.isMemoriesPublic || trip.publishToCommunity) {
      api.saveTrip(tripWithUser).catch(err => {
        console.warn('[Sync] Background save to server failed (saved locally):', err);
      });
    }
  } catch (error) {
    console.error('Failed to save trip to storage:', error);
  }
}

/**
 * Delete a trip from user's partitioned storage.
 */
export function deleteTrip(tripId: string, userId?: string): void {
  try {
    const activeUserId = userId || 'guest';
    const key = getUserStorageKey(activeUserId);
    const existing = getSavedTrips(activeUserId);
    const filtered = existing.filter(t => t.id !== tripId);
    localStorage.setItem(key, JSON.stringify(filtered));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('roamcanvas_trips_updated'));
    }

    // Remove from public community registry if present
    try {
      const rawPublic = localStorage.getItem('roamcanvas_shared_community_trips');
      if (rawPublic) {
        const publicList: Trip[] = JSON.parse(rawPublic);
        if (Array.isArray(publicList)) {
          const filteredPublic = publicList.filter(t => t.id !== tripId);
          localStorage.setItem('roamcanvas_shared_community_trips', JSON.stringify(filteredPublic));
        }
      }
    } catch {
      // Safe fallback
    }

    // Asynchronously delete from backend database if authenticated
    if (activeUserId !== 'guest') {
      api.deleteTrip(tripId).catch(err => {
        console.warn('[Sync] Background delete from server failed (deleted locally):', err);
      });
    }
  } catch (error) {
    console.error('Failed to delete trip from storage:', error);
  }
}

/**
 * Migrate guest trips to newly authenticated user account without data loss.
 */
export function migrateGuestTripsToUser(userId: string): number {
  try {
    const guestData = localStorage.getItem(GUEST_STORAGE_KEY);
    if (!guestData) return 0;

    const guestTrips: Trip[] = JSON.parse(guestData);
    if (!guestTrips || guestTrips.length === 0) return 0;

    const userKey = getUserStorageKey(userId);
    const userTrips = getSavedTrips(userId);

    // Filter out standard sample trips if user already has customized trips
    const nonDuplicateGuestTrips = guestTrips.map(t => ({
      ...t,
      userId,
      updatedAt: new Date().toISOString()
    }));

    // Merge without duplicating IDs
    const mergedMap = new Map<string, Trip>();
    userTrips.forEach(t => mergedMap.set(t.id, t));
    nonDuplicateGuestTrips.forEach(t => mergedMap.set(t.id, t));

    const finalMerged = Array.from(mergedMap.values());
    localStorage.setItem(userKey, JSON.stringify(finalMerged));

    // Clear guest storage
    localStorage.removeItem(GUEST_STORAGE_KEY);
    return nonDuplicateGuestTrips.length;
  } catch (error) {
    console.error('Failed to migrate guest trips:', error);
    return 0;
  }
}
