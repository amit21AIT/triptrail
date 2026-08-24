export interface User {
  id: string;
  email: string;
  name: string;
  username?: string;
  atlasShareHash?: string;
  avatarUrl?: string;
  phone?: string;
  bio?: string;
  homeCity?: string;
  homeCountry?: string; // Country ISO code e.g. 'US', 'IN', 'GB', 'CA', 'AU'
  preferredCurrency?: string;
  favoriteVibes?: string[];
  isProfileCompleted?: boolean;
  isEmailVerified?: boolean;
  emailVerifiedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserSession {
  token: string;
  userId: string;
  expiresAt: number; // Unix timestamp in ms
}

export interface AuthCredentials {
  email: string;
  password: string;
}

export interface SignUpData {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  otp?: string;
  homeCountry?: string; // Optional in interface, defaulted via timezone
  phone?: string;       // Optional
  avatarUrl?: string;
  bio?: string;
}

export interface UserProfileUpdates {
  name?: string;
  avatarUrl?: string;
  phone?: string;
  bio?: string;
  homeCity?: string;
  homeCountry?: string;
  preferredCurrency?: string;
  favoriteVibes?: string[];
  isProfileCompleted?: boolean;
}

export interface UserStats {
  totalTrips: number;
  completedTrips: number;
  totalDaysPlanned: number;
  totalPlacesVisited: number;
  totalPhotosCaptured: number;
}
