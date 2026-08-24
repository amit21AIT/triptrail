import type { Trip } from '../types/trip';
import type { User } from '../types/auth';
import { getSavedTrips, saveTrip } from './storage';
import { DEMO_USER_TRIPS } from './destinationsData';
import { api } from './apiClient';
import { getCurrentUser } from './auth';

const PUBLIC_TRIPS_STORAGE_KEY = 'roamcanvas_shared_community_trips';
const USER_LIKES_PREFIX = 'roamcanvas_user_likes_';

/**
 * Curated initial showcase community trips to seed the community feed
 */
const INITIAL_COMMUNITY_TRIPS: Trip[] = DEMO_USER_TRIPS.slice(0, 4).map((t, idx) => ({
  ...t,
  isItineraryPublic: true,
  isMemoriesPublic: idx < 3, // First 3 have public memories
  publishToCommunity: true,
  shareCode: `sh_${t.destination.toLowerCase().replace(/[^a-z0-9]/g, '')}_${idx + 101}`,
  creatorName: idx === 0 ? 'Elena Rostova' : idx === 1 ? 'Maya Lin' : idx === 2 ? 'Marco Bellini' : 'Alex Rivera',
  creatorAvatar: idx === 0
    ? 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80'
    : idx === 1
    ? 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=400&q=80'
    : idx === 2
    ? 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80'
    : 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80',
  creatorBio: idx === 0
    ? 'Travel photographer & slow-travel enthusiast exploring offbeat alleys & mountain sunrises.'
    : idx === 1
    ? 'Architect & foodie searching for cliffside white domes, sunset cafes & local delicacies.'
    : idx === 2
    ? 'Alpine hiker & railway adventurer roaming the highest peaks across Europe.'
    : 'Digital nomad & coastal wanderer chasing turquoise waves and street art.',
  creatorHomeCountry: idx === 0 ? 'CH' : idx === 1 ? 'US' : idx === 2 ? 'IT' : 'AU',
  likesCount: idx === 0 ? 142 : idx === 1 ? 98 : idx === 2 ? 76 : 53,
  clonesCount: idx === 0 ? 38 : idx === 1 ? 24 : idx === 2 ? 19 : 12
}));

/**
 * Retrieve all public trips registered in the community feed
 */
export function getPublicTrips(): Trip[] {
  try {
    const raw = localStorage.getItem(PUBLIC_TRIPS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(PUBLIC_TRIPS_STORAGE_KEY, JSON.stringify(INITIAL_COMMUNITY_TRIPS));
      return INITIAL_COMMUNITY_TRIPS;
    }
    const parsed: Trip[] = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      localStorage.setItem(PUBLIC_TRIPS_STORAGE_KEY, JSON.stringify(INITIAL_COMMUNITY_TRIPS));
      return INITIAL_COMMUNITY_TRIPS;
    }
    return parsed;
  } catch (error) {
    console.error('Failed to load public trips:', error);
    return INITIAL_COMMUNITY_TRIPS;
  }
}

/**
 * Save all public trips
 */
function savePublicTrips(trips: Trip[]): void {
  try {
    localStorage.setItem(PUBLIC_TRIPS_STORAGE_KEY, JSON.stringify(trips));
  } catch (error) {
    console.error('Failed to save public trips:', error);
  }
}

/**
 * Find a trip by ID or share code from public pool or current user's workspace
 */
export function generateTripShareHash(prefix: 'tr' | 'mem'): string {
  const chars = '23456789abcdefghjkmnpqrstuvwxyz';
  let hash = `${prefix}_`;
  for (let i = 0; i < 10; i++) {
    hash += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return hash;
}

/**
 * Find a trip by ID, shareSlug, memoriesShareSlug, or share code from public pool or current user's workspace
 */
export function findTripForSharing(tripIdOrSlug: string, currentUserId?: string): Trip | null {
  if (!tripIdOrSlug) return null;
  const normalized = tripIdOrSlug.trim();

  // 1. Check in user's own saved trips first
  if (currentUserId) {
    const myTrips = getSavedTrips(currentUserId);
    const foundMy = myTrips.find(t =>
      t.id === normalized ||
      t.shareSlug === normalized ||
      t.memoriesShareSlug === normalized ||
      t.shareCode === normalized
    );
    if (foundMy) return foundMy;
  }

  // 2. Check in global public trips registry
  const publicTrips = getPublicTrips();
  const foundPublic = publicTrips.find(t =>
    t.id === normalized ||
    t.shareSlug === normalized ||
    t.memoriesShareSlug === normalized ||
    t.shareCode === normalized
  );
  if (foundPublic) return foundPublic;

  // 3. Check guest trips
  const guestTrips = getSavedTrips('guest');
  const foundGuest = guestTrips.find(t =>
    t.id === normalized ||
    t.shareSlug === normalized ||
    t.memoriesShareSlug === normalized ||
    t.shareCode === normalized
  );
  if (foundGuest) return foundGuest;

  // 4. Scan all local storage trip buckets on this machine
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && (key.startsWith('roamcanvas_user_trips_') || key === 'roamcanvas_guest_trips')) {
        const data = localStorage.getItem(key);
        if (data) {
          const list: Trip[] = JSON.parse(data);
          if (Array.isArray(list)) {
            const match = list.find(t =>
              t.id === normalized ||
              t.shareSlug === normalized ||
              t.memoriesShareSlug === normalized ||
              t.shareCode === normalized
            );
            if (match) return match;
          }
        }
      }
    }
  } catch {
    // Ignore
  }

  // 5. Fallback: Check demo trips
  const foundDemo = (DEMO_USER_TRIPS as Trip[]).find(t =>
    t.id === normalized ||
    t.shareSlug === normalized ||
    t.memoriesShareSlug === normalized ||
    t.shareCode === normalized
  );
  if (foundDemo) return foundDemo;

  return null;
}

