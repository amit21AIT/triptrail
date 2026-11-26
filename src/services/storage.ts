import type { Trip } from '../types/trip';
import { SAMPLE_TRIPS, DEMO_USER_TRIPS } from './destinationsData';
import { api } from './apiClient';
import { getCurrentUser, isDemoUser } from './auth';

const GUEST_STORAGE_KEY = 'roamcanvas_guest_trips';
const SAMPLE_TRIP_IDS = new Set(SAMPLE_TRIPS.map(t => t.id));
const DEMO_TRIP_IDS = new Set(DEMO_USER_TRIPS.map(t => t.id));

function getUserStorageKey(userId?: string): string {
  if (!userId || userId === 'guest') {
    return GUEST_STORAGE_KEY;
  }
  return `roamcanvas_user_trips_${userId}`;
}

function getDeletedTripsKey(userId: string): string {
  return `roamcanvas_deleted_trips_${userId}`;
}

function getDeletedTripIds(userId?: string): Set<string> {
  if (!userId || userId === 'guest') return new Set();
  try {
    const raw = localStorage.getItem(getDeletedTripsKey(userId));
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function markTripDeleted(userId: string, tripId: string): void {
  try {
    const current = getDeletedTripIds(userId);
    current.add(tripId);
    localStorage.setItem(getDeletedTripsKey(userId), JSON.stringify(Array.from(current).slice(-100)));
  } catch {
    // Ignore
  }
}

function unmarkTripDeleted(userId: string, tripId: string): void {
  try {
    const current = getDeletedTripIds(userId);
    if (current.delete(tripId)) {
      localStorage.setItem(getDeletedTripsKey(userId), JSON.stringify(Array.from(current)));
    }
  } catch {
    // Ignore
  }
}

function safeWriteTripsToLocalStorage(key: string, trips: Trip[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(trips));
  } catch (err) {
    console.warn('[Storage] LocalStorage quota full; keeping light cache without heavy inline attachments:', err);
    try {
      const compactTrips = trips.map(t => ({
        ...t,
        days: t.days.map(d => ({
          ...d,
          activities: d.activities.map(a => ({
            ...a,
            bookings: a.bookings?.map(b => ({ ...b, attachmentData: undefined })),
            booking: a.booking ? { ...a.booking, attachmentData: undefined } : undefined
          }))
        }))
      }));
      localStorage.setItem(key, JSON.stringify(compactTrips));
    } catch {
      // In-memory state and cloud sync still preserve data
    }
  }
}

/**
 * Sync trips from backend cloud database when online, merging safely with local trips
 * so unsynced offline edits and demo showcase trips are never wiped out.
 */
export async function syncCloudTrips(userId?: string): Promise<Trip[]> {
  if (!userId || userId === 'guest') return getSavedTrips(userId);

  const localTrips = getSavedTrips(userId);
  const deletedIds = getDeletedTripIds(userId);

  try {
    // Retry any pending cloud deletions first
    for (const delId of deletedIds) {
      const delRes = await api.deleteTrip(delId);
      if (delRes.success || delRes.status === 404) {
        unmarkTripDeleted(userId, delId);
      }
    }

    const res = await api.getTrips();
    if (res.success && Array.isArray(res.data?.trips)) {
      const activeDeleted = getDeletedTripIds(userId);
      const cloudTrips = (res.data.trips as Trip[]).filter(t => !activeDeleted.has(t.id));
      const cloudById = new Map<string, Trip>(cloudTrips.map(t => [t.id, t]));
      const mergedMap = new Map<string, Trip>();

      for (const ct of cloudTrips) {
        mergedMap.set(ct.id, ct);
      }

      const unsyncedLocalToPush: Trip[] = [];
      for (const lt of localTrips) {
        if (activeDeleted.has(lt.id)) continue;
        const cloudMatch = cloudById.get(lt.id);
        if (!cloudMatch) {
          mergedMap.set(lt.id, lt);
          // Push user-created local trips that haven't reached the cloud yet (skip static demo templates)
          if (!DEMO_TRIP_IDS.has(lt.id) && !SAMPLE_TRIP_IDS.has(lt.id)) {
            unsyncedLocalToPush.push(lt);
          }
        } else {
          const localTime = new Date(lt.updatedAt || lt.createdAt || 0).getTime();
          const cloudTime = new Date(cloudMatch.updatedAt || cloudMatch.createdAt || 0).getTime();
          if (localTime > cloudTime + 1000) {
            mergedMap.set(lt.id, lt);
            unsyncedLocalToPush.push(lt);
          }
        }
      }

      const mergedList = Array.from(mergedMap.values()).sort(
        (a, b) => new Date(b.updatedAt || b.createdAt || 0).getTime() - new Date(a.updatedAt || a.createdAt || 0).getTime()
      );

      const key = getUserStorageKey(userId);
      safeWriteTripsToLocalStorage(key, mergedList);

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('roamcanvas_trips_updated'));
      }

      // Background push any newer/unsynced local trips to server
      for (const unsynced of unsyncedLocalToPush) {
        void api.saveTrip({ ...unsynced, userId }).catch(() => {});
      }

      return mergedList;
    }
  } catch (err) {
    console.warn('[Sync] Cloud trip sync skipped (offline or server unavailable):', err);
  }

  return localTrips;
}

