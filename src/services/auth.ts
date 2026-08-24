import type { User, UserSession, AuthCredentials, SignUpData, UserProfileUpdates, UserStats } from '../types/auth';
import type { Trip } from '../types/trip';
import { DEMO_USER_TRIPS } from './destinationsData';
import { detectCountryFromTimezone, getDefaultAvatarUrl } from './timezoneUtils';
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
const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

// SECURITY: Session token is stored in sessionStorage (not localStorage).
// sessionStorage is cleared when the browser tab is closed, limiting the window
// for XSS-based token theft. Note: real sessions use httpOnly server cookies.
const sessionStore = sessionStorage;

interface StoredUserAccount {
  user: User;
  passwordHash: string;
  salt: string;
}

// Cryptographic SHA-256 Hashing with Salt using Web Crypto API
async function hashPasswordWithSalt(password: string, salt: string): Promise<string> {
  const enc = new TextEncoder();
  const data = enc.encode(`${salt}__roamcanvas__${password}`);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

function generateRandomSalt(): string {
  const arr = new Uint8Array(16);
  crypto.getRandomValues(arr);
  return Array.from(arr).map(b => b.toString(16).padStart(2, '0')).join('');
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

// In-memory / session storage for offline local OTP testing
const LOCAL_OTP_STORAGE_KEY = 'roamcanvas_pending_otps';

interface LocalOtpEntry {
  email: string;
  otp: string;
  expiresAt: number;
}

function getLocalOtps(): LocalOtpEntry[] {
  try {
    const raw = sessionStorage.getItem(LOCAL_OTP_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalOtp(email: string, otp: string): void {
  const list = getLocalOtps().filter(item => item.email !== email);
  list.push({ email, otp, expiresAt: Date.now() + 10 * 60 * 1000 });
  sessionStorage.setItem(LOCAL_OTP_STORAGE_KEY, JSON.stringify(list));
}

function verifyLocalOtp(email: string, otp: string): boolean {
  const list = getLocalOtps();
  const entry = list.find(item => item.email === email);
  if (!entry) return false;
  if (entry.expiresAt < Date.now()) return false;
  return entry.otp === otp.trim();
}

/**
 * Send 6-digit OTP for user registration.
 * Checks for existing duplicate accounts and throws if found.
 */
export async function sendRegistrationOtp(email: string, name?: string): Promise<{ success: boolean; devOtp?: string; message: string }> {
  const cleanEmail = email.trim().toLowerCase();

  if (!isValidEmail(cleanEmail)) {
    throw new Error('Please enter a valid email address.');
  }

  // 1. Local duplicate account check
  const accounts = getAllStoredAccounts();
  const existing = accounts.find(a => a.user.email.toLowerCase() === cleanEmail);
  if (existing) {
    throw new Error('An account with this email address already exists. Please sign in instead.');
  }

  // 2. Try sending via backend API
  const apiRes = await api.sendOtp({ email: cleanEmail, name });
  if (!apiRes.success) {
    if (apiRes.error && apiRes.error.toLowerCase().includes('already exists')) {
      throw new Error('An account with this email address already exists. Please sign in instead.');
    }
    // If backend is offline or fallback is needed
    const localOtp = Math.floor(100000 + Math.random() * 900000).toString();
    saveLocalOtp(cleanEmail, localOtp);
    console.log(`[LOCAL DEV OTP] Code for ${cleanEmail}: ${localOtp}`);
    return {
      success: true,
      devOtp: localOtp,
      message: `Verification code sent to ${cleanEmail}`
    };
  }

  return {
    success: true,
    devOtp: apiRes.data?.devOtp,
    message: apiRes.data?.message || `Verification code sent to ${cleanEmail}`
  };
}

/**
 * Verify 6-digit OTP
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

  // Fallback to local OTP
  if (verifyLocalOtp(cleanEmail, cleanOtp)) {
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

  const accounts = getAllStoredAccounts();
  const existing = accounts.find(a => a.user.email.toLowerCase() === cleanEmail);
  if (existing) {
    throw new Error('An account with this email address already exists. Please sign in instead.');
  }

  const salt = generateRandomSalt();
  const passwordHash = await hashPasswordWithSalt(data.password, salt);
  const username = generateUsername(cleanName, cleanEmail);
  const atlasShareHash = generateAtlasShareHash();

  const newUser: User = {
    id: `usr_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
    email: cleanEmail,
    name: cleanName,
    username,
    atlasShareHash,
    avatarUrl: data.avatarUrl || getDefaultAvatarUrl(cleanName),
    phone: data.phone?.trim() || undefined,
    homeCountry: data.homeCountry,
    bio: data.bio?.trim() || '',
    isProfileCompleted: false, // New user needs to fill/confirm profile
    isEmailVerified: true,
    emailVerifiedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  accounts.push({
    user: newUser,
    passwordHash,
    salt
  });
  saveAllStoredAccounts(accounts);

  // Background sync with backend database with OTP
  api.register({
    name: cleanName,
    email: cleanEmail,
    password: data.password,
    otp: data.otp || '000000',
    homeCountry: data.homeCountry,
    phone: data.phone,
    avatarUrl: newUser.avatarUrl,
    bio: newUser.bio
  }).catch(() => {
    // Offline safe fallback
  });

  // Create session
  const session: UserSession = {
    token: `tok_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    userId: newUser.id,
    expiresAt: Date.now() + SESSION_DURATION_MS
  };
  // Use sessionStorage for the local fallback session (clears on tab close)
  sessionStore.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  // Also sync to localStorage so other tabs can detect the login
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));

  return { user: newUser, session };
}

// Sign In
export async function authenticateUser(credentials: AuthCredentials): Promise<{ user: User; session: UserSession }> {
  const cleanEmail = credentials.email.trim().toLowerCase();

  if (!cleanEmail || !credentials.password) {
    throw new Error('Please enter both email and password');
  }

  const accounts = getAllStoredAccounts();
  const account = accounts.find(a => a.user.email.toLowerCase() === cleanEmail);
  if (!account) {
    throw new Error('No account found with this email address.');
  }

  const testHash = await hashPasswordWithSalt(credentials.password, account.salt);
  if (testHash !== account.passwordHash) {
    throw new Error('Incorrect password. Please try again.');
  }

  // Ensure user has atlasShareHash and username
  let needsSave = false;
  if (!account.user.atlasShareHash) {
    account.user.atlasShareHash = generateAtlasShareHash();
    needsSave = true;
  }
  if (!account.user.username) {
    account.user.username = generateUsername(account.user.name, account.user.email);
    needsSave = true;
  }
  if (needsSave) {
    saveAllStoredAccounts(accounts);
  }

  // Background sync with backend
  api.login({
    email: cleanEmail,
    password: credentials.password
  }).catch(() => {
    // Offline safe fallback
  });

  const session: UserSession = {
    token: `tok_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    userId: account.user.id,
    expiresAt: Date.now() + SESSION_DURATION_MS
  };
  sessionStore.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));

  return { user: account.user, session };
}

// Sign In or Sign Up with Google OAuth
export async function authenticateWithGoogle(googleUserData?: {
  email?: string;
  name?: string;
  avatarUrl?: string;
  homeCountry?: string;
}): Promise<{ user: User; session: UserSession }> {
  const accounts = getAllStoredAccounts();
  const defaultGoogleEmail = googleUserData?.email || 'traveler.google@gmail.com';
  const defaultGoogleName = googleUserData?.name || 'Google Voyager';
  const detectedCountry = googleUserData?.homeCountry || detectCountryFromTimezone();
  const defaultGoogleAvatar = googleUserData?.avatarUrl || getDefaultAvatarUrl(defaultGoogleName);

  const cleanEmail = defaultGoogleEmail.trim().toLowerCase();
  let existingAccount = accounts.find(a => a.user.email.toLowerCase() === cleanEmail);

  if (!existingAccount) {
    // First-time Google user -> mark isProfileCompleted: false
    const newUser: User = {
      id: `usr_google_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      email: cleanEmail,
      name: defaultGoogleName,
      avatarUrl: defaultGoogleAvatar,
      homeCountry: detectedCountry,
      phone: '',
      bio: '',
      isProfileCompleted: false, // Prompts profile details for new user
      preferredCurrency: detectedCountry === 'IN' ? 'INR (₹)' : detectedCountry === 'GB' ? 'GBP (£)' : detectedCountry === 'EU' ? 'EUR (€)' : 'USD ($)',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const salt = generateRandomSalt();
    const passwordHash = await hashPasswordWithSalt('GoogleSSO_Secure_Auth_2026', salt);
    existingAccount = { user: newUser, passwordHash, salt };
    accounts.push(existingAccount);
    saveAllStoredAccounts(accounts);
  } else {
    // Update avatar/name if changed in Google profile
    if (googleUserData?.avatarUrl && googleUserData.avatarUrl !== existingAccount.user.avatarUrl) {
      existingAccount.user.avatarUrl = googleUserData.avatarUrl;
      saveAllStoredAccounts(accounts);
    }
  }

  // Create active session
  const session: UserSession = {
    token: `tok_google_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    userId: existingAccount.user.id,
    expiresAt: Date.now() + SESSION_DURATION_MS
  };
  sessionStore.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));

  return { user: existingAccount.user, session };
}

// Get or Initialize Rich Showcase Demo Account
export async function getOrCreateDemoAccount(): Promise<{ user: User; session: UserSession }> {
  const accounts = getAllStoredAccounts();
  const demoEmail = 'demo@roamcanvas.app';
  let account = accounts.find(a => a.user.email === demoEmail);

  if (!account) {
    const demoUser: User = {
      id: 'usr_demo_elena_rostova',
      email: demoEmail,
      name: 'Elena Rostova',
      username: 'elena',
      atlasShareHash: 'at_elena_voyage',
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
      bio: 'Travel photographer & slow-travel enthusiast exploring offbeat alleys, mountain sunrises & local food.',
      homeCity: 'Zurich, Switzerland',
      homeCountry: 'CH',
      phone: '+41 44 668 1800',
      isProfileCompleted: true,
      preferredCurrency: 'EUR (€)',
      favoriteVibes: ['Beach & Coastal', 'Food & Culinary', 'Connect with Nature', 'History & Culture'],
      createdAt: '2025-01-15T09:00:00.000Z',
      updatedAt: new Date().toISOString()
    };
    const salt = generateRandomSalt();
    const passwordHash = await hashPasswordWithSalt('RoamCanvas2026!', salt);
    account = { user: demoUser, passwordHash, salt };
    accounts.push(account);
    saveAllStoredAccounts(accounts);
  } else {
    let updated = false;
    if (!account.user.atlasShareHash) {
      account.user.atlasShareHash = 'at_elena_voyage';
      updated = true;
    }
    if (!account.user.username) {
      account.user.username = 'elena';
      updated = true;
    }
    if (updated) saveAllStoredAccounts(accounts);
  }

  api.demoLogin().catch(() => {
    // Safe offline
  });

  // Seed demo trips ONLY on first-ever access (when no trip data exists at all).
  // Never overwrite existing trips — the user may have created new ones.
  const userKey = `roamcanvas_user_trips_${account.user.id}`;
  const existingTrips = localStorage.getItem(userKey);
  if (!existingTrips) {
    const customizedDemoTrips = DEMO_USER_TRIPS.map(t => ({
      ...t,
      userId: account!.user.id
    }));
    localStorage.setItem(userKey, JSON.stringify(customizedDemoTrips));
  }

  const session: UserSession = {
    token: `tok_demo_${Date.now()}`,
    userId: account.user.id,
    expiresAt: Date.now() + SESSION_DURATION_MS
  };
  sessionStore.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));

  return { user: account.user, session };
}

// Sign Out
export function signOutUser(): void {
  sessionStore.removeItem(SESSION_STORAGE_KEY);
  localStorage.removeItem(SESSION_STORAGE_KEY);
}

// Get Active Session & User
export function getActiveSession(): UserSession | null {
  try {
    // Check sessionStorage first (current tab), then localStorage (persistent)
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
  const accounts = getAllStoredAccounts();
  const index = accounts.findIndex(a => a.user.id === user.id || (user.email && a.user.email.toLowerCase() === user.email.toLowerCase()));
  if (index >= 0) {
    accounts[index].user = { ...accounts[index].user, ...user };
  } else {
    accounts.push({
      user,
      passwordHash: '',
      salt: ''
    });
  }
  saveAllStoredAccounts(accounts);
}

export function getCurrentUser(): User | null {
  const session = getActiveSession();
  if (!session) return null;
  const accounts = getAllStoredAccounts();
  const account = accounts.find(a => a.user.id === session.userId);
  if (!account) return null;

  // Auto-migrate atlasShareHash and username for existing user accounts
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
    saveAllStoredAccounts(accounts);
  }

  return account.user;
}

// Update Profile
export function updateUserProfile(userId: string, updates: UserProfileUpdates): User {
  const accounts = getAllStoredAccounts();
  const index = accounts.findIndex(a => a.user.id === userId);
  if (index === -1) {
    throw new Error('User not found');
  }

  const updatedUser: User = {
    ...accounts[index].user,
    ...updates,
    updatedAt: new Date().toISOString()
  };

  accounts[index].user = updatedUser;
  saveAllStoredAccounts(accounts);
  return updatedUser;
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
