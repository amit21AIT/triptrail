import type { TrackedCountry, TrackedState, TravelTrackerStats } from '../types/travelTracker';
import type { User } from '../types/auth';
import { getCurrentUser } from './auth';
import { api } from './apiClient';
import { getDefaultAvatarUrl } from './timezoneUtils';
import {
  getTrackedCountries,
  getTrackedStates,
  getUserHomeCountry,
  calculateTrackerStats,
  syncTrackedCountriesToBackend,
  resolveCountryMeta
} from './travelTrackerStorage';

export interface SharedAtlasProfile {
  userId: string;
  username: string; // e.g. 'elena_rostova' or 'amitsingh'
  atlasShareHash?: string; // Unique URL-safe hash e.g. 'at_8k9x2m4p'
  name: string;
  avatarUrl?: string;
  bio?: string;
  homeCountry: string; // ISO Code e.g. 'IT', 'US', 'IN'
  homeCity?: string;
  isAtlasPublic: boolean;
  trackedCountries: TrackedCountry[];
  trackedStates: TrackedState[];
  stats: TravelTrackerStats;
  updatedAt: string;
}

const PUBLIC_ATLAS_STORAGE_KEY = 'roamcanvas_shared_atlas_profiles';
const USER_ATLAS_PRIVACY_PREFIX = 'roamcanvas_atlas_privacy_';

/**
 * Clean username slug generator from user name/email
 */
export function generateUsername(user?: User | null): string {
  const target = user || getCurrentUser();
  if (!target) return 'elena';
  if (target.name) {
    const slug = target.name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '');
    if (slug) return slug;
  }
  if (target.email) {
    const prefix = target.email.split('@')[0];
    const slug = prefix
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]/g, '_')
      .replace(/_+/g, '_');
    if (slug) return slug;
  }
  return (target.id || 'elena').replace(/[^a-z0-9]/g, '_');
}

/**
 * Initial curated showcase atlas profiles
 */
