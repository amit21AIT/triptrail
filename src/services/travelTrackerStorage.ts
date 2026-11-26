import type { TrackedCountry, TrackedState, TravelTrackerStats, WorldCountryMeta } from '../types/travelTracker';
import { ALL_WORLD_COUNTRIES, getCountryByCode, getCountryByName } from './countriesList';
import { COUNTRY_STATES_META } from './countryStatesMeta';
import { getCurrentUser, isDemoUser } from './auth';
import { api } from './apiClient';
export { ALL_WORLD_COUNTRIES, getCountryByCode, getCountryByName };

export const SOLID_VISITED_PALETTES = [
  { hex: '#ff6b4a', name: 'Sunset Coral', label: 'Coral' },
  { hex: '#10b981', name: 'Emerald Palm', label: 'Emerald' },
  { hex: '#3b82f6', name: 'Azure Ocean', label: 'Azure' },
  { hex: '#8b5cf6', name: 'Electric Violet', label: 'Violet' },
  { hex: '#ec4899', name: 'Flamingo Pink', label: 'Pink' },
  { hex: '#f59e0b', name: 'Warm Amber', label: 'Amber' },
  { hex: '#14b8a6', name: 'Tropical Teal', label: 'Teal' },
  { hex: '#ef4444', name: 'Crimson Velvet', label: 'Crimson' },
  { hex: '#6366f1', name: 'Indigo Night', label: 'Indigo' },
  { hex: '#84cc16', name: 'Lime Oasis', label: 'Lime' },
  { hex: '#06b6d4', name: 'Glacier Cyan', label: 'Cyan' },
  { hex: '#e11d48', name: 'Rose Gold', label: 'Rose' }
];

export const LIGHT_BUCKET_PALETTES = [
  { hex: '#93c5fd', name: 'Light Sky', label: 'Sky' },
  { hex: '#86efac', name: 'Light Mint', label: 'Mint' },
  { hex: '#fdba74', name: 'Light Peach', label: 'Peach' },
  { hex: '#d8b4fe', name: 'Light Lavender', label: 'Lavender' },
  { hex: '#fda4af', name: 'Light Rose', label: 'Rose' },
  { hex: '#67e8f9', name: 'Light Cyan', label: 'Cyan' },
  { hex: '#fde047', name: 'Soft Lemon', label: 'Lemon' },
  { hex: '#5eead4', name: 'Soft Aqua', label: 'Aqua' },
  { hex: '#f472b6', name: 'Pastel Pink', label: 'Pink' },
  { hex: '#c4b5fd', name: 'Pastel Indigo', label: 'Indigo' },
  { hex: '#bef264', name: 'Light Lime', label: 'Lime' },
  { hex: '#a5f3fc', name: 'Ice Cyan', label: 'Ice' }
];

export const CURATED_COLOR_PALETTES = SOLID_VISITED_PALETTES;

export const HOME_COUNTRIES_OPTIONS = ALL_WORLD_COUNTRIES;

export function getHomeCountryConfig(countryCode: string) {
  const country = getCountryByCode(countryCode) || { code: 'US', name: 'United States', flag: '🇺🇸', continent: 'North America' };

  if (country.code === 'US') {
    return {
      code: 'US',
      name: 'United States',
      flag: '🇺🇸',
      file: '/geo/us-states.json',
      totalStates: 50,
      center: [37.8, -96] as [number, number],
      zoom: 4,
      isStateLevel: true,
      divisionType: 'State'
    };
  }

  if (country.code === 'IN') {
    return {
      code: 'IN',
      name: 'India',
      flag: '🇮🇳',
      file: '/geo/india-states.json',
      totalStates: 36,
      center: [23.5, 80] as [number, number],
      zoom: 4,
      isStateLevel: true,
      divisionType: 'State / UT'
    };
  }

  const meta = COUNTRY_STATES_META[country.code];
  const worldMeta = WORLD_COUNTRIES_REGISTRY.find(c => c.countryCode === country.code);

  if (meta) {
    return {
      code: country.code,
      name: country.name,
      flag: country.flag,
      file: `/geo/states/${country.code}.json`,
      totalStates: meta.totalStates,
      center: (worldMeta?.coordinates || meta.center) as [number, number],
      zoom: meta.zoom,
      isStateLevel: true,
      divisionType: meta.divisionType || 'State / Province'
    };
  }

  return {
    code: country.code,
    name: country.name,
    flag: country.flag,
    file: '/geo/world-countries-clean.json',
    totalStates: 1,
    center: (worldMeta?.coordinates || [20, 0]) as [number, number],
    zoom: 4,
    isStateLevel: false,
    divisionType: 'Region'
  };
}

