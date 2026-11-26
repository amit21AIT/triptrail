import type { User, UserSession, AuthCredentials, SignUpData, UserProfileUpdates, UserStats } from '../types/auth';
import { normalizeCurrencyCode, type Trip } from '../types/trip';
import { DEMO_USER_TRIPS } from './destinationsData';
import { api } from './apiClient';

export function generateAtlasShareHash(): string {
  const chars = '23456789abcdefghjkmnpqrstuvwxyz';
  let hash = 'at_';
  for (let i = 0; i < 10; i++) {
    hash += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return hash;
}

export function generateUsername(name: string, email?: string): string {
  const base = name || (email ? email.split('@')[0] : 'traveler');
  let clean = base.toLowerCase().trim().replace(/[^a-z0-9]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '');
  if (!clean || clean.length < 2) clean = 'traveler';
  return clean;
}

const USERS_STORAGE_KEY = 'roamcanvas_users_db';
const SESSION_STORAGE_KEY = 'roamcanvas_active_session';
const CURRENT_USER_STORAGE_KEY = 'roamcanvas_current_user';
const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

const sessionStore = sessionStorage;

interface StoredUserAccount {
  user: User;
  passwordHash: string;
  salt: string;
}

function getAllStoredAccounts(): StoredUserAccount[] {
  try {
    const raw = localStorage.getItem(USERS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveAllStoredAccounts(accounts: StoredUserAccount[]): void {
  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(accounts));
}

function isStorageQuotaError(error: unknown): boolean {
  return error instanceof DOMException && (
    error.name === 'QuotaExceededError' ||
    error.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    error.code === 22
  );
}

function normalizeUserObject(user: User): User {
  return {
    ...user,
    avatarUrl: user.avatarUrl || undefined,
    phone: user.phone || undefined,
    bio: user.bio || undefined,
    homeCity: user.homeCity || undefined,
    homeCountry: user.homeCountry || 'IN',
    preferredCurrency: normalizeCurrencyCode(user.preferredCurrency || 'INR')
  };
}

function migrateLegacyLocalUserId(oldId: string, newId: string): void {
  if (!oldId || !newId || oldId === newId) return;
  try {
    const oldTripKey = `roamcanvas_user_trips_${oldId}`;
    const newTripKey = `roamcanvas_user_trips_${newId}`;
    const oldTripsRaw = localStorage.getItem(oldTripKey);
    if (oldTripsRaw && !localStorage.getItem(newTripKey)) {
      const parsed = JSON.parse(oldTripsRaw);
      if (Array.isArray(parsed)) {
        const migrated = parsed.map((t: any) => ({ ...t, userId: newId }));
        localStorage.setItem(newTripKey, JSON.stringify(migrated));
      }
      localStorage.removeItem(oldTripKey);
    }

    const oldCountriesKey = `roamcanvas_roammap_countries_${oldId}`;
    const newCountriesKey = `roamcanvas_roammap_countries_${newId}`;
    const oldCountries = localStorage.getItem(oldCountriesKey);
    if (oldCountries && !localStorage.getItem(newCountriesKey)) {
      localStorage.setItem(newCountriesKey, oldCountries);
      localStorage.removeItem(oldCountriesKey);
    }

    const oldHomeKey = `roamcanvas_roammap_homeCountry_${oldId}`;
    const newHomeKey = `roamcanvas_roammap_homeCountry_${newId}`;
    const oldHome = localStorage.getItem(oldHomeKey);
    if (oldHome && !localStorage.getItem(newHomeKey)) {
      localStorage.setItem(newHomeKey, oldHome);
      localStorage.removeItem(oldHomeKey);
    }

    const statePrefix = `roamcanvas_roammap_states_${oldId}_`;
    const keysToMove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(statePrefix)) keysToMove.push(k);
    }
    for (const oldKey of keysToMove) {
      const countrySuffix = oldKey.slice(statePrefix.length);
      const newKey = `roamcanvas_roammap_states_${newId}_${countrySuffix}`;
      const val = localStorage.getItem(oldKey);
      if (val && !localStorage.getItem(newKey)) {
        localStorage.setItem(newKey, val);
      }
      localStorage.removeItem(oldKey);
    }
  } catch {
    // Ignore storage migration issues
  }
}

function cacheCurrentUser(user: User): void {
  try {
    sessionStore.setItem(CURRENT_USER_STORAGE_KEY, JSON.stringify(user));
  } catch {
    // Ignore sessionStorage errors
  }
}

export function establishServerSession(serverUser: User, token: string): { user: User; session: UserSession } {
  const normalizedServerUser = normalizeUserObject(serverUser);
  const accounts = getAllStoredAccounts();
  const existingIndex = accounts.findIndex(
    account =>
      account.user.id === normalizedServerUser.id ||
      account.user.email.toLowerCase() === normalizedServerUser.email.toLowerCase()
  );

  if (existingIndex >= 0 && accounts[existingIndex].user.id !== normalizedServerUser.id) {
    migrateLegacyLocalUserId(accounts[existingIndex].user.id, normalizedServerUser.id);
  }

  const user: User = existingIndex >= 0
    ? normalizeUserObject({
        ...accounts[existingIndex].user,
        ...normalizedServerUser,
        id: normalizedServerUser.id
      })
    : normalizedServerUser;

  if (existingIndex >= 0) {
    accounts[existingIndex].user = user;
  } else {
    accounts.push({ user, passwordHash: '', salt: '' });
  }

  try {
    saveAllStoredAccounts(accounts);
  } catch (error) {
    if (!isStorageQuotaError(error)) throw error;
  }
  cacheCurrentUser(user);

  const session: UserSession = {
    token,
    userId: user.id,
    expiresAt: Date.now() + SESSION_DURATION_MS
  };
  sessionStore.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  try {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch (error) {
    if (!isStorageQuotaError(error)) throw error;
  }
  return { user, session };
}

// Password Strength Validator
export interface PasswordValidationResult {
  isValid: boolean;
  score: number; // 0 to 4
  errors: string[];
}

export function validatePasswordStrength(password: string): PasswordValidationResult {
  const errors: string[] = [];
  let score = 0;

  if (password.length >= 8) score++;
  else errors.push('Password must be at least 8 characters long');

  if (/[A-Z]/.test(password)) score++;
  else errors.push('Include at least one uppercase letter (A-Z)');

  if (/[0-9]/.test(password)) score++;
  else errors.push('Include at least one number (0-9)');

  if (/[^A-Za-z0-9]/.test(password)) score++;
  else errors.push('Include at least one special character (!@#$%^&*)');

  return {
    isValid: errors.length === 0,
    score,
    errors
  };
}

export function isValidEmail(email: string): boolean {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(email.trim());
}

/**
 * Send 6-digit OTP for user registration.
 * Relies on the backend database as the authoritative source of registered emails.
 */
export async function sendRegistrationOtp(email: string, name?: string): Promise<{ success: boolean; message: string }> {
  const cleanEmail = email.trim().toLowerCase();

  if (!isValidEmail(cleanEmail)) {
    throw new Error('Please enter a valid email address.');
  }

  const apiRes = await api.sendOtp({ email: cleanEmail, name });
  if (!apiRes.success) {
    if (apiRes.error && apiRes.error.toLowerCase().includes('already exists')) {
      throw new Error('An account with this email address already exists. Please sign in instead.');
    }
    throw new Error(apiRes.error || 'Failed to send verification email. Please check the address or try again.');
  }

  return {
    success: true,
    message: apiRes.data?.message || `Verification code sent to ${cleanEmail}`
  };
}

/**
 * Verify 6-digit OTP via server
 */
export async function verifyRegistrationOtp(email: string, otp: string): Promise<boolean> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanOtp = otp.trim();

  if (!cleanOtp || cleanOtp.length !== 6) {
    throw new Error('Please enter a valid 6-digit verification code.');
  }

  const apiRes = await api.verifyOtp({ email: cleanEmail, otp: cleanOtp });
  if (apiRes.success) {
    return true;
  }

  throw new Error(apiRes.error || 'Incorrect verification code. Please check your email and try again.');
}

// Sign Up
export async function registerUser(data: SignUpData): Promise<{ user: User; session: UserSession }> {
  const cleanEmail = data.email.trim().toLowerCase();
  const cleanName = data.name.trim();

  if (!cleanName) {
    throw new Error('Please enter your full name');
  }

  if (!isValidEmail(cleanEmail)) {
    throw new Error('Please enter a valid email address');
  }

  if (!data.homeCountry) {
    throw new Error('Please select your home country');
  }

  const passValidation = validatePasswordStrength(data.password);
  if (!passValidation.isValid) {
    throw new Error(passValidation.errors[0]);
  }

  if (data.password !== data.confirmPassword) {
    throw new Error('Passwords do not match');
  }

  const result = await api.register({
    name: cleanName,
    email: cleanEmail,
    password: data.password,
    otp: data.otp,
    homeCountry: data.homeCountry,
    phone: data.phone,
    avatarUrl: data.avatarUrl,
    bio: data.bio
  });
  if (!result.success || !result.data?.user || !result.data?.token) {
    throw new Error(result.error || 'Could not create a secure account. Please try again.');
  }

  return establishServerSession(result.data.user, result.data.token);
}

// Sign In
export async function authenticateUser(credentials: AuthCredentials): Promise<{ user: User; session: UserSession }> {
  const cleanEmail = credentials.email.trim().toLowerCase();

  if (!cleanEmail || !credentials.password) {
    throw new Error('Please enter both email and password');
  }

  const result = await api.login({ email: cleanEmail, password: credentials.password });
  if (!result.success || !result.data?.user || !result.data?.token) {
    throw new Error(result.error || 'Could not verify your sign-in. Please try again.');
  }
  return establishServerSession(result.data.user, result.data.token);
}

// Get or Initialize Rich Showcase Demo Account
export async function getOrCreateDemoAccount(): Promise<{ user: User; session: UserSession }> {
  const result = await api.demoLogin();
  if (!result.success || !result.data?.user || !result.data?.token) {
    throw new Error(result.error || 'The demo workspace could not be authenticated. Please try again.');
  }

  // Migrate any legacy 'usr_demo_elena_rostova' local storage data to the server user ID
  if (result.data.user.id !== 'usr_demo_elena_rostova') {
    migrateLegacyLocalUserId('usr_demo_elena_rostova', result.data.user.id);
  }

  const established = establishServerSession(result.data.user, result.data.token);

  // Seed demo trips on first access if empty
  try {
    const userKey = `roamcanvas_user_trips_${established.user.id}`;
    const existingRaw = localStorage.getItem(userKey);
    const existingParsed = existingRaw ? JSON.parse(existingRaw) : null;
    if (!Array.isArray(existingParsed) || existingParsed.length === 0) {
      const customizedDemoTrips = DEMO_USER_TRIPS.map(t => ({
        ...t,
        userId: established.user.id
      }));
      localStorage.setItem(userKey, JSON.stringify(customizedDemoTrips));
    }
  } catch (error) {
    if (!isStorageQuotaError(error)) {
      console.warn('Could not seed demo trips in localStorage:', error);
    }
  }

  return established;
}

// Sign Out
export function signOutUser(): void {
  void api.logout();
  sessionStore.removeItem(SESSION_STORAGE_KEY);
  sessionStore.removeItem(CURRENT_USER_STORAGE_KEY);
  localStorage.removeItem(SESSION_STORAGE_KEY);
}

// Get Active Session & User
export function getActiveSession(): UserSession | null {
  try {
    const raw = sessionStore.getItem(SESSION_STORAGE_KEY) || localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const session: UserSession = JSON.parse(raw);
    if (session.expiresAt < Date.now()) {
      signOutUser();
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

export function saveOrUpdateUser(user: User): void {
  const normalized = normalizeUserObject(user);
  const accounts = getAllStoredAccounts();
  const index = accounts.findIndex(
    a => a.user.id === normalized.id || (normalized.email && a.user.email.toLowerCase() === normalized.email.toLowerCase())
  );
  if (index >= 0) {
    accounts[index].user = { ...accounts[index].user, ...normalized };
  } else {
    accounts.push({
      user: normalized,
      passwordHash: '',
      salt: ''
    });
  }
  try {
    saveAllStoredAccounts(accounts);
  } catch (error) {
    if (!isStorageQuotaError(error)) throw error;
  }
}

export function getCurrentUser(): User | null {
  const session = getActiveSession();
  if (!session) return null;

  try {
    const cachedUser = JSON.parse(sessionStore.getItem(CURRENT_USER_STORAGE_KEY) || 'null') as User | null;
    if (cachedUser?.id === session.userId) return normalizeUserObject(cachedUser);
  } catch {
    sessionStore.removeItem(CURRENT_USER_STORAGE_KEY);
  }

  const accounts = getAllStoredAccounts();
  const account = accounts.find(a => a.user.id === session.userId);
  if (!account) return null;

  let changed = false;
  if (!account.user.atlasShareHash) {
    account.user.atlasShareHash = generateAtlasShareHash();
    changed = true;
  }
  if (!account.user.username) {
    account.user.username = generateUsername(account.user.name, account.user.email);
    changed = true;
  }
  if (changed) {
    try {
      saveAllStoredAccounts(accounts);
    } catch {
      // Ignore quota errors
    }
  }

  return normalizeUserObject(account.user);
}

// Update Profile
export async function updateUserProfile(userId: string, updates: UserProfileUpdates): Promise<User> {
  const accounts = getAllStoredAccounts();
  const index = accounts.findIndex(a => a.user.id === userId);
  const currentUser = index >= 0 ? accounts[index].user : getCurrentUser();
  if (!currentUser || currentUser.id !== userId) {
    throw new Error('User not found');
  }

  const activeSession = getActiveSession();
  if (!activeSession || activeSession.token.split('.').length !== 3) {
    throw new Error('Your session is no longer valid. Please sign in again.');
  }

  // Only send defined profile update properties (never full User object metadata or nulls)
  const cleanPayload: UserProfileUpdates = {};
  if (updates.name !== undefined) cleanPayload.name = updates.name.trim();
  if (updates.avatarUrl !== undefined) cleanPayload.avatarUrl = updates.avatarUrl;
  if (updates.phone !== undefined) cleanPayload.phone = updates.phone;
  if (updates.bio !== undefined) cleanPayload.bio = updates.bio;
  if (updates.homeCity !== undefined) cleanPayload.homeCity = updates.homeCity;
  if (updates.homeCountry !== undefined) cleanPayload.homeCountry = updates.homeCountry;
  if (updates.preferredCurrency !== undefined) {
    cleanPayload.preferredCurrency = normalizeCurrencyCode(updates.preferredCurrency);
  }
  if (updates.favoriteVibes !== undefined) cleanPayload.favoriteVibes = updates.favoriteVibes;
  if (updates.isProfileCompleted !== undefined) cleanPayload.isProfileCompleted = updates.isProfileCompleted;

  const result = await api.updateProfile(cleanPayload);
  if (!result.success || !result.data?.user) {
    throw new Error(result.error || 'Could not save your profile. Please try again.');
  }

  const updatedUser: User = normalizeUserObject({
    ...currentUser,
    ...result.data.user,
    id: result.data.user.id || currentUser.id
  });

  if (index >= 0) {
    accounts[index].user = updatedUser;
    try {
      saveAllStoredAccounts(accounts);
    } catch (error) {
      if (!isStorageQuotaError(error)) throw error;
    }
  }
  cacheCurrentUser(updatedUser);
  return updatedUser;
}

export function isDemoUser(user?: { id?: string; email?: string } | null): boolean {
  if (!user) return false;
  return (
    user.id === 'usr_demo_elena_rostova' ||
    Boolean(user.email && user.email.toLowerCase() === 'demo@roamcanvas.app')
  );
}

// Compute user statistics from trips
export function computeUserStats(trips: Trip[]): UserStats {
  const totalTrips = trips.length;
  const completedTrips = trips.filter(t => t.status === 'completed').length;
  const totalDaysPlanned = trips.reduce((sum, t) => sum + (t.daysCount || t.days.length), 0);
  const totalPlacesVisited = trips.reduce((sum, t) => {
    return sum + t.days.reduce((dSum, d) => dSum + d.activities.length, 0);
  }, 0);
  const totalPhotosCaptured = trips.reduce((sum, t) => {
    if (!t.memories) return sum;
    return sum + t.memories.reduce((mSum, m) => mSum + (m.photos?.length || 0), 0);
  }, 0);

  return {
    totalTrips,
    completedTrips,
    totalDaysPlanned,
    totalPlacesVisited,
    totalPhotosCaptured
  };
}