const INITIAL_DEMO_PROFILES: SharedAtlasProfile[] = [
  {
    userId: 'usr_demo_elena_rostova',
    username: 'elena',
    atlasShareHash: 'at_elena_voyage',
    name: 'Elena Rostova',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
    bio: 'Landscape photographer & slow-travel enthusiast exploring alpine peaks, coastal paths & European historic alleys.',
    homeCountry: 'IN',
    homeCity: 'Mumbai',
    isAtlasPublic: true,
    trackedCountries: [
      {
        countryCode: 'IT',
        countryName: 'Italy',
        flag: '🇮🇹',
        continent: 'Europe',
        status: 'visited',
        color: '#ff6b4a',
        coordinates: [41.8719, 12.5674],
        yearVisited: 2025,
        rating: 5,
        favoritePlaces: ['Rome Colosseum', 'Amalfi Coast', 'Florence Duomo', 'Venice Grand Canal'],
        notes: 'Spent 2 weeks hiking the Path of the Gods and watching golden hour sunsets over Positano.',
        updatedAt: '2025-05-15T00:00:00.000Z'
      },
      {
        countryCode: 'FR',
        countryName: 'France',
        flag: '🇫🇷',
        continent: 'Europe',
        status: 'visited',
        color: '#8b5cf6',
        coordinates: [46.2276, 2.2137],
        yearVisited: 2024,
        rating: 5,
        favoritePlaces: ['Paris Montmartre', 'Nice Promenade', 'Chamonix Mont-Blanc'],
        notes: 'Sipping espresso in Parisian bistros and taking the panoramic cable car in Chamonix.',
        updatedAt: '2024-09-10T00:00:00.000Z'
      },
      {
        countryCode: 'CH',
        countryName: 'Switzerland',
        flag: '🇨🇭',
        continent: 'Europe',
        status: 'visited',
        color: '#10b981',
        coordinates: [46.8182, 8.2275],
        yearVisited: 2023,
        rating: 5,
        favoritePlaces: ['Lauterbrunnen Valley', 'Matterhorn Zermatt', 'Lake Lucerne'],
        notes: 'The alpine trails and train journeys never fail to amaze.',
        updatedAt: '2023-01-01T00:00:00.000Z'
      },
      {
        countryCode: 'ES',
        countryName: 'Spain',
        flag: '🇪🇸',
        continent: 'Europe',
        status: 'visited',
        color: '#f59e0b',
        coordinates: [40.4637, -3.7492],
        yearVisited: 2023,
        rating: 4,
        favoritePlaces: ['Barcelona Sagrada Família', 'Seville Plaza', 'Granada Alhambra'],
        notes: 'Tapas hopping in Barcelona and flamenco nights in Seville.',
        updatedAt: '2023-11-20T00:00:00.000Z'
      },
      {
        countryCode: 'JP',
        countryName: 'Japan',
        flag: '🇯🇵',
        continent: 'Asia',
        status: 'visited',
        color: '#ec4899',
        coordinates: [36.2048, 138.2529],
        yearVisited: 2022,
        rating: 5,
        favoritePlaces: ['Kyoto Fushimi Inari', 'Tokyo Shibuya', 'Nara Deer Park', 'Hakone Onsen'],
        notes: 'Cherry blossom season in Kyoto and ramen hunting in Shinjuku alleys.',
        updatedAt: '2022-04-12T00:00:00.000Z'
      },
      {
        countryCode: 'GR',
        countryName: 'Greece',
        flag: '🇬🇷',
        continent: 'Europe',
        status: 'visited',
        color: '#06b6d4',
        coordinates: [39.0742, 21.8243],
        yearVisited: 2021,
        rating: 5,
        favoritePlaces: ['Santorini Oia', 'Athens Acropolis', 'Crete Balos'],
        notes: 'Cobblestone streets and sunsets over the Aegean.',
        updatedAt: '2021-08-18T00:00:00.000Z'
      },
      {
        countryCode: 'NO',
        countryName: 'Norway',
        flag: '🇳🇴',
        continent: 'Europe',
        status: 'bucket_list',
        color: '#38bdf8',
        coordinates: [60.472, 8.4689],
        targetYear: 2026,
        notes: 'Dreaming of the Northern Lights in Tromsø and sailing through the Geirangerfjord.',
        updatedAt: '2026-01-10T00:00:00.000Z'
      },
      {
        countryCode: 'IS',
        countryName: 'Iceland',
        flag: '🇮🇸',
        continent: 'Europe',
        status: 'bucket_list',
        color: '#6366f1',
        coordinates: [64.9631, -19.0208],
        targetYear: 2027,
        notes: 'Ring Road campervan roadtrip, glacial lagoons and geothermal hot springs.',
        updatedAt: '2026-02-01T00:00:00.000Z'
      },
      {
        countryCode: 'NZ',
        countryName: 'New Zealand',
        flag: '🇳🇿',
        continent: 'Oceania',
        status: 'bucket_list',
        color: '#14b8a6',
        coordinates: [-40.9006, 174.886],
        targetYear: 2028,
        notes: 'South Island fiords, Milford Sound trek and stargazing in Lake Tekapo.',
        updatedAt: '2026-03-05T00:00:00.000Z'
      }
    ],
    trackedStates: [
      {
        countryCode: 'IN',
        stateCode: 'MH',
        stateName: 'Maharashtra',
        status: 'visited',
        color: '#ff6b4a',
        yearVisited: 2024,
        notes: 'Marine Drive sunsets and Sahyadri mountain trekking.',
        updatedAt: '2024-05-15T00:00:00.000Z'
      },
      {
        countryCode: 'IN',
        stateCode: 'RJ',
        stateName: 'Rajasthan',
        status: 'visited',
        color: '#f59e0b',
        yearVisited: 2023,
        notes: 'Forts of Jaipur, Udaipur lakes, and desert camping in Jaisalmer.',
        updatedAt: '2023-11-20T00:00:00.000Z'
      },
      {
        countryCode: 'IN',
        stateCode: 'GA',
        stateName: 'Goa',
        status: 'visited',
        color: '#10b981',
        yearVisited: 2025,
        notes: 'Old Goa churches and peaceful South Goa coastal trails.',
        updatedAt: '2025-01-10T00:00:00.000Z'
      },
      {
        countryCode: 'IN',
        stateCode: 'KL',
        stateName: 'Kerala',
        status: 'bucket_list',
        color: '#38bdf8',
        yearVisited: 2026,
        notes: 'Alleppey backwaters houseboat stay and Munnar tea plantations.',
        updatedAt: '2026-02-01T00:00:00.000Z'
      },
      {
        countryCode: 'IN',
        stateCode: 'HP',
        stateName: 'Himachal Pradesh',
        status: 'bucket_list',
        color: '#8b5cf6',
        yearVisited: 2027,
        notes: 'Spiti valley stargazing and snow trails.',
        updatedAt: '2026-03-01T00:00:00.000Z'
      }
    ],
    stats: {
      visitedCount: 6,
      bucketListCount: 3,
      worldPercentage: 3.1,
      continentsExplored: 2,
      totalContinents: 7,
      explorerRank: 'World Voyager',
      rankEmoji: '✈️',
      nextRankThreshold: 10
    },
    updatedAt: '2026-08-20T00:00:00.000Z'
  }
];

