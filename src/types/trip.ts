export type PartyType = 'solo' | 'couple' | 'family' | 'friends';

export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night';

export type ActivityCategory =
  | 'sightseeing'
  | 'food'
  | 'nature'
  | 'culture'
  | 'wellness'
  | 'adventure'
  | 'shopping'
  | 'stay'
  | 'transit';

export type BookingType = 'hotel' | 'flight' | 'train' | 'bus' | 'activity' | 'custom';

export interface BookingDetails {
  id?: string;
  type: BookingType;
  providerName?: string;
  referenceCode?: string;
  timing?: string;
  checkInTime?: string;
  checkOutTime?: string;
  bookingUrl?: string;
  notes?: string;
  cost?: number;
  expenseId?: string;
  attachmentName?: string;
  attachmentData?: string;
  attachmentType?: string;
}

export interface FlattenedTripBooking {
  dayNumber: number;
  dayTitle: string;
  dayDate?: string;
  activityId: string;
  activityName: string;
  booking: BookingDetails;
}

export function normalizeExternalUrl(raw?: string): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (/^https?:\/\//i.test(trimmed) || /^mailto:/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function getAllTripBookings(trip: Trip): FlattenedTripBooking[] {
  const results: FlattenedTripBooking[] = [];
  for (const day of trip.days || []) {
    for (const act of day.activities || []) {
      const bookings = getActivityBookings(act);
      for (const bk of bookings) {
        results.push({
          dayNumber: day.dayNumber,
          dayTitle: day.title,
          dayDate: day.date,
          activityId: act.id,
          activityName: act.name,
          booking: bk
        });
      }
    }
  }
  return results;
}

export interface Activity {
  id: string;
  name: string;
  locationName: string;
  category: ActivityCategory;
  coordinates: [number, number];
  durationMinutes: number;
  timeOfDay: TimeOfDay;
  notes?: string;
  photoUrl?: string;
  googleMapsUrl?: string;
  rating?: number;
  placeType?: string;
  openingHours?: string;
  priceLevel?: string;
  booking?: BookingDetails;
  bookings?: BookingDetails[];
  costEstimate?: string;
}

export function getActivityBookings(activity: Activity): BookingDetails[] {
  if (activity.bookings && activity.bookings.length > 0) {
    return activity.bookings;
  }
  if (activity.booking) {
    return [{ ...activity.booking, id: activity.booking.id || 'b-legacy' }];
  }
  return [];
}

export interface RouteSegment {
  fromActivityId: string;
  toActivityId: string;
  distanceKm: number;
  durationMinutes: number;
  transportMode: 'drive' | 'walk' | 'transit';
}

export interface DayPlan {
  dayNumber: number;
  date?: string;
  title: string;
  theme?: string;
  activities: Activity[];
  notes?: string;
}

export interface MemoryPhoto {
  id: string;
  url: string;
  caption?: string;
  takenAt?: string;
}

export interface DayMemory {
  dayNumber: number;
  photos: MemoryPhoto[];
  highlightStory?: string;
  favoriteMoment?: string;
  moodEmoji?: string;
  topDishOrExperience?: string;
}

export type MemoryTheme = 'sunset' | 'midnight' | 'pastel' | 'emerald' | 'polaroid';

export type ExpenseCategory =
  | 'food'
  | 'tickets'
  | 'transit'
  | 'stay'
  | 'shopping'
  | 'activities'
  | 'misc';