/**
 * Retrieve saved trips partitioned by userId.
 */
export function getSavedTrips(userId?: string): Trip[] {
  try {
    const key = getUserStorageKey(userId);
    const data = localStorage.getItem(key);
    if (!data) {
      const activeUser = getCurrentUser();
      const isDemo = (userId && (userId.includes('demo') || userId === 'usr_demo_elena_rostova')) ||
        (activeUser && activeUser.id === userId && isDemoUser(activeUser));

      if (isDemo && userId) {
        const customizedDemoTrips = DEMO_USER_TRIPS.map(t => ({
          ...t,
          userId
        }));
        safeWriteTripsToLocalStorage(key, customizedDemoTrips);
        return customizedDemoTrips;
      }

      if (!userId || userId === 'guest') {
        safeWriteTripsToLocalStorage(key, SAMPLE_TRIPS);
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
 * Save or update trip under user's partitioned storage and sync with cloud DB.
 */
export function saveTrip(trip: Trip, userId?: string): void {
  try {
    const activeUserId = userId || 'guest';
    const key = getUserStorageKey(activeUserId);
    const existing = getSavedTrips(activeUserId);

    if (activeUserId !== 'guest') {
      unmarkTripDeleted(activeUserId, trip.id);
    }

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

    safeWriteTripsToLocalStorage(key, updated);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('roamcanvas_trips_updated'));
    }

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

    // Asynchronously sync with backend database when authenticated
    if (activeUserId !== 'guest') {
      void api.saveTrip(tripWithUser).then(res => {
        if (!res.success) {
          console.warn('[Sync] Server trip save returned error (preserved locally):', res.error);
        }
      }).catch(err => {
        console.warn('[Sync] Background save to server failed (saved locally):', err);
      });
    }
  } catch (error) {
    console.error('Failed to save trip to storage:', error);
  }
}

/**
 * Delete a trip from user's partitioned storage and cloud DB.
 */
export function deleteTrip(tripId: string, userId?: string): void {
  try {
    const activeUserId = userId || 'guest';
    const key = getUserStorageKey(activeUserId);
    const existing = getSavedTrips(activeUserId);
    const filtered = existing.filter(t => t.id !== tripId);
    safeWriteTripsToLocalStorage(key, filtered);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('roamcanvas_trips_updated'));
    }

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

    if (activeUserId !== 'guest') {
      markTripDeleted(activeUserId, tripId);
      void api.deleteTrip(tripId).then(res => {
        if (res.success || res.status === 404) {
          unmarkTripDeleted(activeUserId, tripId);
        }
      }).catch(err => {
        console.warn('[Sync] Background delete from server failed (queued for retry):', err);
      });
    }
  } catch (error) {
    console.error('Failed to delete trip from storage:', error);
  }
}

/**
 * Migrate custom guest trips to newly authenticated user account without copying default sample trips.
 */
export function migrateGuestTripsToUser(userId: string): number {
  try {
    if (!userId || userId === 'guest') return 0;
    const guestData = localStorage.getItem(GUEST_STORAGE_KEY);
    if (!guestData) return 0;

    const guestTrips: Trip[] = JSON.parse(guestData);
    if (!Array.isArray(guestTrips) || guestTrips.length === 0) return 0;

    // Only migrate trips the user actually created (exclude default starter sample trips)
    const customGuestTrips = guestTrips
      .filter(t => !SAMPLE_TRIP_IDS.has(t.id))
      .map(t => ({
        ...t,
        userId,
        updatedAt: new Date().toISOString()
      }));

    if (customGuestTrips.length === 0) {
      return 0;
    }

    const userKey = getUserStorageKey(userId);
    const userTrips = getSavedTrips(userId);

    const mergedMap = new Map<string, Trip>();
    userTrips.forEach(t => mergedMap.set(t.id, t));
    customGuestTrips.forEach(t => mergedMap.set(t.id, t));

    const finalMerged = Array.from(mergedMap.values());
    safeWriteTripsToLocalStorage(userKey, finalMerged);
    localStorage.removeItem(GUEST_STORAGE_KEY);

    for (const migrated of customGuestTrips) {
      void api.saveTrip(migrated).catch(() => {});
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('roamcanvas_trips_updated'));
    }

    return customGuestTrips.length;
  } catch (error) {
    console.error('Failed to migrate guest trips:', error);
    return 0;
  }
}