/**
 * Get all public atlas profiles from storage
 */
export function getAllPublicAtlasProfiles(): SharedAtlasProfile[] {
  try {
    const raw = localStorage.getItem(PUBLIC_ATLAS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(PUBLIC_ATLAS_STORAGE_KEY, JSON.stringify(INITIAL_DEMO_PROFILES));
      return INITIAL_DEMO_PROFILES;
    }
    const parsed: SharedAtlasProfile[] = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      localStorage.setItem(PUBLIC_ATLAS_STORAGE_KEY, JSON.stringify(INITIAL_DEMO_PROFILES));
      return INITIAL_DEMO_PROFILES;
    }
    return parsed;
  } catch {
    return INITIAL_DEMO_PROFILES;
  }
}

/**
 * Save all public atlas profiles
 */
function saveAllPublicAtlasProfiles(profiles: SharedAtlasProfile[]): void {
  try {
    localStorage.setItem(PUBLIC_ATLAS_STORAGE_KEY, JSON.stringify(profiles));
  } catch (err) {
    console.error('Failed to save public atlas profiles:', err);
  }
}

/**
 * Check if a user's atlas is public
 */
export function isAtlasPublic(userId?: string): boolean {
  if (!userId) return false;
  try {
    const raw = localStorage.getItem(`${USER_ATLAS_PRIVACY_PREFIX}${userId}`);
    if (raw === null) return false;
    return raw === 'true';
  } catch {
    return false;
  }
}

/**
 * Toggle user's atlas privacy
 */
export function toggleAtlasPrivacy(userId: string, isPublic: boolean, currentUser?: User | null): boolean {
  try {
    localStorage.setItem(`${USER_ATLAS_PRIVACY_PREFIX}${userId}`, isPublic ? 'true' : 'false');
    syncAtlasToPublicRegistry(userId, currentUser);
    return isPublic;
  } catch {
    return isPublic;
  }
}

/**
 * Synchronize current user's atlas state to public registry
 */
export function syncAtlasToPublicRegistry(userId: string, currentUser?: User | null): SharedAtlasProfile {
  const activeUser = currentUser || getCurrentUser();
  const trackedCountries = getTrackedCountries(userId);
  const homeCountry = activeUser?.homeCountry || getUserHomeCountry(userId) || 'IN';
  const trackedStates = getTrackedStates(homeCountry, userId);
  const stats = calculateTrackerStats(trackedCountries);
  const isPublic = isAtlasPublic(userId);
  const username = activeUser?.username || generateUsername(activeUser);
  const atlasShareHash = activeUser?.atlasShareHash || (userId === 'usr_demo_elena_rostova' ? 'at_elena_voyage' : `at_${userId.replace(/[^a-z0-9]/gi, '').slice(-8)}`);
  const name = activeUser?.name || 'Traveler';

  const profile: SharedAtlasProfile = {
    userId,
    username,
    atlasShareHash,
    name,
    avatarUrl: activeUser?.avatarUrl || getDefaultAvatarUrl(name),
    bio: activeUser?.bio || undefined,
    homeCountry,
    homeCity: activeUser?.homeCity || undefined,
    isAtlasPublic: isPublic,
    trackedCountries,
    trackedStates,
    stats,
    updatedAt: new Date().toISOString()
  };

  const existing = getAllPublicAtlasProfiles();
  const idx = existing.findIndex(p => p.userId === userId || p.username.toLowerCase() === username.toLowerCase() || (atlasShareHash && p.atlasShareHash === atlasShareHash));

  let updated: SharedAtlasProfile[];
  if (idx >= 0) {
    updated = [...existing];
    updated[idx] = profile;
  } else {
    updated = [profile, ...existing];
  }

  saveAllPublicAtlasProfiles(updated);

  if (userId && userId !== 'guest') {
    syncTrackedCountriesToBackend(userId);
  }

  return profile;
}

/**
 * Look up a public atlas profile by username or userId synchronously from local storage
 */