export interface TripExpense {
  id: string;
  title: string;
  amount: number; // In INR (₹)
  category: ExpenseCategory;
  splitCount: number; // Number of people splitting (e.g. 2 for couple, 4 for family)
  dayNumber?: number; // Day number of trip (0 or undefined = general/miscellaneous)
  activityId?: string; // Activity ID (undefined = general day or miscellaneous)
  activityName?: string; // Place/Activity name for direct reference
  paidBy?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface TripPrivacySettings {
  isItineraryPublic: boolean;
  isMemoriesPublic: boolean;
  publishToCommunity?: boolean;
}

export interface Trip {
  id: string;
  userId?: string;
  title: string;
  destination: string;
  country?: string;
  centerCoordinates: [number, number];
  daysCount: number;
  startDate?: string;
  endDate?: string;
  partyType: PartyType;
  vibes: string[];
  budget?: number; // In INR (₹), excluding flights (e.g. 75000)
  specialInstructions?: string;
  coverImage: string;
  status: 'draft' | 'completed';
  days: DayPlan[];
  expenses?: TripExpense[];
  memories?: DayMemory[];
  memoryTheme?: MemoryTheme;
  // Privacy & Public Sharing
  isItineraryPublic?: boolean;
  isMemoriesPublic?: boolean;
  publishToCommunity?: boolean;
  shareCode?: string;
  shareSlug?: string;
  memoriesShareSlug?: string;
  creatorName?: string;
  creatorAvatar?: string;
  creatorBio?: string;
  creatorHomeCountry?: string;
  likesCount?: number;
  clonesCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface AITripTemplate {
  id: string;
  title: string;
  tagline: string;
  summary?: string;
  style: string;
  pace: 'Relaxed' | 'Balanced' | 'Active';
  budget?: number; // In INR (₹)
  budgetTier?: string;
  vibeHighlights: string[];
  keyLocations?: string[];
  days: DayPlan[];
  specialInstructions?: string;
  startDate?: string;
  endDate?: string;
  centerCoordinates?: [number, number];
  calibrationNote?: string;
  calibratedDays?: number;
  calibratedBudget?: number;
}

export interface CurrencyInfo {
  code: string;
  symbol: string;
  name: string;
}

export const SUPPORTED_CURRENCIES: Record<string, CurrencyInfo> = {
  INR: { code: 'INR', symbol: '₹', name: 'Indian Rupee (INR)' },
  USD: { code: 'USD', symbol: '$', name: 'US Dollar (USD)' },
  EUR: { code: 'EUR', symbol: '€', name: 'Euro (EUR)' },
  GBP: { code: 'GBP', symbol: '£', name: 'British Pound (GBP)' },
  JPY: { code: 'JPY', symbol: '¥', name: 'Japanese Yen (JPY)' },
  AUD: { code: 'AUD', symbol: 'A$', name: 'Australian Dollar (AUD)' },
  CAD: { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar (CAD)' },
  SGD: { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar (SGD)' },
  AED: { code: 'AED', symbol: 'AED ', name: 'UAE Dirham (AED)' },
  THB: { code: 'THB', symbol: '฿', name: 'Thai Baht (THB)' }
};

export function normalizeCurrencyCode(code: string = 'INR'): string {
  if (!code) return 'INR';
  const clean = code.trim().slice(0, 3).toUpperCase();
  return SUPPORTED_CURRENCIES[clean] ? clean : (/^[A-Z]{3}$/.test(clean) ? clean : 'INR');
}

export function getCurrencySymbol(code: string = 'INR'): string {
  const cleanCode = normalizeCurrencyCode(code);
  return SUPPORTED_CURRENCIES[cleanCode]?.symbol || (cleanCode === 'USD' ? '$' : cleanCode === 'EUR' ? '€' : '₹');
}

/**
 * Format currency amount with user's selected currency symbol and formatting
 */
export function formatCurrency(amount: number, currencyCode: string = 'INR'): string {
  if (isNaN(amount) || amount <= 0) {
    return `${getCurrencySymbol(currencyCode)}0`;
  }
  const cleanCode = normalizeCurrencyCode(currencyCode);
  const sym = getCurrencySymbol(cleanCode);
  const locale = cleanCode === 'INR' ? 'en-IN' : 'en-US';
  return `${sym}${Math.round(amount).toLocaleString(locale)}`;
}

/**
 * Format currency amount with user's selected currency (defaults to INR)
 */
export function formatBudgetINR(amount: number, currencyCode: string = 'INR'): string {
  return formatCurrency(amount, currencyCode);
}

/**
 * Format currency amount in compact human-readable form (e.g., ₹10K, $1.5K, €20K)
 */
export function formatBudgetCompact(amount: number, currencyCode: string = 'INR'): string {
  if (isNaN(amount) || amount <= 0) return `${getCurrencySymbol(currencyCode)}0`;
  const cleanCode = currencyCode ? currencyCode.slice(0, 3).toUpperCase() : 'INR';
  const sym = getCurrencySymbol(cleanCode);

  if (cleanCode === 'INR' && amount >= 100000) {
    const lakhs = amount / 100000;
    return lakhs % 1 === 0 ? `${sym}${lakhs} Lakhs` : `${sym}${lakhs.toFixed(1)} Lakhs`;
  }
  if (amount >= 1000000) {
    const m = amount / 1000000;
    return `${sym}${m.toFixed(1)}M`;
  }
  if (amount >= 1000) {
    const k = amount / 1000;
    return `${sym}${k.toFixed(k >= 100 ? 0 : 1)}K`;
  }
  return `${sym}${Math.round(amount)}`;
}

export interface CurrencyBudgetConfig {
  min: number;
  max: number;
  step: number;
  defaultBudget: number;
  quickPresets: number[];
}

export function getCurrencyBudgetConfig(currencyCode: string = 'INR'): CurrencyBudgetConfig {
  const cleanCode = currencyCode ? currencyCode.slice(0, 3).toUpperCase() : 'INR';
  switch (cleanCode) {
    case 'USD':
      return { min: 200, max: 15000, step: 100, defaultBudget: 2000, quickPresets: [800, 1500, 3000, 6000] };
    case 'EUR':
      return { min: 200, max: 15000, step: 100, defaultBudget: 2000, quickPresets: [800, 1500, 3000, 6000] };
    case 'GBP':
      return { min: 150, max: 12000, step: 100, defaultBudget: 1600, quickPresets: [600, 1200, 2500, 5000] };
    case 'JPY':
      return { min: 30000, max: 2000000, step: 10000, defaultBudget: 300000, quickPresets: [100000, 250000, 500000, 1000000] };
    case 'AUD':
      return { min: 300, max: 20000, step: 100, defaultBudget: 3000, quickPresets: [1000, 2500, 5000, 10000] };
    case 'CAD':
      return { min: 300, max: 20000, step: 100, defaultBudget: 3000, quickPresets: [1000, 2500, 5000, 10000] };
    case 'SGD':
      return { min: 300, max: 20000, step: 100, defaultBudget: 2800, quickPresets: [1000, 2500, 5000, 10000] };
    case 'AED':
      return { min: 800, max: 50000, step: 200, defaultBudget: 7500, quickPresets: [3000, 6000, 12000, 25000] };
    case 'THB':
      return { min: 5000, max: 400000, step: 2500, defaultBudget: 60000, quickPresets: [20000, 50000, 100000, 200000] };
    case 'INR':
    default:
      return { min: 10000, max: 500000, step: 5000, defaultBudget: 75000, quickPresets: [25000, 50000, 100000, 250000] };
  }
}

/**
 * Chronological order map for time of day: morning -> afternoon -> evening -> night
 */
export const TIME_OF_DAY_ORDER: Record<string, number> = {
  morning: 1,
  afternoon: 2,
  evening: 3,
  night: 4
};

/**
 * Sort a list of activities chronologically by time of day
 */
export function sortActivitiesByTime<T extends { timeOfDay?: TimeOfDay | string }>(activities: T[]): T[] {
  return [...activities].sort((a, b) => {
    const keyA = (a.timeOfDay || 'morning').toLowerCase();
    const keyB = (b.timeOfDay || 'morning').toLowerCase();
    const orderA = TIME_OF_DAY_ORDER[keyA] || 5;
    const orderB = TIME_OF_DAY_ORDER[keyB] || 5;
    return orderA - orderB;
  });
}

/**
 * Calculate per-day budget breakdown
 */
export function formatDailyBudget(totalBudget: number, daysCount: number, currencyCode: string = 'INR'): string {
  if (!totalBudget || totalBudget <= 0 || !daysCount || daysCount <= 0) return '';
  const daily = Math.round(totalBudget / daysCount);
  return `~${formatCurrency(daily, currencyCode)}/day`;
}

/**
 * Helper to categorize budget tier tag
 */
export function getBudgetTierInfo(budget: number): { label: string; icon: string; color: string } {
  if (budget <= 30000) {
    return { label: 'Backpacker Budget', icon: '🎒', color: 'var(--accent-emerald)' };
  } else if (budget <= 80000) {
    return { label: 'Balanced Comfort', icon: '✨', color: 'var(--accent-azure)' };
  } else if (budget <= 180000) {
    return { label: 'Premium Experience', icon: '🌟', color: 'var(--accent-gold)' };
  } else if (budget <= 350000) {
    return { label: 'Luxury Indulgence', icon: '💎', color: 'var(--accent-sunset)' };
  } else {
    return { label: 'Ultra Luxury & VIP', icon: '👑', color: 'var(--accent-violet)' };
  }
}

/**
 * Calculate default split count based on travel party type
 */
export function getDefaultPartySplitCount(partyType?: PartyType): number {
  switch (partyType) {
    case 'solo': return 1;
    case 'couple': return 2;
    case 'friends': return 3;
    case 'family': return 4;
    default: return 2;
  }
}

/**
 * Calculate total spend and per-person spend for a day
 */
export function calculateDayExpenses(
  expenses: TripExpense[] | undefined,
  dayNumber: number,
  fallbackSplitCount: number = 2
): { total: number; perPerson: number; count: number } {
  if (!expenses || expenses.length === 0) {
    return { total: 0, perPerson: 0, count: 0 };
  }
  const dayExps = expenses.filter(e => e.dayNumber === dayNumber);
  const total = dayExps.reduce((sum, e) => sum + (e.amount || 0), 0);
  const perPerson = dayExps.reduce((sum, e) => {
    const splits = e.splitCount > 0 ? e.splitCount : fallbackSplitCount;
    return sum + ((e.amount || 0) / splits);
  }, 0);

  return { total, perPerson: Math.round(perPerson), count: dayExps.length };
}

/**
 * Calculate total spend and per-person spend for an activity / place
 */
export function calculateActivityExpenses(
  expenses: TripExpense[] | undefined,
  activityId: string,
  fallbackSplitCount: number = 2
): { total: number; perPerson: number; count: number } {
  if (!expenses || expenses.length === 0) {
    return { total: 0, perPerson: 0, count: 0 };
  }
  const actExps = expenses.filter(e => e.activityId === activityId);
  const total = actExps.reduce((sum, e) => sum + (e.amount || 0), 0);
  const perPerson = actExps.reduce((sum, e) => {
    const splits = e.splitCount > 0 ? e.splitCount : fallbackSplitCount;
    return sum + ((e.amount || 0) / splits);
  }, 0);

  return { total, perPerson: Math.round(perPerson), count: actExps.length };
}

/**
 * Calculate total overall expenses for the entire trip
 */
export function calculateTripExpenseTotals(
  expenses: TripExpense[] | undefined,
  fallbackSplitCount: number = 2
): {
  total: number;
  perPerson: number;
  count: number;
  byCategory: Record<ExpenseCategory, number>;
  byDay: Record<number, number>;
  miscTotal: number;
} {
  const initialCategory: Record<ExpenseCategory, number> = {
    food: 0,
    tickets: 0,
    transit: 0,
    stay: 0,
    shopping: 0,
    activities: 0,
    misc: 0
  };

  if (!expenses || expenses.length === 0) {
    return {
      total: 0,
      perPerson: 0,
      count: 0,
      byCategory: initialCategory,
      byDay: {},
      miscTotal: 0
    };
  }

  let total = 0;
  let perPerson = 0;
  let miscTotal = 0;
  const byCategory = { ...initialCategory };
  const byDay: Record<number, number> = {};

  for (const exp of expenses) {
    const amt = exp.amount || 0;
    total += amt;
    const splits = exp.splitCount > 0 ? exp.splitCount : fallbackSplitCount;
    perPerson += (amt / splits);

    const cat = exp.category || 'misc';
    byCategory[cat] = (byCategory[cat] || 0) + amt;

    if (exp.dayNumber && exp.dayNumber > 0) {
      byDay[exp.dayNumber] = (byDay[exp.dayNumber] || 0) + amt;
    } else {
      miscTotal += amt;
    }
  }

  return {
    total,
    perPerson: Math.round(perPerson),
    count: expenses.length,
    byCategory,
    byDay,
    miscTotal
  };
}

/**
 * Parse YYYY-MM-DD string into local year, month (0-indexed), and day safely without timezone drift
 */
export function parseYMD(dateStr?: string): { year: number; month: number; day: number } | null {
  if (!dateStr) return null;
  const raw = dateStr.split('T')[0];
  const parts = raw.split('-').map(Number);
  if (parts.length < 3 || isNaN(parts[0]) || isNaN(parts[1]) || isNaN(parts[2])) return null;
  return { year: parts[0], month: parts[1] - 1, day: parts[2] };
}

export function getDayDateString(startDate?: string, dayOffsetZeroIndexed: number = 0): string | undefined {
  const parsed = parseYMD(startDate);
  if (!parsed) return undefined;
  const d = new Date(parsed.year, parsed.month, parsed.day + dayOffsetZeroIndexed);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Format a human-readable date range string, e.g. "Oct 15 – Oct 19, 2026"
 */
export function formatDateRange(startDate?: string, endDate?: string): string {
  if (!startDate) return '';
  const s = parseYMD(startDate);
  if (!s) return '';

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const sMonth = months[s.month];
  const sDay = s.day;
  const sYear = s.year;

  if (!endDate) {
    return `${sMonth} ${sDay}, ${sYear}`;
  }

  const e = parseYMD(endDate);
  if (!e) {
    return `${sMonth} ${sDay}, ${sYear}`;
  }

  const eMonth = months[e.month];
  const eDay = e.day;
  const eYear = e.year;

  if (sYear === eYear) {
    if (s.month === e.month) {
      if (sDay === eDay) {
        return `${sMonth} ${sDay}, ${sYear}`;
      }
      return `${sMonth} ${sDay} – ${eDay}, ${sYear}`;
    }
    return `${sMonth} ${sDay} – ${eMonth} ${eDay}, ${sYear}`;
  }
  return `${sMonth} ${sDay}, ${sYear} – ${eMonth} ${eDay}, ${eYear}`;
}

/**
 * Get season, month name, and year for AI prompts from a date string
 */
export function getSeasonFromDate(dateStr?: string): { season: string; monthName: string; year: number } {
  const p = parseYMD(dateStr);
  const now = new Date();
  const year = p ? p.year : now.getFullYear();
  const monthIdx = p ? p.month : now.getMonth();

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const monthName = monthNames[monthIdx];

  let season = 'Spring';
  if (monthIdx === 11 || monthIdx === 0 || monthIdx === 1) {
    season = 'Winter';
  } else if (monthIdx >= 2 && monthIdx <= 4) {
    season = 'Spring';
  } else if (monthIdx >= 5 && monthIdx <= 7) {
    season = 'Summer';
  } else if (monthIdx >= 8 && monthIdx <= 10) {
    season = 'Autumn / Fall';
  }

  return { season, monthName, year };
}

export function formatDurationHours(durationMinutes?: number): string {
  if (!durationMinutes || durationMinutes <= 0) return '1 hr';
  if (durationMinutes < 60) return `${durationMinutes} mins`;
  const hours = durationMinutes / 60;
  if (Number.isInteger(hours)) {
    return `${hours} ${hours === 1 ? 'hr' : 'hrs'}`;
  }
  return `${Number(hours.toFixed(1))} hrs`;
}