/**
 * Asynchronously retrieve a trip from local cache or backend API
 */
export async function fetchTripForSharing(tripIdOrSlug: string, currentUserId?: string): Promise<Trip | null> {
  if (!tripIdOrSlug) return null;

  // 1. Check local cache first
  const local = findTripForSharing(tripIdOrSlug, currentUserId);
  if (local) return local;

  // 2. Fetch from backend API public endpoint
  try {
    const res = await api.getPublicTrip(tripIdOrSlug);
    if (res.success && res.data?.trip) {
      syncTripToPublicRegistry(res.data.trip);
      return res.data.trip;
    }
  } catch (err) {
    console.warn('[Share] Backend public trip fetch failed:', err);
  }

  // 3. Fallback to direct getTrip endpoint
  try {
    const res2 = await api.getTrip(tripIdOrSlug);
    if (res2.success && res2.data?.trip) {
      syncTripToPublicRegistry(res2.data.trip);
      return res2.data.trip;
    }
  } catch {
    // Ignore
  }

  return null;
}

/**
 * Register or update a trip's public presence in the community registry and cloud DB
 */
export function syncTripToPublicRegistry(trip: Trip, creator?: User | null): void {
  try {
    const publicTrips = getPublicTrips();
    const index = publicTrips.findIndex(t => t.id === trip.id);

    const isPubliclyAccessible = Boolean(trip.isItineraryPublic || trip.isMemoriesPublic || trip.publishToCommunity);

    if (!isPubliclyAccessible) {
      // If no longer public, remove from community registry
      if (index >= 0) {
        const filtered = publicTrips.filter(t => t.id !== trip.id);
        savePublicTrips(filtered);
      }
      return;
    }

    const shareSlug = trip.shareSlug || generateTripShareHash('tr');
    const memoriesShareSlug = trip.memoriesShareSlug || generateTripShareHash('mem');
    const shareCode = trip.shareCode || `sh_${trip.id.replace(/[^a-zA-Z0-9]/g, '').slice(-8)}_${Math.random().toString(36).slice(2, 6)}`;

    const syncedTrip: Trip = {
      ...trip,
      shareSlug,
      memoriesShareSlug,
      shareCode,
      creatorName: trip.creatorName || creator?.name || 'Fellow Traveler',
      creatorAvatar: trip.creatorAvatar || creator?.avatarUrl || '',
      creatorBio: trip.creatorBio || creator?.bio || '',
      creatorHomeCountry: trip.creatorHomeCountry || creator?.homeCountry || '',
      likesCount: trip.likesCount !== undefined ? trip.likesCount : 0,
      clonesCount: trip.clonesCount !== undefined ? trip.clonesCount : 0,
      updatedAt: new Date().toISOString()
    };

    if (index >= 0) {
      publicTrips[index] = syncedTrip;
    } else {
      publicTrips.unshift(syncedTrip);
    }

    savePublicTrips(publicTrips);

    // Sync directly to backend database
    api.saveTrip(syncedTrip).catch(() => {
      // Safe offline
    });
  } catch (err) {
    console.error('Failed to sync trip to public registry:', err);
  }
}

/**
 * Generate full share URL for Itinerary Magazine or Trip Memories using unique hashes
 */
export function getTripShareUrl(tripOrId: Trip | string, type: 'itinerary' | 'memories' = 'itinerary'): string {
  const origin = window.location.origin;
  if (typeof tripOrId === 'string') {
    return `${origin}/share/${type}/${encodeURIComponent(tripOrId)}`;
  }
  const identifier = type === 'memories'
    ? (tripOrId.memoriesShareSlug || tripOrId.shareSlug || tripOrId.id)
    : (tripOrId.shareSlug || tripOrId.id);
  return `${origin}/share/${type}/${encodeURIComponent(identifier)}`;
}

