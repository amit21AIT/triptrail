export type CountryTravelStatus = 'visited' | 'bucket_list' | 'lived';

export interface TrackedCountry {
  countryCode: string; // ISO code or unique key e.g. 'IT', 'JP', 'FR'
  countryName: string;
  flag: string;
  continent: 'Europe' | 'Asia' | 'North America' | 'South America' | 'Africa' | 'Oceania' | 'Antarctica';
  status: CountryTravelStatus;
  color: string; // HEX color code e.g. '#ff6b4a', '#10b981'
  coordinates: [number, number]; // [lat, lng]
  yearVisited?: number;
  rating?: number; // 1 to 5
  notes?: string;
  favoritePlaces?: string[];
  photos?: string[];
  dreamActivities?: string[];
  targetYear?: number;
  coverImage?: string;
  updatedAt: string;
}

export interface TrackedState {
  countryCode: string; // e.g. 'US', 'IN'
  stateCode: string; // e.g. 'CA', 'NY', 'TX', 'MH'
  stateName: string;
  status: CountryTravelStatus;
  color: string;
  yearVisited?: number;
  rating?: number;
  notes?: string;
  updatedAt: string;
}

export interface TravelTrackerStats {
  visitedCount: number;
  bucketListCount: number;
  worldPercentage: number;
  continentsExplored: number;
  totalContinents: number;
  explorerRank: string;
  rankEmoji: string;
  nextRankThreshold: number;
}

export interface WorldCountryMeta {
  countryCode: string;
  countryName: string;
  flag: string;
  continent: 'Europe' | 'Asia' | 'North America' | 'South America' | 'Africa' | 'Oceania' | 'Antarctica';
  coordinates: [number, number];
  coverImage: string;
  capital?: string;
  highlights: string[];
}