export function getPublicAtlasProfile(usernameOrUserId: string, currentUser?: User | null): SharedAtlasProfile | null {
  if (!usernameOrUserId) return null;

  const decoded = decodeURIComponent(usernameOrUserId).trim();
  const normalized = decoded.toLowerCase().replace(/^@/, '');
  const activeUser = currentUser || getCurrentUser();

  // 1. If looking at own profile while logged in
  if (activeUser) {
    const userSlug = activeUser.username || generateUsername(activeUser);
    if (
      activeUser.id.toLowerCase() === normalized ||
      (activeUser.atlasShareHash && activeUser.atlasShareHash.toLowerCase() === normalized) ||
      userSlug.toLowerCase() === normalized ||
      normalized === 'me' ||
      normalized === activeUser.name.toLowerCase().replace(/[^a-z0-9]/g, '_')
    ) {
      return syncAtlasToPublicRegistry(activeUser.id, activeUser);
    }
  }

  // 2. Check public profiles registry
  const profiles = getAllPublicAtlasProfiles();
  const found = profiles.find(p =>
    (p.atlasShareHash && p.atlasShareHash.toLowerCase() === normalized) ||
    (p.username && p.username.toLowerCase() === normalized) ||
    (p.userId && p.userId.toLowerCase() === normalized) ||
    (p.name && p.name.toLowerCase().replace(/[^a-z0-9]/g, '_') === normalized) ||
    p.atlasShareHash === decoded ||
    p.username === decoded ||
    p.userId === decoded
  );

  if (found) {
    return found;
  }

  // 3. Scan local user accounts in storage
  try {
    const rawAccounts = localStorage.getItem('roamcanvas_users_db');
    if (rawAccounts) {
      const accounts = JSON.parse(rawAccounts);
      if (Array.isArray(accounts)) {
        const matched = accounts.find((a: any) =>
          (a.user?.atlasShareHash && a.user.atlasShareHash.toLowerCase() === normalized) ||
          (a.user?.username && a.user.username.toLowerCase() === normalized) ||
          (a.user?.id && a.user.id.toLowerCase() === normalized) ||
          (a.user?.name && a.user.name.toLowerCase().replace(/[^a-z0-9]/g, '_') === normalized)
        );
        if (matched?.user) {
          return syncAtlasToPublicRegistry(matched.user.id, matched.user);
        }
      }
    }
  } catch {
    // Ignore
  }

  // 4. Check demo user profiles
  const demoFound = INITIAL_DEMO_PROFILES.find(p =>
    (p.atlasShareHash && p.atlasShareHash.toLowerCase() === normalized) ||
    (p.username && p.username.toLowerCase() === normalized) ||
    (p.userId && p.userId.toLowerCase() === normalized)
  );

  if (demoFound) return demoFound;

  return null;
}

/**
 * Asynchronously fetch public atlas profile from local registry or backend database
 */
export async function fetchPublicAtlasProfile(usernameOrHashOrId: string, currentUser?: User | null): Promise<SharedAtlasProfile | null> {
  if (!usernameOrHashOrId) return null;
  const cleanId = decodeURIComponent(usernameOrHashOrId).trim();

  const local = getPublicAtlasProfile(cleanId, currentUser);
  if (local && (local.userId === currentUser?.id || local.userId === 'usr_demo_elena_rostova')) return local;

  // 2. Query backend API public tracker endpoint
  try {
    const res = await api.getPublicAtlasProfile(cleanId);
    if (res.success && res.data?.profile) {
      const p = res.data.profile;
      if (Array.isArray(p.trackedCountries)) {
        p.trackedCountries = p.trackedCountries.map((c: any) => {
          const meta = resolveCountryMeta(c.countryName || c.countryCode, c.countryCode);
          return {
            ...c,
            flag: c.flag && c.flag !== '🏳️' ? c.flag : meta.flag,
            continent: c.continent && c.continent !== 'Global' ? c.continent : meta.continent,
            coordinates: c.coordinates || meta.coordinates
          };
        });
      }
      p.stats = calculateTrackerStats(p.trackedCountries || []);
      return p;
    }
  } catch (err) {
    console.warn('[Atlas Share] Backend public profile lookup failed:', err);
  }

  return null;
}

/**
 * Generate full sharable Atlas URL with unique hash
 */
export function getAtlasShareUrl(userOrHash?: User | string | null): string {
  const origin = window.location.origin;
  if (!userOrHash) return `${origin}/share/atlas/at_elena_voyage`;

  if (typeof userOrHash === 'string') {
    const clean = decodeURIComponent(userOrHash).toLowerCase().trim().replace(/^@/, '');
    if (clean.startsWith('at_')) {
      return `${origin}/share/atlas/${encodeURIComponent(clean)}`;
    }
    // Check if we have a cached profile with an atlasShareHash
    const local = getPublicAtlasProfile(clean);
    if (local?.atlasShareHash) {
      return `${origin}/share/atlas/${encodeURIComponent(local.atlasShareHash)}`;
    }
    return `${origin}/share/atlas/${encodeURIComponent(clean)}`;
  }

  const hash = userOrHash.atlasShareHash || (userOrHash.id ? `at_${userOrHash.id.replace(/[^a-z0-9]/gi, '').slice(-8)}` : 'at_voyager');
  return `${origin}/share/atlas/${encodeURIComponent(hash)}`;
}