/**
 * Check if a viewer can view the itinerary
 */
export function canViewItinerary(trip: Trip, viewerUserId?: string): boolean {
  // Creator can always view
  if (viewerUserId && trip.userId && viewerUserId === trip.userId) {
    return true;
  }
  // Publicly accessible if marked isItineraryPublic or has shareSlug
  return Boolean(trip.isItineraryPublic || trip.publishToCommunity || trip.shareSlug);
}

/**
 * Check if a viewer can view the memories
 */
export function canViewMemories(trip: Trip, viewerUserId?: string): boolean {
  // Creator can always view
  if (viewerUserId && trip.userId && viewerUserId === trip.userId) {
    return true;
  }
  // Publicly accessible if marked isMemoriesPublic or has memoriesShareSlug
  return Boolean(trip.isMemoriesPublic || trip.publishToCommunity || trip.memoriesShareSlug);
}

/**
 * Check if current user has liked this trip
 */
export function hasUserLikedTrip(tripId: string, userId: string = 'guest'): boolean {
  try {
    const raw = localStorage.getItem(`${USER_LIKES_PREFIX}${userId}`);
    if (!raw) return false;
    const likes: string[] = JSON.parse(raw);
    return Array.isArray(likes) && likes.includes(tripId);
  } catch {
    return false;
  }
}

/**
 * Toggle like for a trip and update like count
 */
export function toggleTripLike(tripId: string, userId: string = 'guest'): { isLiked: boolean; newCount: number } {
  try {
    const key = `${USER_LIKES_PREFIX}${userId}`;
    const raw = localStorage.getItem(key);
    let likes: string[] = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(likes)) likes = [];

    const isAlreadyLiked = likes.includes(tripId);
    let isLiked = false;

    if (isAlreadyLiked) {
      likes = likes.filter(id => id !== tripId);
      isLiked = false;
    } else {
      likes.push(tripId);
      isLiked = true;
    }
    localStorage.setItem(key, JSON.stringify(likes));

    // Update public registry
    const publicTrips = getPublicTrips();
    const trip = publicTrips.find(t => t.id === tripId);
    let currentCount = trip?.likesCount || 0;
    const newCount = Math.max(0, isLiked ? currentCount + 1 : currentCount - 1);

    if (trip) {
      trip.likesCount = newCount;
      savePublicTrips(publicTrips);
    }

    return { isLiked, newCount };
  } catch (error) {
    console.error('Failed to toggle like:', error);
    return { isLiked: true, newCount: 1 };
  }
}

/**
 * "Clone trip to Workspace"
 * Clones a shared trip into the active user's workspace as a completely new, distinct draft trip.
 */
export function cloneTripToWorkspace(trip: Trip, targetUserId?: string): Trip {
  const clonedId = `trip_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const currentUser = getCurrentUser();
  const effectiveUserId = targetUserId || currentUser?.id || 'guest';

  // Deep clone days and regenerate unique IDs for every activity
  const clonedDays = trip.days.map((day, dIdx) => ({
    ...day,
    activities: (day.activities || []).map((act, aIdx) => ({
      ...act,
      id: `act_${Date.now()}_${dIdx}_${aIdx}_${Math.random().toString(36).slice(2, 6)}`
    }))
  }));

  // Deep clone expenses if any and regenerate unique IDs
  const clonedExpenses = (trip.expenses || []).map((exp, eIdx) => ({
    ...exp,
    id: `exp_${Date.now()}_${eIdx}_${Math.random().toString(36).slice(2, 6)}`
  }));

  const clonedTrip: Trip = {
    ...trip,
    id: clonedId,
    userId: effectiveUserId,
    title: trip.title || `${trip.destination} Itinerary`,
    status: 'draft', // Always created as a new draft trip
    isItineraryPublic: false,
    isMemoriesPublic: false,
    publishToCommunity: false,
    shareSlug: undefined,
    memoriesShareSlug: undefined,
    shareCode: undefined,
    likesCount: 0,
    clonesCount: 0,
    creatorName: currentUser?.name || currentUser?.username || undefined,
    creatorAvatar: currentUser?.avatarUrl || undefined,
    creatorBio: currentUser?.bio || undefined,
    creatorHomeCountry: currentUser?.homeCountry || undefined,
    days: clonedDays,
    expenses: clonedExpenses,
    memories: [], // Clean slate for new user's personal memories & photos
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  // Save to target user's storage and sync to backend API
  saveTrip(clonedTrip, effectiveUserId);

  // Increment clonesCount on original in public registry
  const publicTrips = getPublicTrips();
  const orig = publicTrips.find(t => t.id === trip.id);
  if (orig) {
    orig.clonesCount = (orig.clonesCount || 0) + 1;
    savePublicTrips(publicTrips);
  }

  return clonedTrip;
}