export const WORLD_COUNTRIES_REGISTRY: WorldCountryMeta[] = [
  // Europe
  { countryCode: 'IT', countryName: 'Italy', flag: '🇮🇹', continent: 'Europe', coordinates: [41.8719, 12.5674], coverImage: 'https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=800&q=80', capital: 'Rome', highlights: ['Colosseum', 'Amalfi Coast', 'Venice canals', 'Florence Duomo'] },
  { countryCode: 'FR', countryName: 'France', flag: '🇫🇷', continent: 'Europe', coordinates: [46.2276, 2.2137], coverImage: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=800&q=80', capital: 'Paris', highlights: ['Eiffel Tower', 'Louvre', 'French Riviera', 'Mont Saint-Michel'] },
  { countryCode: 'ES', countryName: 'Spain', flag: '🇪🇸', continent: 'Europe', coordinates: [40.4637, -3.7492], coverImage: 'https://images.unsplash.com/photo-1583422409516-2895a77efded?auto=format&fit=crop&w=800&q=80', capital: 'Madrid', highlights: ['Sagrada Família', 'Park Güell', 'Alhambra', 'Seville Plaza'] },
  { countryCode: 'CH', countryName: 'Switzerland', flag: '🇨🇭', continent: 'Europe', coordinates: [46.8182, 8.2275], coverImage: 'https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&w=800&q=80', capital: 'Bern', highlights: ['Matterhorn', 'Jungfraujoch', 'Lake Oeschinensee', 'Lauterbrunnen'] },
  { countryCode: 'GR', countryName: 'Greece', flag: '🇬🇷', continent: 'Europe', coordinates: [39.0742, 21.8243], coverImage: 'https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?auto=format&fit=crop&w=800&q=80', capital: 'Athens', highlights: ['Santorini caldera', 'Acropolis', 'Mykonos', 'Meteora'] },
  { countryCode: 'GB', countryName: 'United Kingdom', flag: '🇬🇧', continent: 'Europe', coordinates: [55.3781, -3.4360], coverImage: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=800&q=80', capital: 'London', highlights: ['Big Ben', 'Tower Bridge', 'Edinburgh Castle', 'Stonehenge'] },
  { countryCode: 'DE', countryName: 'Germany', flag: '🇩🇪', continent: 'Europe', coordinates: [51.1657, 10.4515], coverImage: 'https://images.unsplash.com/photo-1467269204594-9661b134dd2b?auto=format&fit=crop&w=800&q=80', capital: 'Berlin', highlights: ['Neuschwanstein Castle', 'Brandenburg Gate', 'Black Forest', 'Bavaria'] },
  { countryCode: 'PT', countryName: 'Portugal', flag: '🇵🇹', continent: 'Europe', coordinates: [39.3999, -8.2245], coverImage: 'https://images.unsplash.com/photo-1509840841025-9088ba78a826?auto=format&fit=crop&w=800&q=80', capital: 'Lisbon', highlights: ['Sintra Pena Palace', 'Algarve sea caves', 'Porto Douro Valley', 'Belém Tower'] },
  { countryCode: 'NL', countryName: 'Netherlands', flag: '🇳🇱', continent: 'Europe', coordinates: [52.1326, 5.2913], coverImage: 'https://images.unsplash.com/photo-1512470876302-972faa2aa9a4?auto=format&fit=crop&w=800&q=80', capital: 'Amsterdam', highlights: ['Amsterdam Canals', 'Rijksmuseum', 'Zaanse Schans windmills', 'Keukenhof'] },
  { countryCode: 'IS', countryName: 'Iceland', flag: '🇮🇸', continent: 'Europe', coordinates: [64.9631, -19.0208], coverImage: 'https://images.unsplash.com/photo-1504893524553-b855bce32c67?auto=format&fit=crop&w=800&q=80', capital: 'Reykjavik', highlights: ['Blue Lagoon', 'Reynisfjara Black Sand Beach', 'Gullfoss', 'Northern Lights'] },
  { countryCode: 'NO', countryName: 'Norway', flag: '🇳🇴', continent: 'Europe', coordinates: [60.4720, 8.4689], coverImage: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80', capital: 'Oslo', highlights: ['Geirangerfjord', 'Lofoten Islands', 'Trolltunga', 'Bergen Bryggen'] },
  { countryCode: 'AT', countryName: 'Austria', flag: '🇦🇹', continent: 'Europe', coordinates: [47.5162, 14.5501], coverImage: 'https://images.unsplash.com/photo-1516550893923-42d28e5677af?auto=format&fit=crop&w=800&q=80', capital: 'Vienna', highlights: ['Schönbrunn Palace', 'Hallstatt', 'Salzburg Old Town', 'Innsbruck'] },
  { countryCode: 'TR', countryName: 'Turkey', flag: '🇹🇷', continent: 'Europe', coordinates: [38.9637, 35.2433], coverImage: 'https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?auto=format&fit=crop&w=800&q=80', capital: 'Ankara', highlights: ['Cappadocia Hot Air Balloons', 'Hagia Sophia', 'Pamukkale Travertines', 'Bosphorus'] },
  { countryCode: 'RU', countryName: 'Russia', flag: '🇷🇺', continent: 'Europe', coordinates: [61.5240, 105.3188], coverImage: 'https://images.unsplash.com/photo-1513622470522-26c3c8a854bc?auto=format&fit=crop&w=800&q=80', capital: 'Moscow', highlights: ['Red Square', 'Saint Basil’s Cathedral', 'Hermitage Museum', 'Lake Baikal'] },

  // Asia
  { countryCode: 'JP', countryName: 'Japan', flag: '🇯🇵', continent: 'Asia', coordinates: [36.2048, 138.2529], coverImage: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=800&q=80', capital: 'Tokyo', highlights: ['Mount Fuji', 'Fushimi Inari Torii', 'Shibuya Crossing', 'Kinkaku-ji'] },
  { countryCode: 'ID', countryName: 'Indonesia', flag: '🇮🇩', continent: 'Asia', coordinates: [-0.7893, 113.9213], coverImage: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=800&q=80', capital: 'Jakarta', highlights: ['Tegallalang Rice Terraces', 'Uluwatu Temple', 'Komodo Islands', 'Mount Bromo'] },
  { countryCode: 'TH', countryName: 'Thailand', flag: '🇹🇭', continent: 'Asia', coordinates: [15.8700, 100.9925], coverImage: 'https://images.unsplash.com/photo-1508009603885-50cf7c579365?auto=format&fit=crop&w=800&q=80', capital: 'Bangkok', highlights: ['Grand Palace', 'Phi Phi Islands', 'Wat Arun', 'Chiang Mai Night Bazaar'] },
  { countryCode: 'SG', countryName: 'Singapore', flag: '🇸🇬', continent: 'Asia', coordinates: [1.3521, 103.8198], coverImage: 'https://images.unsplash.com/photo-1525625293386-3f8f99389edd?auto=format&fit=crop&w=800&q=80', capital: 'Singapore', highlights: ['Gardens by the Bay', 'Marina Bay Sands', 'Chinatown Hawkers', 'Sentosa'] },
  { countryCode: 'IN', countryName: 'India', flag: '🇮🇳', continent: 'Asia', coordinates: [20.5937, 78.9629], coverImage: 'https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=800&q=80', capital: 'New Delhi', highlights: ['Taj Mahal', 'Amber Fort Jaipur', 'Kerala Backwaters', 'Varanasi Ghats'] },
  { countryCode: 'AE', countryName: 'United Arab Emirates', flag: '🇦🇪', continent: 'Asia', coordinates: [23.4241, 53.8478], coverImage: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=800&q=80', capital: 'Abu Dhabi', highlights: ['Burj Khalifa', 'Sheikh Zayed Grand Mosque', 'Red Dune Safari', 'Dubai Mall'] },
  { countryCode: 'VN', countryName: 'Vietnam', flag: '🇻🇳', continent: 'Asia', coordinates: [14.0583, 108.2772], coverImage: 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=800&q=80', capital: 'Hanoi', highlights: ['Ha Long Bay Karsts', 'Hoi An Lantern Town', 'Cu Chi Tunnels', 'Sapa Rice Terraces'] },
  { countryCode: 'KR', countryName: 'South Korea', flag: '🇰🇷', continent: 'Asia', coordinates: [35.9078, 127.7669], coverImage: 'https://images.unsplash.com/photo-1517154421773-0529f29ea451?auto=format&fit=crop&w=800&q=80', capital: 'Seoul', highlights: ['Gyeongbokgung Palace', 'Bukchon Hanok Village', 'Jeju Island', 'Busan Beach'] },

  // Americas
  { countryCode: 'US', countryName: 'United States', flag: '🇺🇸', continent: 'North America', coordinates: [37.0902, -95.7129], coverImage: 'https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?auto=format&fit=crop&w=800&q=80', capital: 'Washington D.C.', highlights: ['Central Park NYC', 'Grand Canyon', 'Golden Gate Bridge', 'Hawaii Diamond Head'] },
  { countryCode: 'CA', countryName: 'Canada', flag: '🇨🇦', continent: 'North America', coordinates: [56.1304, -106.3468], coverImage: 'https://images.unsplash.com/photo-1503614472-8c93d56e92ce?auto=format&fit=crop&w=800&q=80', capital: 'Ottawa', highlights: ['Banff Lake Louise', 'Niagara Falls', 'CN Tower Toronto', 'Old Quebec'] },
  { countryCode: 'MX', countryName: 'Mexico', flag: '🇲🇽', continent: 'North America', coordinates: [23.6345, -102.5528], coverImage: 'https://images.unsplash.com/photo-1518105779142-d975f22f1b0a?auto=format&fit=crop&w=800&q=80', capital: 'Mexico City', highlights: ['Chichen Itza', 'Tulum Cenotes', 'Zócalo CDMX', 'Oaxaca gastronomy'] },
  { countryCode: 'BR', countryName: 'Brazil', flag: '🇧🇷', continent: 'South America', coordinates: [-14.2350, -51.9253], coverImage: 'https://images.unsplash.com/photo-1483729558449-99ef09a8c325?auto=format&fit=crop&w=800&q=80', capital: 'Brasília', highlights: ['Christ the Redeemer', 'Sugarloaf Mountain', 'Iguazu Falls', 'Copacabana'] },
  { countryCode: 'PE', countryName: 'Peru', flag: '🇵🇪', continent: 'South America', coordinates: [-9.1900, -75.0152], coverImage: 'https://images.unsplash.com/photo-1526392060635-9d6019884377?auto=format&fit=crop&w=800&q=80', capital: 'Lima', highlights: ['Machu Picchu', 'Cusco Plaza de Armas', 'Sacred Valley', 'Rainbow Mountain'] },
  { countryCode: 'GL', countryName: 'Greenland', flag: '🇬🇱', continent: 'North America', coordinates: [71.7069, -42.6043], coverImage: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80', capital: 'Nuuk', highlights: ['Ilulissat Icefjord', 'Disko Bay', 'Aurora Borealis'] },

  // Africa & Oceania
  { countryCode: 'EG', countryName: 'Egypt', flag: '🇪🇬', continent: 'Africa', coordinates: [26.8206, 30.8025], coverImage: 'https://images.unsplash.com/photo-1503177119275-0aa32b3a9368?auto=format&fit=crop&w=800&q=80', capital: 'Cairo', highlights: ['Great Pyramids of Giza', 'Sphinx', 'Luxor Valley of the Kings', 'Nile Felucca'] },
  { countryCode: 'TD', countryName: 'Chad', flag: '🇹🇩', continent: 'Africa', coordinates: [15.4542, 18.7322], coverImage: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80', capital: 'N’Djamena', highlights: ['Tibesti Mountains', 'Zakouma National Park', 'Lakes of Ounianga'] },
  { countryCode: 'ET', countryName: 'Ethiopia', flag: '🇪🇹', continent: 'Africa', coordinates: [9.1450, 40.4897], coverImage: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80', capital: 'Addis Ababa', highlights: ['Lalibela Rock Churches', 'Simien Mountains', 'Danakil Depression'] },
  { countryCode: 'ZW', countryName: 'Zimbabwe', flag: '🇿🇼', continent: 'Africa', coordinates: [-19.0154, 29.1549], coverImage: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80', capital: 'Harare', highlights: ['Victoria Falls', 'Hwange National Park', 'Mana Pools'] },
  { countryCode: 'AU', countryName: 'Australia', flag: '🇦🇺', continent: 'Oceania', coordinates: [-25.2744, 133.7751], coverImage: 'https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?auto=format&fit=crop&w=800&q=80', capital: 'Canberra', highlights: ['Sydney Opera House', 'Great Barrier Reef', 'Bondi Beach', 'Uluru'] }
];

// Initial default visited and bucket list countries
export const DEFAULT_INITIAL_TRACKED_COUNTRIES: TrackedCountry[] = [
  // Visited (colored matching user's screenshot)
  {
    countryCode: 'US',
    countryName: 'United States',
    flag: '🇺🇸',
    continent: 'North America',
    status: 'visited',
    color: '#ff6b6b', // Coral Red (as in screenshot)
    coordinates: [37.0902, -95.7129],
    yearVisited: 2026,
    rating: 5,
    notes: 'New York Central Park, Grand Canyon sunrise & California highway 1.',
    updatedAt: new Date().toISOString()
  },
  {
    countryCode: 'RU',
    countryName: 'Russia',
    flag: '🇷🇺',
    continent: 'Europe',
    status: 'visited',
    color: '#34d399', // Emerald/Mint (as in screenshot)
    coordinates: [61.5240, 105.3188],
    yearVisited: 2025,
    rating: 5,
    notes: 'Hermitage Museum and Red Square architecture.',
    updatedAt: new Date().toISOString()
  },
  {
    countryCode: 'BR',
    countryName: 'Brazil',
    flag: '🇧🇷',
    continent: 'South America',
    status: 'visited',
    color: '#a78bfa', // Purple (as in screenshot)
    coordinates: [-14.2350, -51.9253],
    yearVisited: 2026,
    rating: 5,
    notes: 'Christ the Redeemer and Copacabana sunset.',
    updatedAt: new Date().toISOString()
  },
  {
    countryCode: 'IN',
    countryName: 'India',
    flag: '🇮🇳',
    continent: 'Asia',
    status: 'visited',
    color: '#38bdf8', // Sky Blue (as in screenshot)
    coordinates: [20.5937, 78.9629],
    yearVisited: 2026,
    rating: 5,
    notes: 'Taj Mahal in Agra and Jaipur royal palaces.',
    updatedAt: new Date().toISOString()
  },
  {
    countryCode: 'FR',
    countryName: 'France',
    flag: '🇫🇷',
    continent: 'Europe',
    status: 'visited',
    color: '#f472b6', // Pink (as in screenshot)
    coordinates: [46.2276, 2.2137],
    yearVisited: 2026,
    rating: 5,
    notes: 'Eiffel Tower sparkling night and French Riviera.',
    updatedAt: new Date().toISOString()
  },
  {
    countryCode: 'GL',
    countryName: 'Greenland',
    flag: '🇬🇱',
    continent: 'North America',
    status: 'visited',
    color: '#3b82f6', // Azure Blue (as in screenshot)
    coordinates: [71.7069, -42.6043],
    yearVisited: 2025,
    rating: 5,
    notes: 'Ilulissat Icefjord glaciers and midnight sun.',
    updatedAt: new Date().toISOString()
  },
  {
    countryCode: 'TD',
    countryName: 'Chad',
    flag: '🇹🇩',
    continent: 'Africa',
    status: 'visited',
    color: '#fb923c', // Orange (as in screenshot)
    coordinates: [15.4542, 18.7322],
    yearVisited: 2024,
    rating: 4,
    notes: 'Sahara sandscapes and Ounianga desert lakes.',
    updatedAt: new Date().toISOString()
  },
  {
    countryCode: 'ZW',
    countryName: 'Zimbabwe',
    flag: '🇿🇼',
    continent: 'Africa',
    status: 'visited',
    color: '#4ade80', // Green (as in screenshot)
    coordinates: [-19.0154, 29.1549],
    yearVisited: 2025,
    rating: 5,
    notes: 'Victoria Falls thunderous beauty.',
    updatedAt: new Date().toISOString()
  },
  {
    countryCode: 'JP',
    countryName: 'Japan',
    flag: '🇯🇵',
    continent: 'Asia',
    status: 'visited',
    color: '#818cf8', // Indigo (as in screenshot)
    coordinates: [36.2048, 138.2529],
    yearVisited: 2026,
    rating: 5,
    notes: 'Kyoto Fushimi Inari Torii gates and Tokyo nightlife.',
    updatedAt: new Date().toISOString()
  },

  // Bucket List Items
  {
    countryCode: 'GR',
    countryName: 'Greece',
    flag: '🇬🇷',
    continent: 'Europe',
    status: 'bucket_list',
    color: '#06b6d4',
    coordinates: [39.0742, 21.8243],
    targetYear: 2027,
    notes: 'Santorini cliffside sunset & Acropolis.',
    updatedAt: new Date().toISOString()
  },
  {
    countryCode: 'IS',
    countryName: 'Iceland',
    flag: '🇮🇸',
    continent: 'Europe',
    status: 'bucket_list',
    color: '#8b5cf6',
    coordinates: [64.9631, -19.0208],
    targetYear: 2027,
    notes: 'Blue Lagoon hot springs & Northern Lights.',
    updatedAt: new Date().toISOString()
  },
  {
    countryCode: 'AU',
    countryName: 'Australia',
    flag: '🇦🇺',
    continent: 'Oceania',
    status: 'bucket_list',
    color: '#14b8a6',
    coordinates: [-25.2744, 133.7751],
    targetYear: 2028,
    notes: 'Sydney Harbour and Great Barrier Reef dive.',
    updatedAt: new Date().toISOString()
  }
];

// Initial US / India State Tracker defaults
export const DEFAULT_INITIAL_TRACKED_STATES: Record<string, TrackedState[]> = {
  US: [
    { countryCode: 'US', stateCode: 'CA', stateName: 'California', status: 'visited', color: '#ff6b4a', yearVisited: 2025, rating: 5, notes: 'Golden Gate, Big Sur & Yosemite', updatedAt: new Date().toISOString() },
    { countryCode: 'US', stateCode: 'NY', stateName: 'New York', status: 'visited', color: '#3b82f6', yearVisited: 2026, rating: 5, notes: 'Manhattan skyline & Broadway', updatedAt: new Date().toISOString() },
    { countryCode: 'US', stateCode: 'WA', stateName: 'Washington', status: 'visited', color: '#10b981', yearVisited: 2025, rating: 5, notes: 'Mount Rainier & Seattle Space Needle', updatedAt: new Date().toISOString() },
    { countryCode: 'US', stateCode: 'HI', stateName: 'Hawaii', status: 'bucket_list', color: '#06b6d4', notes: 'Waikiki beach & Maui road to Hana', updatedAt: new Date().toISOString() },
    { countryCode: 'US', stateCode: 'FL', stateName: 'Florida', status: 'visited', color: '#f59e0b', yearVisited: 2024, rating: 4, notes: 'Miami Beach & Everglades', updatedAt: new Date().toISOString() }
  ],
  IN: [
    { countryCode: 'IN', stateCode: 'MH', stateName: 'Maharashtra', status: 'visited', color: '#ff6b4a', yearVisited: 2026, rating: 5, notes: 'Mumbai Marine Drive & Ajanta Caves', updatedAt: new Date().toISOString() },
    { countryCode: 'IN', stateCode: 'GA', stateName: 'Goa', status: 'visited', color: '#10b981', yearVisited: 2025, rating: 5, notes: 'Palolem beach & coastal seafood', updatedAt: new Date().toISOString() },
    { countryCode: 'IN', stateCode: 'RJ', stateName: 'Rajasthan', status: 'visited', color: '#f59e0b', yearVisited: 2026, rating: 5, notes: 'Jaipur Hawa Mahal & Udaipur Lake Palace', updatedAt: new Date().toISOString() },
    { countryCode: 'IN', stateCode: 'KL', stateName: 'Kerala', status: 'bucket_list', color: '#06b6d4', notes: 'Alleppey houseboats & Munnar tea gardens', updatedAt: new Date().toISOString() }
  ]
};

const STORAGE_KEY_PREFIX = 'roamcanvas_roammap_';

function getStorageKey(type: 'countries' | 'states' | 'homeCountry', userId?: string): string {
  return `${STORAGE_KEY_PREFIX}${type}_${userId || 'guest'}`;
}

function isDemoTrackerUser(userId?: string): boolean {
  if (!userId) return false;
  if (userId === 'usr_demo_elena_rostova') return true;
  const activeUser = getCurrentUser();
  return Boolean(activeUser && activeUser.id === userId && isDemoUser(activeUser));
}

export function resolveCountryMeta(codeOrName: string, maybeIsoCode?: string): {
  countryCode: string;
  countryName: string;
  flag: string;
  continent: TrackedCountry['continent'];
  coordinates: [number, number];
} {
  const cleanQuery = (codeOrName || '').trim();
  const cleanIso = (maybeIsoCode || '').trim().toUpperCase();

  const regByIso = cleanIso && cleanIso.length === 2
    ? WORLD_COUNTRIES_REGISTRY.find(r => r.countryCode.toUpperCase() === cleanIso)
    : undefined;
  const regByQuery = !regByIso
    ? WORLD_COUNTRIES_REGISTRY.find(
        r => r.countryCode.toLowerCase() === cleanQuery.toLowerCase() ||
             r.countryName.toLowerCase() === cleanQuery.toLowerCase()
      )
    : undefined;
  const reg = regByIso || regByQuery;

  const listByIso = cleanIso && cleanIso.length === 2 ? getCountryByCode(cleanIso) : undefined;
  const listByCode = cleanQuery.length === 2 ? getCountryByCode(cleanQuery) : undefined;
  const listByName = getCountryByName(cleanQuery);
  const countryItem = listByIso || listByCode || listByName;

  const validContinents = ['Europe', 'Asia', 'North America', 'South America', 'Africa', 'Oceania', 'Antarctica'] as const;
  const rawContinent = reg?.continent || countryItem?.continent || 'Europe';
  const continent = (validContinents.includes(rawContinent as any) ? rawContinent : 'Europe') as TrackedCountry['continent'];

  return {
    countryCode: reg?.countryCode || countryItem?.code || (cleanIso.length === 2 ? cleanIso : cleanQuery.replace(/[^a-zA-Z]/g, '').slice(0, 2).toUpperCase() || 'XX'),
    countryName: reg?.countryName || countryItem?.name || cleanQuery || 'Country',
    flag: reg?.flag || countryItem?.flag || '🌍',
    continent,
    coordinates: reg?.coordinates || [20, 0]
  };
}

export function getTrackedCountries(userId?: string): TrackedCountry[] {
  try {
    const raw = localStorage.getItem(getStorageKey('countries', userId));
    if (!raw) {
      if (isDemoTrackerUser(userId)) {
        saveAllTrackedCountries(DEFAULT_INITIAL_TRACKED_COUNTRIES, userId);
        return DEFAULT_INITIAL_TRACKED_COUNTRIES;
      }
      return [];
    }
    return JSON.parse(raw);
  } catch (err) {
    console.error('Failed to load tracked countries:', err);
    return [];
  }
}

export async function syncTrackedCountriesToBackend(userId?: string): Promise<void> {
  if (!userId || userId === 'guest') return;
  try {
    const countries = getTrackedCountries(userId);
    const user = getCurrentUser();

    await api.syncTrackedCountries(
      countries.map(c => ({
        countryCode: c.countryCode,
        countryName: c.countryName,
        status: c.status === 'bucket_list' ? 'bucketlist' : c.status,
        visitedYear: c.yearVisited || c.targetYear || null,
        notes: c.notes || null,
        flagEmoji: c.flag || null,
        color: c.color || null,
        continent: c.continent || null
      })),
      userId,
      {
        userName: user?.name,
        email: user?.email,
        username: user?.username,
        atlasShareHash: user?.atlasShareHash || `at_${userId.replace(/[^a-z0-9]/gi, '').slice(-8)}`,
        homeCountry: user?.homeCountry,
        avatarUrl: user?.avatarUrl,
        bio: user?.bio
      }
    );
  } catch (err) {
    console.warn('[Tracker] Backend country sync failed:', err);
  }
}

export function saveAllTrackedCountries(countries: TrackedCountry[], userId?: string): void {
  try {
    localStorage.setItem(getStorageKey('countries', userId), JSON.stringify(countries));
    if (userId && userId !== 'guest') {
      void syncTrackedCountriesToBackend(userId);
    }
  } catch (err) {
    console.error('Failed to save tracked countries:', err);
  }
}

export function saveTrackedCountry(country: TrackedCountry, userId?: string): TrackedCountry[] {
  const current = getTrackedCountries(userId);
  const existingIdx = current.findIndex(c => c.countryCode === country.countryCode || c.countryName.toLowerCase() === country.countryName.toLowerCase());

  let updated: TrackedCountry[];
  if (existingIdx >= 0) {
    updated = [...current];
    updated[existingIdx] = { ...country, updatedAt: new Date().toISOString() };
  } else {
    updated = [country, ...current];
  }

  saveAllTrackedCountries(updated, userId);
  return updated;
}

export function deleteTrackedCountry(countryCode: string, userId?: string): TrackedCountry[] {
  const current = getTrackedCountries(userId);
  const updated = current.filter(c => c.countryCode !== countryCode && c.countryName.toLowerCase() !== countryCode.toLowerCase());
  saveAllTrackedCountries(updated, userId);
  return updated;
}

// Tracked States for Home Country
export function getTrackedStates(countryCode: string, userId?: string): TrackedState[] {
  try {
    const raw = localStorage.getItem(`${getStorageKey('states', userId)}_${countryCode}`);
    if (!raw) {
      if (isDemoTrackerUser(userId)) {
        const defaults = DEFAULT_INITIAL_TRACKED_STATES[countryCode] || [];
        saveAllTrackedStates(countryCode, defaults, userId);
        return defaults;
      }
      return [];
    }
    return JSON.parse(raw);
  } catch (err) {
    console.error('Failed to load tracked states:', err);
    return [];
  }
}

export function saveAllTrackedStates(countryCode: string, states: TrackedState[], userId?: string): void {
  try {
    localStorage.setItem(`${getStorageKey('states', userId)}_${countryCode}`, JSON.stringify(states));
  } catch (err) {
    console.error('Failed to save tracked states:', err);
  }
}

export function saveTrackedState(state: TrackedState, userId?: string): TrackedState[] {
  const current = getTrackedStates(state.countryCode, userId);
  const existingIdx = current.findIndex(s => s.stateName.toLowerCase() === state.stateName.toLowerCase() || (s.stateCode && s.stateCode === state.stateCode));

  let updated: TrackedState[];
  if (existingIdx >= 0) {
    updated = [...current];
    updated[existingIdx] = { ...state, updatedAt: new Date().toISOString() };
  } else {
    updated = [state, ...current];
  }

  saveAllTrackedStates(state.countryCode, updated, userId);
  return updated;
}

export function deleteTrackedState(countryCode: string, stateNameOrCode: string, userId?: string): TrackedState[] {
  const current = getTrackedStates(countryCode, userId);
  const updated = current.filter(s => s.stateName.toLowerCase() !== stateNameOrCode.toLowerCase() && s.stateCode !== stateNameOrCode);
  saveAllTrackedStates(countryCode, updated, userId);
  return updated;
}

// User Home Country preference
export function getUserHomeCountry(userId?: string): string {
  try {
    if (userId) {
      const usersRaw = localStorage.getItem('roamcanvas_users_db');
      if (usersRaw) {
        const accounts = JSON.parse(usersRaw);
        const acc = accounts.find((a: any) => a.user?.id === userId);
        if (acc?.user?.homeCountry) return acc.user.homeCountry;
      }
    }
    return localStorage.getItem(getStorageKey('homeCountry', userId)) || 'US';
  } catch {
    return 'US';
  }
}

export function setUserHomeCountry(code: string, userId?: string): void {
  try {
    localStorage.setItem(getStorageKey('homeCountry', userId), code);
  } catch (err) {
    console.error('Failed to save home country:', err);
  }
}

export function calculateTrackerStats(tracked: TrackedCountry[]): TravelTrackerStats {
  const visited = tracked.filter(c => c.status === 'visited');
  const bucketList = tracked.filter(c => c.status === 'bucket_list');

  const visitedContinents = new Set(visited.map(c => c.continent));
  const totalWorldCountries = 195;
  const worldPercentage = Math.round((visited.length / totalWorldCountries) * 1000) / 10;

  let explorerRank = 'Wanderer';
  let rankEmoji = '🎒';
  let nextRankThreshold = 5;

  if (visited.length >= 25) {
    explorerRank = 'Legendary Globetrotter';
    rankEmoji = '👑';
    nextRankThreshold = 50;
  } else if (visited.length >= 15) {
    explorerRank = 'Master Navigator';
    rankEmoji = '🧭';
    nextRankThreshold = 25;
  } else if (visited.length >= 8) {
    explorerRank = 'World Voyager';
    rankEmoji = '✈️';
    nextRankThreshold = 15;
  } else if (visited.length >= 4) {
    explorerRank = 'Passport Collector';
    rankEmoji = '🌍';
    nextRankThreshold = 8;
  }

  return {
    visitedCount: visited.length,
    bucketListCount: bucketList.length,
    worldPercentage,
    continentsExplored: visitedContinents.size,
    totalContinents: 7,
    explorerRank,
    rankEmoji,
    nextRankThreshold
  };
}

export function findCountryInRegistry(query: string): WorldCountryMeta | undefined {
  const cleanQ = query.toLowerCase().trim();
  return WORLD_COUNTRIES_REGISTRY.find(c =>
    c.countryName.toLowerCase() === cleanQ ||
    c.countryCode.toLowerCase() === cleanQ ||
    c.countryName.toLowerCase().includes(cleanQ)
  );
}
