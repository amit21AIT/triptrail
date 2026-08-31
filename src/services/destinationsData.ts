export interface CuratedPOI {
  name: string;
  locationName: string;
  category: 'sightseeing' | 'food' | 'nature' | 'culture' | 'wellness' | 'adventure' | 'shopping' | 'stay';
  lat: number;
  lng: number;
  durationMinutes: number;
  timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night';
  photoUrl: string;
  description: string;
  vibeTag: string;
}

export interface CuratedDestination {
  name: string;
  country: string;
  center: [number, number];
  coverImage: string;
  tagline: string;
  recommendedVibes: string[];
  pois: CuratedPOI[];
}

export const CURATED_DESTINATIONS: Record<string, CuratedDestination> = {
  // ==========================================
  // JAPAN
  // ==========================================
  'tokyo': {
    name: 'Tokyo',
    country: 'Japan',
    center: [35.6762, 139.6503],
    coverImage: 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&w=1600&q=80',
    tagline: 'Futuristic neon skyscrapers, ancient shrines & Michelin-starred dining',
    recommendedVibes: ['History & Culture', 'Food & Culinary', 'Social & Nightlife', 'Hidden Gems'],
    pois: [
      {
        name: 'Senso-ji Temple & Nakamise Dori',
        locationName: 'Asakusa, Tokyo',
        category: 'culture',
        lat: 35.7148,
        lng: 139.7967,
        durationMinutes: 120,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1545569341-9eb8b30979d9?auto=format&fit=crop&w=800&q=80',
        description: 'Tokyo’s oldest Buddhist temple featuring the iconic red Kaminarimon thunder gate.',
        vibeTag: 'History & Culture'
      },
      {
        name: 'Shibuya Crossing & Shibuya Sky Observation Deck',
        locationName: 'Shibuya, Tokyo',
        category: 'sightseeing',
        lat: 35.6595,
        lng: 139.7004,
        durationMinutes: 90,
        timeOfDay: 'evening',
        photoUrl: 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&w=800&q=80',
        description: 'The world’s busiest pedestrian crossing with 360-degree open-air rooftop views.',
        vibeTag: 'Social & Nightlife'
      },
      {
        name: 'teamLab Planets Digital Art Museum',
        locationName: 'Toyosu, Tokyo',
        category: 'culture',
        lat: 35.6491,
        lng: 139.7898,
        durationMinutes: 120,
        timeOfDay: 'afternoon',
        photoUrl: 'https://images.unsplash.com/photo-1565008447742-97f6f38c985c?auto=format&fit=crop&w=800&q=80',
        description: 'Immersive body-interactive digital art installations with water mirrors and floating flower gardens.',
        vibeTag: 'History & Culture'
      },
      {
        name: 'Tsukiji Outer Market & Sushi Breakfast',
        locationName: 'Chuo Ward, Tokyo',
        category: 'food',
        lat: 35.6655,
        lng: 139.7707,
        durationMinutes: 90,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
        description: 'Vibrant street food stalls serving fresh tuna sashimi, tamagoyaki, and grilled wagyu skewers.',
        vibeTag: 'Food & Culinary'
      },
      {
        name: 'Meiji Jingu Shrine & Yoyogi Forest',
        locationName: 'Shibuya, Tokyo',
        category: 'nature',
        lat: 35.6764,
        lng: 139.6993,
        durationMinutes: 90,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=800&q=80',
        description: 'Serene Shinto shrine enveloped by 170 acres of lush evergreen sacred forest in central Tokyo.',
        vibeTag: 'Spiritual & Wellness'
      },
      {
        name: 'Shinjuku Omoide Yokocho (Memory Lane) Izakayas',
        locationName: 'Shinjuku, Tokyo',
        category: 'food',
        lat: 35.6933,
        lng: 139.7001,
        durationMinutes: 120,
        timeOfDay: 'night',
        photoUrl: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=800&q=80',
        description: 'Atmospheric post-war lantern-lit alley packed with cozy yakitori stalls and draft beer.',
        vibeTag: 'Food & Culinary'
      }
    ]
  },

  'kyoto': {
    name: 'Kyoto',
    country: 'Japan',
    center: [35.0116, 135.7681],
    coverImage: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1600&q=80',
    tagline: 'Ancient shrines, bamboo groves & serene tea ceremonies',
    recommendedVibes: ['Spiritual & Wellness', 'History & Culture', 'Beach & Coastal', 'Connect with Nature'],
    pois: [
      {
        name: 'Fushimi Inari Shrine (Torii Gates Hike)',
        locationName: 'Fushimi Ward, Kyoto',
        category: 'culture',
        lat: 34.9671,
        lng: 135.7727,
        durationMinutes: 120,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1478436127897-769e00d28e1e?auto=format&fit=crop&w=800&q=80',
        description: 'Iconic pathway of thousands of vermilion torii gates winding up sacred Mt. Inari.',
        vibeTag: 'Spiritual & Wellness'
      },
      {
        name: 'Arashiyama Bamboo Grove & Tenryu-ji Temple',
        locationName: 'Ukyo Ward, Kyoto',
        category: 'nature',
        lat: 35.0171,
        lng: 135.6713,
        durationMinutes: 90,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&w=800&q=80',
        description: 'Mesmerizing soaring green bamboo stalk path with whispering winds and Zen gardens.',
        vibeTag: 'Connect with Nature'
      },
      {
        name: 'Kinkaku-ji (Golden Pavilion)',
        locationName: 'Kita Ward, Kyoto',
        category: 'culture',
        lat: 35.0394,
        lng: 135.7292,
        durationMinutes: 75,
        timeOfDay: 'afternoon',
        photoUrl: 'https://images.unsplash.com/photo-1545569341-9eb8b30979d9?auto=format&fit=crop&w=800&q=80',
        description: 'Zen Buddhist temple covered in pure gold leaf overlooking the mirror pond.',
        vibeTag: 'History & Culture'
      },
      {
        name: 'Gion Historic District & Hanami-koji Street',
        locationName: 'Higashiyama Ward, Kyoto',
        category: 'culture',
        lat: 35.0037,
        lng: 135.7772,
        durationMinutes: 120,
        timeOfDay: 'evening',
        photoUrl: 'https://images.unsplash.com/photo-1492571350019-22de08371fd3?auto=format&fit=crop&w=800&q=80',
        description: 'Traditional wooden machiya merchant houses, lantern-lit alleys & geiko culture.',
        vibeTag: 'Hidden Gems'
      },
      {
        name: 'Kiyomizu-dera Wooden Stage Temple',
        locationName: 'Higashiyama Ward, Kyoto',
        category: 'culture',
        lat: 34.9949,
        lng: 135.7850,
        durationMinutes: 90,
        timeOfDay: 'afternoon',
        photoUrl: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=800&q=80',
        description: 'Historic hillside wooden veranda offering sweeping views over Kyoto and cherry blossoms.',
        vibeTag: 'History & Culture'
      }
    ]
  },

  // ==========================================
  // ITALY & MEDITERRANEAN
  // ==========================================
  'rome': {
    name: 'Rome',
    country: 'Italy',
    center: [41.9028, 12.4964],
    coverImage: 'https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=1600&q=80',
    tagline: 'The Eternal City of gladiators, Renaissance piazzas & authentic carbonara',
    recommendedVibes: ['History & Culture', 'Food & Culinary', 'Beach & Coastal'],
    pois: [
      {
        name: 'Colosseum & Roman Forum Archaeological Park',
        locationName: 'Piazza del Colosseo, Rome',
        category: 'culture',
        lat: 41.8902,
        lng: 12.4922,
        durationMinutes: 180,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=800&q=80',
        description: 'Epic 2,000-year-old amphitheater and the heart of the ancient Roman Empire.',
        vibeTag: 'History & Culture'
      },
      {
        name: 'Trevi Fountain & Spanish Steps',
        locationName: 'Piazza di Trevi, Rome',
        category: 'sightseeing',
        lat: 41.9009,
        lng: 12.4833,
        durationMinutes: 75,
        timeOfDay: 'evening',
        photoUrl: 'https://images.unsplash.com/photo-1525874684015-58379d421a52?auto=format&fit=crop&w=800&q=80',
        description: 'Baroque masterpiece fountain where tossing a coin guarantees a return to Rome.',
        vibeTag: 'Beach & Coastal'
      },
      {
        name: 'Vatican Museums & Sistine Chapel',
        locationName: 'Vatican City, Rome',
        category: 'culture',
        lat: 41.9065,
        lng: 12.4536,
        durationMinutes: 210,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1565008447742-97f6f38c985c?auto=format&fit=crop&w=800&q=80',
        description: 'Michelangelo’s ceiling frescoes, Raphael rooms, and St. Peter’s Basilica dome.',
        vibeTag: 'History & Culture'
      },
      {
        name: 'Pantheon & Piazza Navona',
        locationName: 'Piazza della Rotonda, Rome',
        category: 'sightseeing',
        lat: 41.8986,
        lng: 12.4769,
        durationMinutes: 90,
        timeOfDay: 'afternoon',
        photoUrl: 'https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=800&q=80',
        description: 'Magnificent ancient Roman domed temple with central oculus and Bernini fountains.',
        vibeTag: 'History & Culture'
      },
      {
        name: 'Trastevere Cobblestone Alleys & Osterias',
        locationName: 'Trastevere, Rome',
        category: 'food',
        lat: 41.8893,
        lng: 12.4705,
        durationMinutes: 120,
        timeOfDay: 'night',
        photoUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
        description: 'Bohemian neighborhood with ivy-draped facades, artisanal gelato, and handmade pasta.',
        vibeTag: 'Food & Culinary'
      }
    ]
  },

  'amalfi coast': {
    name: 'Amalfi Coast',
    country: 'Italy',
    center: [40.634, 14.6027],
    coverImage: 'https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=1600&q=80',
    tagline: 'Dramatic cliffside villages, pastel villas & turquoise waters',
    recommendedVibes: ['Beach & Coastal', 'Food & Culinary', 'Adventure & Thrills', 'Connect with Nature'],
    pois: [
      {
        name: 'Positano Cliffside Village & Spiaggia Grande',
        locationName: 'Positano, Amalfi Coast',
        category: 'sightseeing',
        lat: 40.6281,
        lng: 14.485,
        durationMinutes: 180,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=800&q=80',
        description: 'Iconic cascading pastel houses, pebbled beach, and seaside espresso bars.',
        vibeTag: 'Beach & Coastal'
      },
      {
        name: 'Path of the Gods (Sentiero degli Dei)',
        locationName: 'Bomerano to Nocelle',
        category: 'adventure',
        lat: 40.6195,
        lng: 14.5028,
        durationMinutes: 180,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=800&q=80',
        description: 'Breathtaking coastal hiking trail perched high above the Mediterranean Sea.',
        vibeTag: 'Adventure & Thrills'
      },
      {
        name: 'Villa Cimbrone & Infinity Terrace',
        locationName: 'Ravello, Amalfi Coast',
        category: 'sightseeing',
        lat: 40.6473,
        lng: 14.6111,
        durationMinutes: 120,
        timeOfDay: 'afternoon',
        photoUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
        description: 'Statue-lined marble balcony overlooking the azure Mediterranean.',
        vibeTag: 'Connect with Nature'
      },
      {
        name: 'Capri Island & Blue Grotto Boat Excursion',
        locationName: 'Capri, Gulf of Naples',
        category: 'adventure',
        lat: 40.5507,
        lng: 14.2426,
        durationMinutes: 240,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=800&q=80',
        description: 'Electric blue sea cave illuminated by underwater sunlight reflections.',
        vibeTag: 'Adventure & Thrills'
      }
    ]
  },

  'florence': {
    name: 'Florence',
    country: 'Italy',
    center: [43.7696, 11.2558],
    coverImage: 'https://images.unsplash.com/photo-1543429776-2782fc8e1acd?auto=format&fit=crop&w=1600&q=80',
    tagline: 'Cradle of the Renaissance, Tuscan wine & Brunelleschi’s dome',
    recommendedVibes: ['History & Culture', 'Food & Culinary', 'Beach & Coastal'],
    pois: [
      {
        name: 'Cathedral of Santa Maria del Fiore (Florence Duomo)',
        locationName: 'Piazza del Duomo, Florence',
        category: 'culture',
        lat: 43.7731,
        lng: 11.2560,
        durationMinutes: 120,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1543429776-2782fc8e1acd?auto=format&fit=crop&w=800&q=80',
        description: 'Masterpiece terracotta dome engineered by Filippo Brunelleschi.',
        vibeTag: 'History & Culture'
      },
      {
        name: 'Uffizi Gallery & Ponte Vecchio Bridge',
        locationName: 'Piazzale degli Uffizi, Florence',
        category: 'culture',
        lat: 43.7678,
        lng: 11.2553,
        durationMinutes: 180,
        timeOfDay: 'afternoon',
        photoUrl: 'https://images.unsplash.com/photo-1499856871958-5b9627545d1a?auto=format&fit=crop&w=800&q=80',
        description: 'Botticelli’s Birth of Venus, Da Vinci paintings, and medieval gold bridge over the Arno.',
        vibeTag: 'History & Culture'
      },
      {
        name: 'Piazzale Michelangelo Sunset Viewpoint',
        locationName: 'Piazzale Michelangelo, Florence',
        category: 'sightseeing',
        lat: 43.7630,
        lng: 11.2650,
        durationMinutes: 90,
        timeOfDay: 'evening',
        photoUrl: 'https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=800&q=80',
        description: 'Sweeping panoramic vista of Florence skyline bathed in golden hour light.',
        vibeTag: 'Beach & Coastal'
      }
    ]
  },

  // ==========================================
  // FRANCE
  // ==========================================
  'paris': {
    name: 'Paris',
    country: 'France',
    center: [48.8566, 2.3522],
    coverImage: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=1600&q=80',
    tagline: 'Haussmann boulevards, world-class art & bistro culture',
    recommendedVibes: ['History & Culture', 'Food & Culinary', 'Beach & Coastal', 'Hidden Gems'],
    pois: [
      {
        name: 'Eiffel Tower & Champ de Mars Lawn',
        locationName: '7th arrondissement, Paris',
        category: 'sightseeing',
        lat: 48.8584,
        lng: 2.2945,
        durationMinutes: 120,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1511739001486-6bfe10ce785f?auto=format&fit=crop&w=800&q=80',
        description: 'The iron lady of Paris with sweeping city views and carousel lawn.',
        vibeTag: 'History & Culture'
      },
      {
        name: 'Musée du Louvre & Tuileries Garden',
        locationName: '1st arrondissement, Paris',
        category: 'culture',
        lat: 48.8606,
        lng: 2.3376,
        durationMinutes: 180,
        timeOfDay: 'afternoon',
        photoUrl: 'https://images.unsplash.com/photo-1499856871958-5b9627545d1a?auto=format&fit=crop&w=800&q=80',
        description: 'Historic palace home to the Mona Lisa, Venus de Milo and glass pyramid.',
        vibeTag: 'History & Culture'
      },
      {
        name: 'Montmartre & Sacré-Cœur Basilica',
        locationName: '18th arrondissement, Paris',
        category: 'culture',
        lat: 48.8867,
        lng: 2.3431,
        durationMinutes: 120,
        timeOfDay: 'evening',
        photoUrl: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=800&q=80',
        description: 'Hilltop bohemian painters square and panoramic overlook across all of Paris.',
        vibeTag: 'Hidden Gems'
      },
      {
        name: 'Seine River Cruise & Pont Alexandre III',
        locationName: 'Port de la Bourdonnais, Paris',
        category: 'sightseeing',
        lat: 48.8639,
        lng: 2.3135,
        durationMinutes: 90,
        timeOfDay: 'night',
        photoUrl: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=800&q=80',
        description: 'Glide past illuminated monuments and ornate golden bridge sculptures.',
        vibeTag: 'Beach & Coastal'
      }
    ]
  },

  'nice': {
    name: 'Nice & French Riviera',
    country: 'France',
    center: [43.7102, 7.2620],
    coverImage: 'https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=1600&q=80',
    tagline: 'Azure Mediterranean waters, Promenade des Anglais & Côte d’Azur glamour',
    recommendedVibes: ['Beach & Coastal', 'Food & Culinary', 'Connect with Nature'],
    pois: [
      {
        name: 'Promenade des Anglais & Baie des Anges',
        locationName: 'Nice, France',
        category: 'sightseeing',
        lat: 43.6952,
        lng: 7.2515,
        durationMinutes: 120,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=800&q=80',
        description: 'Iconic 7km seaside boulevard lined with palm trees and blue beach chairs.',
        vibeTag: 'Beach & Coastal'
      },
      {
        name: 'Castle Hill (Colline du Château) Waterfall & Viewpoint',
        locationName: 'Old Town, Nice',
        category: 'nature',
        lat: 43.6961,
        lng: 7.2797,
        durationMinutes: 90,
        timeOfDay: 'afternoon',
        photoUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
        description: 'Shaded park atop the cliffs with panoramic views over the old port and turquoise bay.',
        vibeTag: 'Connect with Nature'
      }
    ]
  },

  // ==========================================
  // SPAIN
  // ==========================================
  'barcelona': {
    name: 'Barcelona',
    country: 'Spain',
    center: [41.3879, 2.1699],
    coverImage: 'https://images.unsplash.com/photo-1583422409516-2895a77efded?auto=format&fit=crop&w=1600&q=80',
    tagline: 'Gaudí masterpieces, sun-drenched beaches & Catalan tapas culture',
    recommendedVibes: ['History & Culture', 'Food & Culinary', 'Social & Nightlife', 'Beach & Coastal'],
    pois: [
      {
        name: 'Basílica de la Sagrada Família',
        locationName: 'Eixample, Barcelona',
        category: 'culture',
        lat: 41.4036,
        lng: 2.1744,
        durationMinutes: 150,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1583422409516-2895a77efded?auto=format&fit=crop&w=800&q=80',
        description: 'Antoni Gaudí’s awe-inspiring basilica with kaleidoscope stained glass forest towers.',
        vibeTag: 'History & Culture'
      },
      {
        name: 'Park Güell & Mosaic Serpentine Terrace',
        locationName: 'Gràcia, Barcelona',
        category: 'sightseeing',
        lat: 41.4145,
        lng: 2.1527,
        durationMinutes: 120,
        timeOfDay: 'afternoon',
        photoUrl: 'https://images.unsplash.com/photo-1539037116277-4db20889f2d4?auto=format&fit=crop&w=800&q=80',
        description: 'Whimsical modernist garden complex featuring ceramic dragon fountain and city views.',
        vibeTag: 'History & Culture'
      },
      {
        name: 'Gothic Quarter (Barri Gòtic) Alleys & Tapas',
        locationName: 'Ciutat Vella, Barcelona',
        category: 'food',
        lat: 41.3828,
        lng: 2.1774,
        durationMinutes: 120,
        timeOfDay: 'evening',
        photoUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
        description: 'Narrow medieval stone alleyways lined with lively vermouth bars and patatas bravas.',
        vibeTag: 'Food & Culinary'
      },
      {
        name: 'Barceloneta Beach & Seaside Promenade',
        locationName: 'Barceloneta, Barcelona',
        category: 'nature',
        lat: 41.3784,
        lng: 2.1925,
        durationMinutes: 120,
        timeOfDay: 'afternoon',
        photoUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
        description: 'Golden sandy beach with seafood chiringuitos and Mediterranean swimming.',
        vibeTag: 'Beach & Coastal'
      }
    ]
  },

  // ==========================================
  // GREECE
  // ==========================================
  'santorini': {
    name: 'Santorini',
    country: 'Greece',
    center: [36.3932, 25.4615],
    coverImage: 'https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?auto=format&fit=crop&w=1600&q=80',
    tagline: 'Whitewashed cliffside villas, iconic blue domes & world-famous sunsets',
    recommendedVibes: ['Beach & Coastal', 'Food & Culinary', 'Connect with Nature', 'Adventure & Thrills'],
    pois: [
      {
        name: 'Oia Village Blue Domes & Sunset Castle',
        locationName: 'Oia, Santorini',
        category: 'sightseeing',
        lat: 36.4618,
        lng: 25.3753,
        durationMinutes: 150,
        timeOfDay: 'evening',
        photoUrl: 'https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?auto=format&fit=crop&w=800&q=80',
        description: 'Iconic Aegean sunset over the caldera with Aegean whitewashed cliff windmills.',
        vibeTag: 'Beach & Coastal'
      },
      {
        name: 'Fira to Oia Caldera Clifftop Trail',
        locationName: 'Fira to Oia, Santorini',
        category: 'adventure',
        lat: 36.4250,
        lng: 25.4280,
        durationMinutes: 180,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=800&q=80',
        description: 'Spectacular 10km hiking path perched on the rim of the ancient volcanic crater.',
        vibeTag: 'Adventure & Thrills'
      },
      {
        name: 'Ammoudi Bay Fresh Seafood Tavernas',
        locationName: 'Ammoudi Port, Oia',
        category: 'food',
        lat: 36.4627,
        lng: 25.3695,
        durationMinutes: 120,
        timeOfDay: 'afternoon',
        photoUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
        description: 'Dine right at the water’s edge with freshly grilled octopus, Greek salad, and crisp Assyrtiko wine.',
        vibeTag: 'Food & Culinary'
      },
      {
        name: 'Red Beach (Kokkini Paralia) Volcanic Cliffs',
        locationName: 'Akrotiri, Santorini',
        category: 'nature',
        lat: 36.3488,
        lng: 25.3942,
        durationMinutes: 90,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
        description: 'Striking red volcanic cliffs towering over dark mineral sand and turquoise sea.',
        vibeTag: 'Connect with Nature'
      }
    ]
  },

  // ==========================================
  // SWITZERLAND
  // ==========================================
  'swiss alps': {
    name: 'Swiss Alps',
    country: 'Switzerland',
    center: [46.559, 7.986],
    coverImage: 'https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&w=1600&q=80',
    tagline: 'Snow-capped peaks, glacier lakes & scenic cogwheel railways',
    recommendedVibes: ['Connect with Nature', 'Adventure & Thrills', 'Beach & Coastal'],
    pois: [
      {
        name: 'Jungfraujoch (Top of Europe)',
        locationName: 'Bernese Oberland',
        category: 'adventure',
        lat: 46.5475,
        lng: 7.9822,
        durationMinutes: 240,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&w=800&q=80',
        description: 'Highest railway station in Europe at 3,454m with ice palace and Aletsch Glacier.',
        vibeTag: 'Adventure & Thrills'
      },
      {
        name: 'Lauterbrunnen Valley of 72 Waterfalls & Staubbach Falls',
        locationName: 'Lauterbrunnen, Switzerland',
        category: 'nature',
        lat: 46.5936,
        lng: 7.9084,
        durationMinutes: 150,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=800&q=80',
        description: 'Fairytale glacial valley with 300m vertical drop waterfalls spraying over alpine chalets.',
        vibeTag: 'Connect with Nature'
      },
      {
        name: 'Lake Oeschinensee Alpine Lake & Gondola',
        locationName: 'Kandersteg, Switzerland',
        category: 'nature',
        lat: 46.4989,
        lng: 7.7289,
        durationMinutes: 180,
        timeOfDay: 'afternoon',
        photoUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80',
        description: 'Pristine turquoise glacial lake framed by massive peaks with rowboat rentals.',
        vibeTag: 'Connect with Nature'
      },
      {
        name: 'Zermatt Matterhorn Glacier Paradise',
        locationName: 'Zermatt, Valais',
        category: 'sightseeing',
        lat: 45.9763,
        lng: 7.7491,
        durationMinutes: 180,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&w=800&q=80',
        description: 'Iconic pyramid peak with year-round skiing and 360-degree alpine viewing platform.',
        vibeTag: 'Adventure & Thrills'
      }
    ]
  },

  // ==========================================
  // UNITED KINGDOM
  // ==========================================
  'london': {
    name: 'London',
    country: 'United Kingdom',
    center: [51.5074, -0.1278],
    coverImage: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=1600&q=80',
    tagline: 'Royal palaces, world-class free museums & cozy pub culture',
    recommendedVibes: ['History & Culture', 'Food & Culinary', 'Hidden Gems'],
    pois: [
      {
        name: 'Big Ben, Westminster Abbey & London Eye',
        locationName: 'Westminster, London',
        category: 'sightseeing',
        lat: 51.5007,
        lng: -0.1246,
        durationMinutes: 150,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=800&q=80',
        description: 'The British Parliament, historic coronation abbey, and iconic riverside ferris wheel.',
        vibeTag: 'History & Culture'
      },
      {
        name: 'Tower Bridge & Tower of London Crown Jewels',
        locationName: 'Tower Hamlets, London',
        category: 'culture',
        lat: 51.5055,
        lng: -0.0754,
        durationMinutes: 150,
        timeOfDay: 'afternoon',
        photoUrl: 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=800&q=80',
        description: 'Iconic suspension bridge and medieval royal fortress housing the Crown Jewels.',
        vibeTag: 'History & Culture'
      },
      {
        name: 'Borough Market Artisan Food Halls',
        locationName: 'Southwark, London',
        category: 'food',
        lat: 51.5055,
        lng: -0.0907,
        durationMinutes: 90,
        timeOfDay: 'afternoon',
        photoUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
        description: 'Historic railway arch food market serving paella, British cheeses, and artisan donuts.',
        vibeTag: 'Food & Culinary'
      },
      {
        name: 'British Museum & Great Court Glass Roof',
        locationName: 'Bloomsbury, London',
        category: 'culture',
        lat: 51.5194,
        lng: -0.1270,
        durationMinutes: 180,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1565008447742-97f6f38c985c?auto=format&fit=crop&w=800&q=80',
        description: 'World-renowned museum housing the Rosetta Stone and Parthenon sculptures.',
        vibeTag: 'History & Culture'
      }
    ]
  },

  // ==========================================
  // UNITED STATES
  // ==========================================
  'new york': {
    name: 'New York City',
    country: 'USA',
    center: [40.7128, -74.0060],
    coverImage: 'https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?auto=format&fit=crop&w=1600&q=80',
    tagline: 'Iconic skyline, Broadway theater, Central Park & 24/7 world cuisine',
    recommendedVibes: ['Social & Nightlife', 'Food & Culinary', 'History & Culture', 'Connect with Nature'],
    pois: [
      {
        name: 'Central Park & Bethesda Terrace',
        locationName: 'Manhattan, New York City',
        category: 'nature',
        lat: 40.7829,
        lng: -73.9654,
        durationMinutes: 150,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80',
        description: '843-acre urban oasis featuring rowboats at the Loeb Boathouse and Bow Bridge.',
        vibeTag: 'Connect with Nature'
      },
      {
        name: 'The Metropolitan Museum of Art (The Met)',
        locationName: 'Upper East Side, New York City',
        category: 'culture',
        lat: 40.7794,
        lng: -73.9632,
        durationMinutes: 210,
        timeOfDay: 'afternoon',
        photoUrl: 'https://images.unsplash.com/photo-1565008447742-97f6f38c985c?auto=format&fit=crop&w=800&q=80',
        description: 'Over 2 million works spanning 5,000 years, including the Temple of Dendur and rooftop garden.',
        vibeTag: 'History & Culture'
      },
      {
        name: 'High Line Park & Chelsea Market',
        locationName: 'Chelsea / Meatpacking, NYC',
        category: 'sightseeing',
        lat: 40.7480,
        lng: -74.0048,
        durationMinutes: 120,
        timeOfDay: 'afternoon',
        photoUrl: 'https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?auto=format&fit=crop&w=800&q=80',
        description: 'Elevated former railway turned lush urban garden with street food and Hudson River views.',
        vibeTag: 'Beach & Coastal'
      },
      {
        name: 'Brooklyn Bridge Walk & DUMBO Waterfront',
        locationName: 'DUMBO, Brooklyn, NYC',
        category: 'sightseeing',
        lat: 40.7061,
        lng: -73.9969,
        durationMinutes: 120,
        timeOfDay: 'evening',
        photoUrl: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=800&q=80',
        description: 'Iconic suspension bridge walk with Manhattan skyline views and famous Washington St photo spot.',
        vibeTag: 'History & Culture'
      },
      {
        name: 'Top of the Rock & Times Square Neon Lights',
        locationName: 'Midtown Manhattan, NYC',
        category: 'sightseeing',
        lat: 40.7587,
        lng: -73.9851,
        durationMinutes: 90,
        timeOfDay: 'night',
        photoUrl: 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&w=800&q=80',
        description: 'Spectacular observation deck overlooking Empire State Building and Broadway neon lights.',
        vibeTag: 'Social & Nightlife'
      }
    ]
  },

  'san francisco': {
    name: 'San Francisco',
    country: 'USA',
    center: [37.7749, -122.4194],
    coverImage: 'https://images.unsplash.com/photo-1501594907352-04cda38ebc29?auto=format&fit=crop&w=1600&q=80',
    tagline: 'Golden Gate vistas, historic cable cars & sourdough seaside bakeries',
    recommendedVibes: ['Connect with Nature', 'Food & Culinary', 'History & Culture'],
    pois: [
      {
        name: 'Golden Gate Bridge & Battery Spencer Lookout',
        locationName: 'Marin Headlands / SF',
        category: 'sightseeing',
        lat: 37.8270,
        lng: -122.4990,
        durationMinutes: 120,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1501594907352-04cda38ebc29?auto=format&fit=crop&w=800&q=80',
        description: 'World-famous orange suspension bridge soaring above the Pacific fog and bay.',
        vibeTag: 'Connect with Nature'
      },
      {
        name: 'Fisherman’s Wharf & Pier 39 Sea Lions',
        locationName: 'Fisherman’s Wharf, SF',
        category: 'food',
        lat: 37.8087,
        lng: -122.4098,
        durationMinutes: 120,
        timeOfDay: 'afternoon',
        photoUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
        description: 'Clam chowder in sourdough bread bowls with views of Alcatraz and sunbathing sea lions.',
        vibeTag: 'Food & Culinary'
      },
      {
        name: 'Alcatraz Island Historic Federal Penitentiary',
        locationName: 'San Francisco Bay',
        category: 'culture',
        lat: 37.8267,
        lng: -122.4230,
        durationMinutes: 180,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=800&q=80',
        description: 'Famous island prison cell house tour with rich history of escape attempts.',
        vibeTag: 'History & Culture'
      }
    ]
  },

  'hawaii': {
    name: 'Hawaii (Oahu & Maui)',
    country: 'USA',
    center: [21.3069, -157.8583],
    coverImage: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1600&q=80',
    tagline: 'Emerald volcanic peaks, Pacific surf breaks & tropical Aloha spirit',
    recommendedVibes: ['Connect with Nature', 'Adventure & Thrills', 'Beach & Coastal'],
    pois: [
      {
        name: 'Waikiki Beach & Diamond Head Crater Hike',
        locationName: 'Honolulu, Oahu, Hawaii',
        category: 'adventure',
        lat: 21.2620,
        lng: -157.8057,
        durationMinutes: 150,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
        description: 'Climb the volcanic tuff cone for 360-degree views of Honolulu and golden beaches.',
        vibeTag: 'Adventure & Thrills'
      },
      {
        name: 'Road to Hana Tropical Rainforest Drive',
        locationName: 'Maui, Hawaii',
        category: 'nature',
        lat: 20.7984,
        lng: -155.9893,
        durationMinutes: 300,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=800&q=80',
        description: 'Epic scenic coastal highway through 600 curves, bamboo forests, and plunging waterfalls.',
        vibeTag: 'Connect with Nature'
      }
    ]
  },

  // ==========================================
  // INDONESIA & SOUTHEAST ASIA
  // ==========================================
  'bali': {
    name: 'Bali',
    country: 'Indonesia',
    center: [-8.4095, 115.1889],
    coverImage: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1600&q=80',
    tagline: 'Lush terraced rice fields, spiritual temples & beach sunsets',
    recommendedVibes: ['Spiritual & Wellness', 'Beach & Coastal', 'Connect with Nature', 'Food & Culinary'],
    pois: [
      {
        name: 'Tegallalang Rice Terraces & Jungle Swing',
        locationName: 'Ubud, Bali',
        category: 'nature',
        lat: -8.4343,
        lng: 115.2778,
        durationMinutes: 120,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?auto=format&fit=crop&w=800&q=80',
        description: 'Iconic emerald green layered rice paddies with jungle swings and morning mist.',
        vibeTag: 'Connect with Nature'
      },
      {
        name: 'Uluwatu Temple & Sunset Kecak Fire Dance',
        locationName: 'South Kuta, Bali',
        category: 'culture',
        lat: -8.8291,
        lng: 115.0849,
        durationMinutes: 150,
        timeOfDay: 'evening',
        photoUrl: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=800&q=80',
        description: 'Ancient sea temple perched on a 70-meter cliff with dramatic fire dance at sunset.',
        vibeTag: 'Spiritual & Wellness'
      },
      {
        name: 'Tirta Empul Holy Water Temple Purification',
        locationName: 'Tampak Siring, Gianyar, Bali',
        category: 'wellness',
        lat: -8.4150,
        lng: 115.3150,
        durationMinutes: 120,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80',
        description: 'Sacred spring water pools for traditional Balinese Hindu cleansing rituals.',
        vibeTag: 'Spiritual & Wellness'
      },
      {
        name: 'Nusa Penida Kelingking T-Rex Beach',
        locationName: 'Nusa Penida, Bali',
        category: 'adventure',
        lat: -8.7511,
        lng: 115.4744,
        durationMinutes: 180,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=800&q=80',
        description: 'Famous dinosaur-shaped cliff soaring over turquoise secluded waters.',
        vibeTag: 'Adventure & Thrills'
      }
    ]
  },

  'bangkok': {
    name: 'Bangkok',
    country: 'Thailand',
    center: [13.7563, 100.5018],
    coverImage: 'https://images.unsplash.com/photo-1508009603885-50cf7c579365?auto=format&fit=crop&w=1600&q=80',
    tagline: 'Ornate gilded temples, floating markets & world-famous street food',
    recommendedVibes: ['Food & Culinary', 'History & Culture', 'Social & Nightlife'],
    pois: [
      {
        name: 'The Grand Palace & Wat Phra Kaew (Emerald Buddha)',
        locationName: 'Phra Nakhon, Bangkok',
        category: 'culture',
        lat: 13.7500,
        lng: 100.4913,
        durationMinutes: 150,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1508009603885-50cf7c579365?auto=format&fit=crop&w=800&q=80',
        description: 'Spectacular royal palace compound with golden spires and intricate mosaic pillars.',
        vibeTag: 'History & Culture'
      },
      {
        name: 'Wat Arun (Temple of Dawn) Chao Phraya River',
        locationName: 'Bangkok Yai, Bangkok',
        category: 'culture',
        lat: 13.7437,
        lng: 100.4889,
        durationMinutes: 90,
        timeOfDay: 'afternoon',
        photoUrl: 'https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?auto=format&fit=crop&w=800&q=80',
        description: 'Majestic porcelain-encrusted pagoda glowing at sunset on the riverbank.',
        vibeTag: 'History & Culture'
      },
      {
        name: 'Chinatown (Yaowarat Road) Street Food Safari',
        locationName: 'Yaowarat, Bangkok',
        category: 'food',
        lat: 13.7410,
        lng: 100.5085,
        durationMinutes: 120,
        timeOfDay: 'night',
        photoUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
        description: 'World-renowned street food paradise with Michelin-guide crab omelets and pad thai.',
        vibeTag: 'Food & Culinary'
      },
      {
        name: 'Chatuchak Weekend Market',
        locationName: 'Chatuchak, Bangkok',
        category: 'shopping',
        lat: 13.7999,
        lng: 100.5504,
        durationMinutes: 180,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1472851294608-062f824d29cc?auto=format&fit=crop&w=800&q=80',
        description: 'Massive labyrinth of 15,000 stalls selling local fashion, handicrafts, and Thai silk.',
        vibeTag: 'Hidden Gems'
      }
    ]
  },

  'singapore': {
    name: 'Singapore',
    country: 'Singapore',
    center: [1.3521, 103.8198],
    coverImage: 'https://images.unsplash.com/photo-1525625293386-3f8f99389edd?auto=format&fit=crop&w=1600&q=80',
    tagline: 'Futuristic supertrees, lush botanicals & Michelin hawker centers',
    recommendedVibes: ['History & Culture', 'Food & Culinary', 'Connect with Nature', 'Social & Nightlife'],
    pois: [
      {
        name: 'Gardens by the Bay & Supertree Grove Light Show',
        locationName: 'Marina Bay, Singapore',
        category: 'sightseeing',
        lat: 1.2816,
        lng: 103.8636,
        durationMinutes: 150,
        timeOfDay: 'evening',
        photoUrl: 'https://images.unsplash.com/photo-1525625293386-3f8f99389edd?auto=format&fit=crop&w=800&q=80',
        description: 'Soaring 50-meter vertical gardens and Cloud Forest indoor waterfall dome.',
        vibeTag: 'Connect with Nature'
      },
      {
        name: 'Marina Bay Sands SkyPark Observation Deck',
        locationName: 'Marina Bay, Singapore',
        category: 'sightseeing',
        lat: 1.2838,
        lng: 103.8591,
        durationMinutes: 90,
        timeOfDay: 'afternoon',
        photoUrl: 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&w=800&q=80',
        description: 'Iconic cantilevered rooftop overlooking Singapore Strait and glowing city skyline.',
        vibeTag: 'Social & Nightlife'
      },
      {
        name: 'Chinatown Complex & Maxwell Hawker Food Centre',
        locationName: 'Chinatown, Singapore',
        category: 'food',
        lat: 1.2804,
        lng: 103.8448,
        durationMinutes: 90,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
        description: 'Legendary Tian Tian Hainanese chicken rice, laksa noodles, and char kway teow.',
        vibeTag: 'Food & Culinary'
      }
    ]
  },

  // ==========================================
  // MIDDLE EAST & INDIA
  // ==========================================
  'dubai': {
    name: 'Dubai',
    country: 'United Arab Emirates',
    center: [25.2048, 55.2708],
    coverImage: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1600&q=80',
    tagline: 'Record-breaking towers, Arabian desert dunes & luxury beach resorts',
    recommendedVibes: ['Adventure & Thrills', 'Social & Nightlife', 'Shopping & Glamour', 'Beach & Coastal'],
    pois: [
      {
        name: 'Burj Khalifa At The Top & Dubai Fountain Show',
        locationName: 'Downtown Dubai',
        category: 'sightseeing',
        lat: 25.1972,
        lng: 55.2744,
        durationMinutes: 150,
        timeOfDay: 'evening',
        photoUrl: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=800&q=80',
        description: 'The world’s tallest tower (828m) with choreographed lake fountain water shows.',
        vibeTag: 'Social & Nightlife'
      },
      {
        name: 'Arabian Desert 4x4 Safari & Red Dune Sandboarding',
        locationName: 'Lahbab Desert, Dubai',
        category: 'adventure',
        lat: 24.8705,
        lng: 55.6792,
        durationMinutes: 240,
        timeOfDay: 'afternoon',
        photoUrl: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=800&q=80',
        description: 'Adrenaline dune bashing, camel rides, and starlit Bedouin BBQ feast.',
        vibeTag: 'Adventure & Thrills'
      },
      {
        name: 'Al Fahidi Historical Neighborhood & Dubai Gold Souk',
        locationName: 'Bur Dubai / Deira',
        category: 'culture',
        lat: 25.2631,
        lng: 55.2972,
        durationMinutes: 120,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=800&q=80',
        description: 'Traditional wind-tower stone architecture and traditional abra wooden boat ride across Dubai Creek.',
        vibeTag: 'History & Culture'
      }
    ]
  },

  'jaipur': {
    name: 'Jaipur',
    country: 'India',
    center: [26.9124, 75.7873],
    coverImage: 'https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=1600&q=80',
    tagline: 'The Pink City of Rajput royal palaces, hilltop forts & block-print textiles',
    recommendedVibes: ['History & Culture', 'Food & Culinary', 'Hidden Gems'],
    pois: [
      {
        name: 'Amber Palace & Maota Lake (Amer Fort)',
        locationName: 'Amer, Jaipur, Rajasthan',
        category: 'culture',
        lat: 26.9855,
        lng: 75.8513,
        durationMinutes: 180,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=800&q=80',
        description: 'Majestic red sandstone and marble fortress featuring the shimmering Sheesh Mahal (Mirror Palace).',
        vibeTag: 'History & Culture'
      },
      {
        name: 'Hawa Mahal (Palace of Winds)',
        locationName: 'Badi Choupad, Jaipur',
        category: 'sightseeing',
        lat: 26.9239,
        lng: 75.8267,
        durationMinutes: 75,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=800&q=80',
        description: 'Five-story pink honeycomb facade with 953 intricate jharokha latticed windows.',
        vibeTag: 'History & Culture'
      },
      {
        name: 'City Palace & Chandra Mahal Museum',
        locationName: 'Old City, Jaipur',
        category: 'culture',
        lat: 26.9258,
        lng: 75.8236,
        durationMinutes: 120,
        timeOfDay: 'afternoon',
        photoUrl: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=800&q=80',
        description: 'Royal residence of the Maharaja showcasing Rajasthani architecture and peacocks.',
        vibeTag: 'History & Culture'
      }
    ]
  },

  // ==========================================
  // AFRICA & OCEANIA
  // ==========================================
  'cairo': {
    name: 'Cairo',
    country: 'Egypt',
    center: [30.0444, 31.2357],
    coverImage: 'https://images.unsplash.com/photo-1503177119275-0aa32b3a9368?auto=format&fit=crop&w=1600&q=80',
    tagline: 'Ancient Pyramids of Giza, the Nile River & Khan el-Khalili bazaar',
    recommendedVibes: ['History & Culture', 'Adventure & Thrills', 'Food & Culinary'],
    pois: [
      {
        name: 'Great Pyramids of Giza & The Great Sphinx',
        locationName: 'Al Haram, Giza, Cairo',
        category: 'culture',
        lat: 29.9792,
        lng: 31.1342,
        durationMinutes: 210,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1503177119275-0aa32b3a9368?auto=format&fit=crop&w=800&q=80',
        description: 'The last standing Wonder of the Ancient World, dating back over 4,500 years.',
        vibeTag: 'History & Culture'
      },
      {
        name: 'Grand Egyptian Museum (GEM)',
        locationName: 'Giza Plateau, Cairo',
        category: 'culture',
        lat: 29.9950,
        lng: 31.1197,
        durationMinutes: 180,
        timeOfDay: 'afternoon',
        photoUrl: 'https://images.unsplash.com/photo-1565008447742-97f6f38c985c?auto=format&fit=crop&w=800&q=80',
        description: 'The largest archaeological museum complex in the world housing the full Tutankhamun collection.',
        vibeTag: 'History & Culture'
      },
      {
        name: 'Khan el-Khalili Historic Souk & Spice Market',
        locationName: 'Islamic Cairo',
        category: 'shopping',
        lat: 30.0478,
        lng: 31.2625,
        durationMinutes: 120,
        timeOfDay: 'evening',
        photoUrl: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=800&q=80',
        description: 'Atmospheric medieval bazaar filled with aromatic spices, brass lanterns, and mint tea cafes.',
        vibeTag: 'Hidden Gems'
      }
    ]
  },

  'sydney': {
    name: 'Sydney',
    country: 'Australia',
    center: [-33.8688, 151.2093],
    coverImage: 'https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?auto=format&fit=crop&w=1600&q=80',
    tagline: 'Harbour sails, Bondi coastal breaks & sunny rooftop dining',
    recommendedVibes: ['Connect with Nature', 'Adventure & Thrills', 'Food & Culinary', 'Beach & Coastal'],
    pois: [
      {
        name: 'Sydney Opera House & Circular Quay Harbour Walk',
        locationName: 'Bennelong Point, Sydney',
        category: 'sightseeing',
        lat: -33.8568,
        lng: 151.2153,
        durationMinutes: 120,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?auto=format&fit=crop&w=800&q=80',
        description: 'Architectural sail icon set against the blue harbour and Royal Botanic Garden.',
        vibeTag: 'History & Culture'
      },
      {
        name: 'Bondi to Coogee Clifftop Coastal Walk',
        locationName: 'Bondi Beach, Sydney',
        category: 'adventure',
        lat: -33.8915,
        lng: 151.2767,
        durationMinutes: 150,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
        description: 'Scenic 6km path along dramatic Pacific cliffs, ocean pools, and sandy coves.',
        vibeTag: 'Connect with Nature'
      },
      {
        name: 'Sydney Harbour Bridge Pylon Lookout & The Rocks',
        locationName: 'The Rocks, Sydney',
        category: 'sightseeing',
        lat: -33.8523,
        lng: 151.2108,
        durationMinutes: 120,
        timeOfDay: 'afternoon',
        photoUrl: 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=800&q=80',
        description: 'Historic cobblestone colonial quarter and panoramic steel arch bridge lookout.',
        vibeTag: 'History & Culture'
      }
    ]
  },

  'marrakech': {
    name: 'Marrakech',
    country: 'Morocco',
    center: [31.6295, -7.9811],
    coverImage: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1600&q=80',
    tagline: 'Ochre Medina palaces, Jardin Majorelle & fragrant tagine feasts',
    recommendedVibes: ['History & Culture', 'Food & Culinary', 'Hidden Gems', 'Spiritual & Wellness'],
    pois: [
      {
        name: 'Jardin Majorelle & Yves Saint Laurent Museum',
        locationName: 'Gueliz, Marrakech',
        category: 'nature',
        lat: 31.6417,
        lng: -8.0033,
        durationMinutes: 120,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80',
        description: 'Cobalt blue villa surrounded by exotic cacti, bamboo groves, and lily ponds.',
        vibeTag: 'Connect with Nature'
      },
      {
        name: 'Jemaa el-Fnaa Square & Night Food Stalls',
        locationName: 'Medina, Marrakech',
        category: 'food',
        lat: 31.6258,
        lng: -7.9891,
        durationMinutes: 120,
        timeOfDay: 'night',
        photoUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
        description: 'Vibrant carnival of storytelling, acrobats, steaming tagines, and fresh orange juice.',
        vibeTag: 'Food & Culinary'
      },
      {
        name: 'Bahia Palace & Andalusian Courtyards',
        locationName: 'Mellah, Marrakech',
        category: 'culture',
        lat: 31.6217,
        lng: -7.9817,
        durationMinutes: 90,
        timeOfDay: 'afternoon',
        photoUrl: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=800&q=80',
        description: '19th-century grand vizier palace with carved cedar ceilings and zellij tilework.',
        vibeTag: 'History & Culture'
      }
    ]
  },

  'reykjavik': {
    name: 'Reykjavik & South Coast',
    country: 'Iceland',
    center: [64.1466, -21.9426],
    coverImage: 'https://images.unsplash.com/photo-1504893524553-b855bce32c67?auto=format&fit=crop&w=1600&q=80',
    tagline: 'Volcanic hot springs, Northern Lights & cascading glacier waterfalls',
    recommendedVibes: ['Connect with Nature', 'Adventure & Thrills', 'Spiritual & Wellness'],
    pois: [
      {
        name: 'Blue Lagoon Geothermal Spa',
        locationName: 'Grindavík, Reykjanes Peninsula',
        category: 'wellness',
        lat: 63.8804,
        lng: -22.4495,
        durationMinutes: 180,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80',
        description: 'Milky-blue silica mineral hot springs surrounded by black volcanic lava fields.',
        vibeTag: 'Spiritual & Wellness'
      },
      {
        name: 'Reynisfjara Black Sand Beach & Basalt Columns',
        locationName: 'Vik, South Coast, Iceland',
        category: 'nature',
        lat: 63.4044,
        lng: -19.0494,
        durationMinutes: 90,
        timeOfDay: 'afternoon',
        photoUrl: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=800&q=80',
        description: 'Haunting black volcanic sand beach with towering basalt sea stacks and roaring surf.',
        vibeTag: 'Connect with Nature'
      },
      {
        name: 'Gullfoss Golden Waterfall & Geysir (Golden Circle)',
        locationName: 'Haukadalur, Iceland',
        category: 'nature',
        lat: 64.3271,
        lng: -20.1199,
        durationMinutes: 150,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80',
        description: 'Massive double-tiered glacial waterfall plunging into a rugged river canyon.',
        vibeTag: 'Connect with Nature'
      }
    ]
  },

  'machu picchu': {
    name: 'Machu Picchu & Cusco',
    country: 'Peru',
    center: [-13.1631, -72.5450],
    coverImage: 'https://images.unsplash.com/photo-1526392060635-9d6019884377?auto=format&fit=crop&w=1600&q=80',
    tagline: 'Mystical Incan citadel in the cloud forest & Andean mountain peaks',
    recommendedVibes: ['Adventure & Thrills', 'History & Culture', 'Connect with Nature'],
    pois: [
      {
        name: 'Machu Picchu Lost Incan Citadel Sanctuary',
        locationName: 'Urubamba Province, Cusco',
        category: 'culture',
        lat: -13.1631,
        lng: -72.5450,
        durationMinutes: 240,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1526392060635-9d6019884377?auto=format&fit=crop&w=800&q=80',
        description: '15th-century Incan agricultural terraces and stone temples nestled high in Andean mist.',
        vibeTag: 'History & Culture'
      },
      {
        name: 'Plaza de Armas Cusco & San Pedro Artisan Market',
        locationName: 'Historic Centre, Cusco',
        category: 'culture',
        lat: -13.5167,
        lng: -71.9788,
        durationMinutes: 120,
        timeOfDay: 'afternoon',
        photoUrl: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=800&q=80',
        description: 'Colonial stone cathedrals built on Incan palace foundations with alpaca wool stalls.',
        vibeTag: 'Hidden Gems'
      }
    ]
  },

  'rio de janeiro': {
    name: 'Rio de Janeiro',
    country: 'Brazil',
    center: [-22.9068, -43.1729],
    coverImage: 'https://images.unsplash.com/photo-1483729558449-99ef09a8c325?auto=format&fit=crop&w=1600&q=80',
    tagline: 'Christ the Redeemer, Copacabana rhythms & dramatic granite peaks',
    recommendedVibes: ['Social & Nightlife', 'Connect with Nature', 'Food & Culinary', 'Beach & Coastal'],
    pois: [
      {
        name: 'Christ the Redeemer & Corcovado Mountain Train',
        locationName: 'Tijuca National Park, Rio de Janeiro',
        category: 'sightseeing',
        lat: -22.9519,
        lng: -43.2105,
        durationMinutes: 150,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1483729558449-99ef09a8c325?auto=format&fit=crop&w=800&q=80',
        description: '38-meter Art Deco statue of Jesus overlooking Guanabara Bay and Sugarloaf Mountain.',
        vibeTag: 'History & Culture'
      },
      {
        name: 'Sugarloaf Mountain (Pão de Açúcar) Cable Car',
        locationName: 'Urca, Rio de Janeiro',
        category: 'sightseeing',
        lat: -22.9492,
        lng: -43.1545,
        durationMinutes: 120,
        timeOfDay: 'evening',
        photoUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
        description: 'Glass-walled cable car ascending 396m for the ultimate Rio sunset panorama.',
        vibeTag: 'Beach & Coastal'
      },
      {
        name: 'Copacabana & Ipanema Beach Promenade',
        locationName: 'South Zone, Rio de Janeiro',
        category: 'nature',
        lat: -22.9711,
        lng: -43.1822,
        durationMinutes: 120,
        timeOfDay: 'afternoon',
        photoUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
        description: 'Famous wave-pattern mosaic boardwalk with fresh coconut water and caipirinhas.',
        vibeTag: 'Social & Nightlife'
      }
    ]
  },

  // ==========================================
  // INDIA
  // ==========================================
  'pune': {
    name: 'Pune',
    country: 'India',
    center: [18.5204, 73.8567],
    coverImage: 'https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=1600&q=80',
    tagline: 'Cultural capital of Maharashtra, historic Peshwa forts, lush hill lookouts & buzzing cafes',
    recommendedVibes: ['History & Culture', 'Food & Culinary', 'Connect with Nature', 'Hidden Gems'],
    pois: [
      {
        name: 'Shaniwar Wada Palace & Fort Gates',
        locationName: 'Shaniwar Peth, Pune',
        category: 'culture',
        lat: 18.5196,
        lng: 73.8554,
        durationMinutes: 90,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=800&q=80',
        description: '18th-century fortified seat of the Peshwa rulers featuring monumental Delhi Gate and courtyards.',
        vibeTag: 'History & Culture'
      },
      {
        name: 'Aga Khan Palace & Gandhi Memorial',
        locationName: 'Nagar Road, Kalyani Nagar, Pune',
        category: 'culture',
        lat: 18.5529,
        lng: 73.9015,
        durationMinutes: 90,
        timeOfDay: 'afternoon',
        photoUrl: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=800&q=80',
        description: 'Majestic Italian arches and serene landscaped lawns where Mahatma Gandhi was interned.',
        vibeTag: 'History & Culture'
      },
      {
        name: 'Sinhagad Fort & Cloud Panorama Hike',
        locationName: 'Sinhagad Ghat, Pune',
        category: 'adventure',
        lat: 18.3663,
        lng: 73.7558,
        durationMinutes: 180,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80',
        description: 'Historic hilltop fortress perched at 1,312 meters with breathtaking Sahyadri valley views and authentic Kanda Bhajji.',
        vibeTag: 'Adventure & Thrills'
      },
      {
        name: 'Vetal Tekdi Sunset & Nature Trail',
        locationName: 'Kothrud / Senapati Bapat Road, Pune',
        category: 'nature',
        lat: 18.5283,
        lng: 73.8186,
        durationMinutes: 90,
        timeOfDay: 'evening',
        photoUrl: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=800&q=80',
        description: 'Highest natural point within Pune city limits offering panoramic golden-hour city vistas.',
        vibeTag: 'Connect with Nature'
      },
      {
        name: 'Dagdusheth Halwai Ganpati Temple',
        locationName: 'Budhwar Peth, Pune',
        category: 'culture',
        lat: 18.5165,
        lng: 73.8561,
        durationMinutes: 60,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=800&q=80',
        description: 'One of the most revered and ornate temples in Western India, celebrated for its golden idol.',
        vibeTag: 'Spiritual & Wellness'
      },
      {
        name: 'Koregaon Park & FC Road Cafe Trail',
        locationName: 'Koregaon Park / FC Road, Pune',
        category: 'food',
        lat: 18.5362,
        lng: 73.894,
        durationMinutes: 120,
        timeOfDay: 'evening',
        photoUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
        description: 'Leafy avenues filled with artisanal bakeries, German Bakeries, rooftop craft breweries and street food.',
        vibeTag: 'Food & Culinary'
      }
    ]
  },
  'mumbai': {
    name: 'Mumbai',
    country: 'India',
    center: [18.922, 72.8347],
    coverImage: 'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?auto=format&fit=crop&w=1600&q=80',
    tagline: 'City of dreams, Gateway of India, sea-breeze promenades & Bollywood energy',
    recommendedVibes: ['History & Culture', 'Food & Culinary', 'Social & Nightlife'],
    pois: [
      {
        name: 'Gateway of India & Taj Mahal Palace Walk',
        locationName: 'Colaba, Mumbai',
        category: 'sightseeing',
        lat: 18.922,
        lng: 72.8347,
        durationMinutes: 90,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?auto=format&fit=crop&w=800&q=80',
        description: 'Iconic 26m basalt arch monument overlooking the Arabian Sea, built in 1924.',
        vibeTag: 'History & Culture'
      },
      {
        name: 'Marine Drive Queens Necklace Sunset',
        locationName: 'Netaji Subhash Chandra Bose Road, Mumbai',
        category: 'sightseeing',
        lat: 18.9432,
        lng: 72.823,
        durationMinutes: 90,
        timeOfDay: 'evening',
        photoUrl: 'https://images.unsplash.com/photo-1566552881560-0be86c53e14f?auto=format&fit=crop&w=800&q=80',
        description: '3.6km coastal promenade curving along Back Bay, famous for dazzling night views and Chowpatty street eats.',
        vibeTag: 'Social & Nightlife'
      },
      {
        name: 'Elephanta Island Rock-Cut Caves Boat Trip',
        locationName: 'Elephanta Island, Mumbai Harbour',
        category: 'culture',
        lat: 18.9633,
        lng: 72.9315,
        durationMinutes: 210,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=800&q=80',
        description: 'UNESCO World Heritage site featuring colossal 6th-century Trimurti Shiva sculpture carved in basalt rock.',
        vibeTag: 'History & Culture'
      },
      {
        name: 'Bandra Bandstand, Fort & Street Murals',
        locationName: 'Bandra West, Mumbai',
        category: 'food',
        lat: 19.0436,
        lng: 72.8193,
        durationMinutes: 120,
        timeOfDay: 'afternoon',
        photoUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
        description: 'Chic seaside neighborhood with Castella de Aguada fort ruins, celebrity homes, and vintage Portuguese villas.',
        vibeTag: 'Food & Culinary'
      }
    ]
  },
  'goa': {
    name: 'Goa',
    country: 'India',
    center: [15.2993, 74.124],
    coverImage: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=1600&q=80',
    tagline: 'Sun-drenched golden beaches, Portuguese heritage chapels & lively beach shacks',
    recommendedVibes: ['Beach & Coastal', 'Social & Nightlife', 'Connect with Nature'],
    pois: [
      {
        name: 'Anjuna Beach & Sunset Flea Market',
        locationName: 'North Goa',
        category: 'nature',
        lat: 15.5833,
        lng: 73.7417,
        durationMinutes: 180,
        timeOfDay: 'evening',
        photoUrl: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=800&q=80',
        description: 'Iconic red laterite cliffs, swaying palms, chilled beach shacks and live sunset music.',
        vibeTag: 'Beach & Coastal'
      },
      {
        name: 'Fort Aguada & 19th-Century Lighthouse',
        locationName: 'Sinquerim, Candolim, Goa',
        category: 'sightseeing',
        lat: 15.4925,
        lng: 73.7736,
        durationMinutes: 120,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
        description: '17th-century Portuguese fortress overlooking the Mandovi River and Arabian Sea.',
        vibeTag: 'History & Culture'
      },
      {
        name: 'Basilica of Bom Jesus & Old Goa Churches',
        locationName: 'Old Goa, Panaji',
        category: 'culture',
        lat: 15.5009,
        lng: 73.9116,
        durationMinutes: 90,
        timeOfDay: 'afternoon',
        photoUrl: 'https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=800&q=80',
        description: 'UNESCO Baroque basilica holding the sacred relics of St. Francis Xavier.',
        vibeTag: 'History & Culture'
      }
    ]
  },
  'delhi': {
    name: 'Delhi',
    country: 'India',
    center: [28.6139, 77.209],
    coverImage: 'https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=1600&q=80',
    tagline: 'Historic Mughal monuments, lush Mughal gardens & rich culinary heritage',
    recommendedVibes: ['History & Culture', 'Food & Culinary', 'Hidden Gems'],
    pois: [
      {
        name: 'Qutub Minar Complex & Iron Pillar',
        locationName: 'Mehrauli, New Delhi',
        category: 'culture',
        lat: 28.5245,
        lng: 77.1855,
        durationMinutes: 120,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=800&q=80',
        description: '73-meter fluted red sandstone minaret dating back to 1192 with intricate calligraphic carvings.',
        vibeTag: 'History & Culture'
      },
      {
        name: 'Humayuns Tomb Gardens',
        locationName: 'Nizamuddin East, New Delhi',
        category: 'culture',
        lat: 28.5933,
        lng: 77.2507,
        durationMinutes: 90,
        timeOfDay: 'afternoon',
        photoUrl: 'https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=800&q=80',
        description: 'UNESCO World Heritage red sandstone garden tomb that inspired the Taj Mahal architecture.',
        vibeTag: 'History & Culture'
      },
      {
        name: 'Chandni Chowk Old Delhi Street Food Walk',
        locationName: 'Old Delhi',
        category: 'food',
        lat: 28.6506,
        lng: 77.2303,
        durationMinutes: 150,
        timeOfDay: 'evening',
        photoUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
        description: 'Centuries-old bustling food street famous for Paranthe Wali Gali, jalebis, and savory chaats.',
        vibeTag: 'Food & Culinary'
      }
    ]
  },

  // ==========================================
  // VIETNAM
  // ==========================================
  'da nang': {
    name: 'Da Nang',
    country: 'Vietnam',
    center: [16.0544, 108.2022],
    coverImage: 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=1600&q=80',
    tagline: 'Iconic Dragon Bridge, golden sandy coastline & marble mountain sanctuaries',
    recommendedVibes: ['Beach & Coastal', 'History & Culture', 'Food & Culinary', 'Connect with Nature'],
    pois: [
      {
        name: 'Golden Bridge & Sun World Ba Na Hills',
        locationName: 'Hoa Vang, Da Nang',
        category: 'sightseeing',
        lat: 15.9952,
        lng: 107.9965,
        durationMinutes: 240,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1569154941061-e231b4725ef1?auto=format&fit=crop&w=800&q=80',
        description: 'World-famous pedestrian bridge held aloft by two colossal stone hands amidst misty mountain peaks.',
        vibeTag: 'Iconic Landmark'
      },
      {
        name: 'Dragon Bridge (Cầu Rồng)',
        locationName: 'Hai Chau, Da Nang',
        category: 'sightseeing',
        lat: 16.0612,
        lng: 108.2272,
        durationMinutes: 90,
        timeOfDay: 'evening',
        photoUrl: 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=800&q=80',
        description: 'Architectural marvel over the Han River that breathes real fire and spouts water on weekend nights.',
        vibeTag: 'Iconic Landmark'
      },
      {
        name: 'Marble Mountains (Ngũ Hành Sơn)',
        locationName: 'Ngu Hanh Son, Da Nang',
        category: 'culture',
        lat: 16.0042,
        lng: 108.2635,
        durationMinutes: 150,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&w=800&q=80',
        description: 'Cluster of 5 limestone peaks housing sacred Buddhist sanctuaries, hidden caves, and panoramic viewpoints.',
        vibeTag: 'History & Culture'
      },
      {
        name: 'Lady Buddha & Linh Ung Pagoda',
        locationName: 'Son Tra Peninsula, Da Nang',
        category: 'culture',
        lat: 16.1004,
        lng: 108.2774,
        durationMinutes: 120,
        timeOfDay: 'afternoon',
        photoUrl: 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=800&q=80',
        description: 'Towering 67-meter white marble statue of the Goddess of Mercy overlooking the sparkling East Sea.',
        vibeTag: 'Spiritual & Wellness'
      },
      {
        name: 'My Khe Beach & Coastal Promenade',
        locationName: 'Son Tra, Da Nang',
        category: 'nature',
        lat: 16.0593,
        lng: 108.2467,
        durationMinutes: 120,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
        description: 'Stunning stretch of white sand beach with warm azure waters, beachfront coconut cafes and sunrise vistas.',
        vibeTag: 'Beach & Coastal'
      },
      {
        name: 'Han Market & Da Nang Street Food Stalls',
        locationName: 'Hai Chau, Da Nang',
        category: 'food',
        lat: 16.0682,
        lng: 108.2241,
        durationMinutes: 90,
        timeOfDay: 'evening',
        photoUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
        description: 'Famous historic trading market packed with Mi Quang turmeric noodles, crispy Banh Xeo, and local treats.',
        vibeTag: 'Food & Culinary'
      }
    ]
  },

  'hanoi': {
    name: 'Hanoi',
    country: 'Vietnam',
    center: [21.0285, 105.8542],
    coverImage: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=1600&q=80',
    tagline: 'French-colonial architecture, emerald lakes & legendary egg coffee cafes',
    recommendedVibes: ['History & Culture', 'Food & Culinary', 'Hidden Gems'],
    pois: [
      {
        name: 'Hoan Kiem Lake & Ngoc Son Temple',
        locationName: 'Hoan Kiem, Hanoi',
        category: 'sightseeing',
        lat: 21.0287,
        lng: 105.8524,
        durationMinutes: 90,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=800&q=80',
        description: 'The poetic heart of Hanoi featuring the iconic red Huc Bridge and Turtle Tower in the center of the lake.',
        vibeTag: 'Iconic Landmark'
      },
      {
        name: 'Hanoi Old Quarter & Ta Hien Beer Street',
        locationName: 'Old Quarter, Hanoi',
        category: 'culture',
        lat: 21.0341,
        lng: 105.8504,
        durationMinutes: 150,
        timeOfDay: 'evening',
        photoUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
        description: 'Labyrinth of 36 ancient guild streets famous for egg coffee, sizzling bun cha, and buzzing evening street life.',
        vibeTag: 'Food & Culinary'
      },
      {
        name: 'Temple of Literature (Văn Miếu)',
        locationName: 'Dong Da, Hanoi',
        category: 'culture',
        lat: 21.0293,
        lng: 105.8361,
        durationMinutes: 120,
        timeOfDay: 'afternoon',
        photoUrl: 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=800&q=80',
        description: 'Vietnam’s first national university founded in 1070 with courtyards, turtle steles, and Confucian architecture.',
        vibeTag: 'History & Culture'
      },
      {
        name: 'Tran Quoc Pagoda & West Lake',
        locationName: 'Tay Ho, Hanoi',
        category: 'culture',
        lat: 21.0478,
        lng: 105.8368,
        durationMinutes: 90,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1545569341-9eb8b30979d9?auto=format&fit=crop&w=800&q=80',
        description: 'Hanoi’s oldest Buddhist temple perched on a serene islet on the shores of West Lake.',
        vibeTag: 'Spiritual & Wellness'
      }
    ]
  },

  'hoi an': {
    name: 'Hoi An',
    country: 'Vietnam',
    center: [15.8801, 108.3380],
    coverImage: 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=1600&q=80',
    tagline: 'UNESCO lantern town, Japanese bridges & riverside silk tailors',
    recommendedVibes: ['History & Culture', 'Food & Culinary', 'Romantic Escapes'],
    pois: [
      {
        name: 'Hoi An Ancient Town & Lantern Night Market',
        locationName: 'Minh An, Hoi An',
        category: 'sightseeing',
        lat: 15.8778,
        lng: 108.3283,
        durationMinutes: 180,
        timeOfDay: 'evening',
        photoUrl: 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=800&q=80',
        description: 'Atmospheric UNESCO-listed port town illuminated by thousands of colorful silk lanterns along Thu Bon River.',
        vibeTag: 'Iconic Landmark'
      },
      {
        name: 'Japanese Covered Bridge (Chùa Cầu)',
        locationName: 'Old Town, Hoi An',
        category: 'culture',
        lat: 15.8771,
        lng: 108.3259,
        durationMinutes: 60,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=800&q=80',
        description: 'Historic 16th-century arched footbridge featuring intricate wood carvings and a small Shinto-Buddhist temple.',
        vibeTag: 'History & Culture'
      },
      {
        name: 'Cam Thanh Coconut Forest Basket Boat Ride',
        locationName: 'Cam Thanh, Hoi An',
        category: 'adventure',
        lat: 15.8789,
        lng: 108.3712,
        durationMinutes: 120,
        timeOfDay: 'afternoon',
        photoUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
        description: 'Glide through emerald water coconut groves on traditional Vietnamese round bamboo coracle boats.',
        vibeTag: 'Adventure & Thrills'
      }
    ]
  },

  'phuket': {
    name: 'Phuket',
    country: 'Thailand',
    center: [7.8804, 98.3923],
    coverImage: 'https://images.unsplash.com/photo-1589394815804-964ed0be2eb5?auto=format&fit=crop&w=1600&q=80',
    tagline: 'Pristine Andaman beaches, Big Buddha hilltop & vibrant Old Town streets',
    recommendedVibes: ['Beach & Coastal', 'Social & Nightlife', 'History & Culture'],
    pois: [
      {
        name: 'The Big Buddha Phuket (Phra Phutta Ming Mongkol)',
        locationName: 'Karon, Phuket',
        category: 'culture',
        lat: 7.8276,
        lng: 98.3129,
        durationMinutes: 120,
        timeOfDay: 'morning',
        photoUrl: 'https://images.unsplash.com/photo-1589394815804-964ed0be2eb5?auto=format&fit=crop&w=800&q=80',
        description: 'Colossal 45-meter white marble Buddha sitting atop Nakkerd Hill with 360-degree panoramic island views.',
        vibeTag: 'Iconic Landmark'
      },
      {
        name: 'Wat Chalong (Chaithararam Temple)',
        locationName: 'Chalong, Phuket',
        category: 'culture',
        lat: 7.8467,
        lng: 98.3372,
        durationMinutes: 90,
        timeOfDay: 'afternoon',
        photoUrl: 'https://images.unsplash.com/photo-1528181304800-259b08848526?auto=format&fit=crop&w=800&q=80',
        description: 'Phuket’s largest and most revered Buddhist temple complex featuring golden pagodas and sacred relics.',
        vibeTag: 'History & Culture'
      },
      {
        name: 'Old Phuket Town & Thalang Road',
        locationName: 'Mueang Phuket, Phuket',
        category: 'culture',
        lat: 7.8858,
        lng: 98.3887,
        durationMinutes: 120,
        timeOfDay: 'evening',
        photoUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
        description: 'Charming Sino-Portuguese shophouses filled with quirky boutique cafes, street art murals, and night markets.',
        vibeTag: 'Food & Culinary'
      },
      {
        name: 'Promthep Cape Sunset Viewpoint',
        locationName: 'Rawai, Phuket',
        category: 'nature',
        lat: 7.7639,
        lng: 98.3053,
        durationMinutes: 90,
        timeOfDay: 'evening',
        photoUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
        description: 'Phuket’s southernmost headland famous for legendary golden sunsets dipping into the Andaman Sea.',
        vibeTag: 'Connect with Nature'
      }
    ]
  }
};

export const POPULAR_DESTINATION_SUGGESTIONS = [
  { name: 'Kyoto', country: 'Japan', query: 'kyoto', img: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=600&q=80' },
  { name: 'Tokyo', country: 'Japan', query: 'tokyo', img: 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&w=600&q=80' },
  { name: 'Pune', country: 'India', query: 'pune', img: 'https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=600&q=80' },
  { name: 'Amalfi Coast', country: 'Italy', query: 'amalfi coast', img: 'https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=600&q=80' },
  { name: 'Rome', country: 'Italy', query: 'rome', img: 'https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=600&q=80' },
  { name: 'Paris', country: 'France', query: 'paris', img: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=600&q=80' },
  { name: 'Bali', country: 'Indonesia', query: 'bali', img: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=600&q=80' },
  { name: 'Goa', country: 'India', query: 'goa', img: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=600&q=80' },
  { name: 'Santorini', country: 'Greece', query: 'santorini', img: 'https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?auto=format&fit=crop&w=600&q=80' },
  { name: 'Swiss Alps', country: 'Switzerland', query: 'swiss alps', img: 'https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&w=600&q=80' },
  { name: 'Barcelona', country: 'Spain', query: 'barcelona', img: 'https://images.unsplash.com/photo-1583422409516-2895a77efded?auto=format&fit=crop&w=600&q=80' },
  { name: 'New York City', country: 'USA', query: 'new york', img: 'https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?auto=format&fit=crop&w=600&q=80' },
  { name: 'Dubai', country: 'UAE', query: 'dubai', img: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=600&q=80' },
  { name: 'London', country: 'UK', query: 'london', img: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=600&q=80' },
  { name: 'Bangkok', country: 'Thailand', query: 'bangkok', img: 'https://images.unsplash.com/photo-1508009603885-50cf7c579365?auto=format&fit=crop&w=600&q=80' },
  { name: 'Sydney', country: 'Australia', query: 'sydney', img: 'https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?auto=format&fit=crop&w=600&q=80' },
  { name: 'Reykjavik', country: 'Iceland', query: 'reykjavik', img: 'https://images.unsplash.com/photo-1504893524553-b855bce32c67?auto=format&fit=crop&w=600&q=80' },
  { name: 'Cairo', country: 'Egypt', query: 'cairo', img: 'https://images.unsplash.com/photo-1503177119275-0aa32b3a9368?auto=format&fit=crop&w=600&q=80' }
];

export const ABSTRACT_TRAVEL_PLACEHOLDERS = [
  // 3D MINIATURE WORLDS & SURREAL TRAVEL CONCEPTS
  { id: 'min-1', title: 'Miniature Tropical Island in Suitcase', url: '/assets/placeholders/creative_suitcase_island.png', category: 'sightseeing' },
  { id: 'min-2', title: 'Miniature Alpine Mountain Lake in Backpack', url: '/assets/placeholders/creative_miniature_backpack.jpg', category: 'adventure' },

  // WHIMSICAL & FLAT ART TRAVEL POSTERS & WANDERLUST ROAD TRIPS
  { id: 'ill-1', title: 'Winding Nature Trail & Directional Signpost', url: '/assets/placeholders/creative_trail_sign.png', category: 'nature' },
  { id: 'ill-2', title: 'Hiker on Golden Hill Trail', url: '/assets/placeholders/creative_hill_hiker.png', category: 'adventure' },
  { id: 'ill-3', title: 'Retro Camper Van Mountain Highway', url: '/assets/placeholders/creative_camper_van.png', category: 'sightseeing' },
  { id: 'ill-4', title: 'Coastal Camper Van Cliff Sunset', url: '/assets/placeholders/creative_coastal_camper.jpg', category: 'nature' },
  { id: 'ill-5', title: 'Joyful Desert Highway Open Road', url: '/assets/placeholders/creative_roadtrip_joy.png', category: 'adventure' },
  { id: 'ill-6', title: 'Sunset Coastal Hill Road & Camper Van Top', url: '/assets/placeholders/creative_coastal_sunset_van.png', category: 'nature' },

  // BAUHAUS GEOMETRIC ABSTRACT ART (Bespoke Designer Travel Series)
  { id: 'abs-1', title: 'Traveler with Binoculars & Geometric Arcs', url: '/assets/placeholders/abstract_binoculars.png', category: 'sightseeing' },
  { id: 'abs-2', title: 'Vintage Camera Explorer & Bauhaus Shapes', url: '/assets/placeholders/abstract_camera.jpg', category: 'culture' },
  { id: 'abs-3', title: 'Mountain Hiking Backpacker & Sun Arcs', url: '/assets/placeholders/abstract_hiking.jpg', category: 'adventure' },
  { id: 'abs-4', title: 'Cafe Morning Coffee & Croissant Lifestyle', url: '/assets/placeholders/abstract_cafe.jpg', category: 'food' },
  { id: 'abs-5', title: 'Wanderlust Rolling Luggage & Flight Paths', url: '/assets/placeholders/abstract_suitcase.jpg', category: 'sightseeing' },
  { id: 'abs-6', title: 'Beach Lounger Sunset & Ocean Waves', url: '/assets/placeholders/abstract_sunset.jpg', category: 'nature' },

  // NATURE & SCENERY (Lush canopies, mirror lakes, golden coasts, valley mists, desert dunes)
  { id: 'nat-1', title: 'Misty Pine Forest Canopy & Sun Rays', url: 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=800&q=80', category: 'nature' },
  { id: 'nat-2', title: 'Serene Mountain Mirror Lake Reflection', url: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80', category: 'nature' },
  { id: 'nat-3', title: 'Golden Hour Ocean Waves & Shoreline', url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80', category: 'nature' },
  { id: 'nat-4', title: 'Palm Tree Silhouettes at Sunset Glow', url: 'https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?auto=format&fit=crop&w=800&q=80', category: 'nature' },
  { id: 'nat-5', title: 'Lush Green Valley & Morning Clouds', url: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=800&q=80', category: 'nature' },
  { id: 'nat-6', title: 'Golden Desert Dunes in Evening Light', url: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=800&q=80', category: 'nature' },

  // CULTURE & HERITAGE (Historic lantern alleys, pottery, books, vintage artifacts)
  { id: 'cul-1', title: 'Lantern-Lit Cobblestone Historic Alley', url: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80', category: 'culture' },
  { id: 'cul-2', title: 'Vintage Leather Journal & Antique Compass', url: 'https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?auto=format&fit=crop&w=800&q=80', category: 'culture' },
  { id: 'cul-3', title: 'Retro 35mm Film Camera & Postcards', url: 'https://images.unsplash.com/photo-1512790182412-b19e6d62bc39?auto=format&fit=crop&w=800&q=80', category: 'culture' },
  { id: 'cul-4', title: 'Handmade Artisan Ceramics & Clay Pots', url: 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=800&q=80', category: 'culture' },
  { id: 'cul-5', title: 'Rustic Wooden Doorway with Green Ivy', url: 'https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=800&q=80', category: 'culture' },
  { id: 'cul-6', title: 'Polaroids & Memories on Traveler Desk', url: 'https://images.unsplash.com/photo-1516962215378-7fa2e137ae93?auto=format&fit=crop&w=800&q=80', category: 'culture' },

  // FOOD & CULINARY (Artisanal cafes, local dishes, morning pastries, coffee)
  { id: 'food-1', title: 'Morning Espresso & Fresh Butter Croissant', url: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=800&q=80', category: 'food' },
  { id: 'food-2', title: 'Artisanal Sourdough Bread & Extra Virgin Olive Oil', url: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80', category: 'food' },
  { id: 'food-3', title: 'Tropical Smoothie Bowl with Coconut & Dragonfruit', url: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80', category: 'food' },
  { id: 'food-4', title: 'Sizzling Gourmet Skewers over Charcoal Grill', url: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=800&q=80', category: 'food' },
  { id: 'food-5', title: 'Specialty Pour-Over Coffee by Cafe Window', url: 'https://images.unsplash.com/photo-1517842645767-c639042777db?auto=format&fit=crop&w=800&q=80', category: 'food' },
  { id: 'food-6', title: 'Vibrant Market Display of Fresh Organic Citrus & Berries', url: 'https://images.unsplash.com/photo-1488459716781-31db52582fe9?auto=format&fit=crop&w=800&q=80', category: 'food' },

  // SIGHTSEEING & CITY WALKS (Vintage bikes, maps, viewpoints, train windows)
  { id: 'sight-1', title: 'Vintage City Bicycle by Sunlit Rustic Wall', url: 'https://images.unsplash.com/photo-1485965120184-e220f721d03e?auto=format&fit=crop&w=800&q=80', category: 'sightseeing' },
  { id: 'sight-2', title: 'Travel Flatlay with Passport, Sunglasses & Map', url: 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=800&q=80', category: 'sightseeing' },
  { id: 'sight-3', title: 'Scenic Train Journey Window at Golden Hour', url: 'https://images.unsplash.com/photo-1474487548417-781cb71495f3?auto=format&fit=crop&w=800&q=80', category: 'sightseeing' },
  { id: 'sight-4', title: 'Terracotta Rooftops Glowing in Sunset Light', url: 'https://images.unsplash.com/photo-1509840841025-9088ba78a826?auto=format&fit=crop&w=800&q=80', category: 'sightseeing' },
  { id: 'sight-5', title: 'Airplane Wing Soaring over Cloud Horizon', url: 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=800&q=80', category: 'sightseeing' },
  { id: 'sight-6', title: 'Binoculars & Topographical Exploration Map', url: 'https://images.unsplash.com/photo-1527631746610-bca00a040d60?auto=format&fit=crop&w=800&q=80', category: 'sightseeing' },

  // ADVENTURE & OUTDOORS (Hiking, trails, mountain passes, campfires)
  { id: 'adv-1', title: 'Backpacker Overlooking Mountain Ridgeline', url: 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=800&q=80', category: 'adventure' },
  { id: 'adv-2', title: 'Hiking Boots & Backpack on Forest Trail', url: 'https://images.unsplash.com/photo-1501555088652-021faa106b9b?auto=format&fit=crop&w=800&q=80', category: 'adventure' },
  { id: 'adv-3', title: 'Scenic Winding Mountain Pass Highway', url: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=800&q=80', category: 'adventure' },
  { id: 'adv-4', title: 'Campfire Glow & Illuminated Tent under Stars', url: 'https://images.unsplash.com/photo-1510312305653-8ed496efae75?auto=format&fit=crop&w=800&q=80', category: 'adventure' },
  { id: 'adv-5', title: 'Surfboard Resting on Coastal Sand Dune', url: 'https://images.unsplash.com/photo-1502680390469-be75c86b636f?auto=format&fit=crop&w=800&q=80', category: 'adventure' },

  // WELLNESS & SPAS (Zen gardens, herbal tea, calm sanctuary, yoga)
  { id: 'well-1', title: 'Zen Sanctuary Garden with Stepping Stones', url: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80', category: 'wellness' },
  { id: 'well-2', title: 'Steaming Herbal Tea Pot & Ceramic Cup', url: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=800&q=80', category: 'wellness' },
  { id: 'well-3', title: 'Candlelit Serene Spa Bath & Stone Fountain', url: 'https://images.unsplash.com/photo-1515377905703-c4788e51af15?auto=format&fit=crop&w=800&q=80', category: 'wellness' },
  { id: 'well-4', title: 'Floating Frangipani Blossoms in Calm Water', url: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80', category: 'wellness' },
  { id: 'well-5', title: 'Morning Yoga Mat Facing Golden Sunrise Horizon', url: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=800&q=80', category: 'wellness' },

  // STAYS & ACCOMMODATIONS (Boutique suites, balcony views, cozy cabins)
  { id: 'stay-1', title: 'Sunlit Boutique Hotel Suite with Crisp Linens', url: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80', category: 'stay' },
  { id: 'stay-2', title: 'Balcony Terrace Overlooking Scenic Panorama', url: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80', category: 'stay' },
  { id: 'stay-3', title: 'Cozy Timber Cabin with Warm Fireplace Glow', url: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=800&q=80', category: 'stay' },
  { id: 'stay-4', title: 'Vintage Leather Suitcase with Brass Buckles', url: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=800&q=80', category: 'stay' },

  // SHOPPING & LOCAL MARKETS
  { id: 'shop-1', title: 'Handmade Woven Artisan Bags in Boutique Shop', url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80', category: 'shopping' },
  { id: 'shop-2', title: 'Artisan Craft Market Stalls under Canvas Canopies', url: 'https://images.unsplash.com/photo-1533900298318-6b8da08a523e?auto=format&fit=crop&w=800&q=80', category: 'shopping' }
];

export const EXCITING_PLACE_PLACEHOLDERS = ABSTRACT_TRAVEL_PLACEHOLDERS;

export function getRandomPlacePhoto(seed?: string, category?: string): string {
  if (category) {
    const matching = EXCITING_PLACE_PLACEHOLDERS.filter(p => p.category === category);
    if (matching.length > 0) {
      if (seed) {
        let hash = 0;
        for (let i = 0; i < seed.length; i++) hash = (hash << 5) - hash + seed.charCodeAt(i);
        const index = Math.abs(hash) % matching.length;
        return matching[index].url;
      }
      return matching[Math.floor(Math.random() * matching.length)].url;
    }
  }

  if (seed) {
    let hash = 0;
    for (let i = 0; i < seed.length; i++) hash = (hash << 5) - hash + seed.charCodeAt(i);
    const index = Math.abs(hash) % EXCITING_PLACE_PLACEHOLDERS.length;
    return EXCITING_PLACE_PLACEHOLDERS[index].url;
  }

  return EXCITING_PLACE_PLACEHOLDERS[Math.floor(Math.random() * EXCITING_PLACE_PLACEHOLDERS.length)].url;
}

export function getFamousNearbyPlaces(destination: string, _centerCoords?: [number, number]): CuratedPOI[] {
  if (!destination) return [];
  const curated = getCuratedDestination(destination);
  if (curated && curated.pois && curated.pois.length > 0) {
    return curated.pois;
  }
  return [];
}

export const VIBE_OPTIONS = [
  { id: 'coastal', label: 'Beach & Coastal', icon: '🏖️', desc: 'Sun-kissed beaches, coastal walks & seaside spots' },
  { id: 'nature', label: 'Connect with Nature', icon: '🌿', desc: 'Lush parks, waterfalls, hikes & coastal views' },
  { id: 'spiritual', label: 'Spiritual & Wellness', icon: '🧘', desc: 'Ancient temples, sanctuaries, yoga & spas' },
  { id: 'adventure', label: 'Adventure & Thrills', icon: '🏄', desc: 'Hikes, watersports, viewpoints & trails' },
  { id: 'foodie', label: 'Food & Culinary', icon: '🍷', desc: 'Local street food, wine tastings & top dinners' },
  { id: 'culture', label: 'History & Culture', icon: '🏛️', desc: 'Museums, historic alleys & landmarks' },
  { id: 'hidden_gems', label: 'Hidden Gems', icon: '💎', desc: 'Offbeat corners, local favorites, artisan spots' },
  { id: 'nightlife', label: 'Social & Nightlife', icon: '🍸', desc: 'Sunset rooftop bars, music & vibrant night walks' }
];

export function getCuratedDestination(query: string): CuratedDestination | null {
  if (!query) return null;
  const normalized = query.toLowerCase().trim();

  // 1. Check in CURATED_DESTINATIONS
  for (const [key, dest] of Object.entries(CURATED_DESTINATIONS)) {
    if (
      normalized.includes(key) ||
      key.includes(normalized) ||
      normalized.includes(dest.name.toLowerCase()) ||
      dest.name.toLowerCase().includes(normalized)
    ) {
      return {
        ...dest,
        pois: dest.pois.map((poi) => ({
          ...poi,
          photoUrl: getRandomPlacePhoto(poi.name, poi.category)
        }))
      };
    }
  }

  // 2. Check in GLOBAL_DESTINATIONS_CATALOG
  for (const dest of GLOBAL_DESTINATIONS_CATALOG) {
    const destName = dest.name.toLowerCase();
    const destCountry = dest.country.toLowerCase();
    if (
      normalized === destName ||
      normalized === destCountry ||
      normalized.includes(destName) ||
      destName.includes(normalized) ||
      normalized.includes(destCountry)
    ) {
      return {
        name: dest.name,
        country: dest.country,
        center: dest.coordinates,
        coverImage: dest.coverImage,
        tagline: dest.tagline,
        recommendedVibes: dest.recommendedVibes,
        pois: []
      };
    }
  }

  return null;
}

export function getDestinationCenterCoordinates(query: string): [number, number] {
  if (!query) return [48.8566, 2.3522];
  const q = query.toLowerCase().trim();

  // 1. Check CURATED_DESTINATIONS
  for (const [key, dest] of Object.entries(CURATED_DESTINATIONS)) {
    if (q.includes(key) || key.includes(q) || q.includes(dest.name.toLowerCase()) || dest.name.toLowerCase().includes(q)) {
      return dest.center;
    }
  }

  // 2. Check GLOBAL_DESTINATIONS_CATALOG
  for (const dest of GLOBAL_DESTINATIONS_CATALOG) {
    const destName = dest.name.toLowerCase();
    const destCountry = dest.country.toLowerCase();
    const destLoc = dest.locationName.toLowerCase();
    if (
      q === destName ||
      q === destCountry ||
      q.includes(destName) ||
      destName.includes(q) ||
      q.includes(destCountry) ||
      destLoc.includes(q)
    ) {
      return dest.coordinates;
    }
  }

  // 3. Known Global Fallback Coordinates Dictionary for frequent destinations
  const knownPlaces: Record<string, [number, number]> = {
    'vietnam': [14.0583, 108.2772],
    'hanoi': [21.0285, 105.8542],
    'ho chi minh': [10.8231, 106.6297],
    'saigon': [10.8231, 106.6297],
    'da nang': [16.0544, 108.2022],
    'ha long': [20.9101, 107.1839],
    'hoi an': [15.8801, 108.3380],
    'thailand': [13.7563, 100.5018],
    'bangkok': [13.7563, 100.5018],
    'phuket': [7.8804, 98.3923],
    'chiang mai': [18.7883, 98.9853],
    'krabi': [8.0863, 98.9063],
    'bali': [-8.4095, 115.1889],
    'ubud': [-8.5069, 115.2625],
    'indonesia': [-0.7893, 113.9213],
    'singapore': [1.3521, 103.8198],
    'dubai': [25.2048, 55.2708],
    'abu dhabi': [24.4539, 54.3773],
    'uae': [23.4241, 53.8478],
    'goa': [15.2993, 74.1240],
    'kerala': [10.8505, 76.2711],
    'manali': [32.2432, 77.1892],
    'ladakh': [34.1526, 77.5771],
    'leh': [34.1526, 77.5771],
    'jaipur': [26.9124, 75.7873],
    'delhi': [28.6139, 77.2090],
    'mumbai': [19.0760, 72.8777],
    'sri lanka': [7.8731, 80.7718],
    'colombo': [6.9271, 79.8612],
    'maldives': [3.2028, 73.2207],
    'malé': [4.1755, 73.5093],
    'switzerland': [46.8182, 8.2275],
    'zurich': [47.3769, 8.5417],
    'geneva': [46.2044, 6.1432],
    'lucerne': [47.0502, 8.3093],
    'interlaken': [46.6863, 7.8632],
    'zermatt': [45.9763, 7.7491],
    'italy': [41.8719, 12.5674],
    'rome': [41.9028, 12.4964],
    'venice': [45.4408, 12.3155],
    'florence': [43.7696, 11.2558],
    'milan': [45.4642, 9.1900],
    'amalfi': [40.6340, 14.6027],
    'france': [46.2276, 2.2137],
    'paris': [48.8566, 2.3522],
    'nice': [43.7102, 7.2620],
    'spain': [40.4637, -3.7492],
    'barcelona': [41.3879, 2.1699],
    'madrid': [40.4168, -3.7038],
    'seville': [37.3891, -5.9845],
    'greece': [39.0742, 21.8243],
    'athens': [37.9838, 23.7275],
    'santorini': [36.3932, 25.4615],
    'mykonos': [37.4467, 25.3289],
    'turkey': [38.9637, 35.2433],
    'istanbul': [41.0082, 28.9784],
    'cappadocia': [38.6431, 34.8289],
    'egypt': [26.8206, 30.8025],
    'cairo': [30.0444, 31.2357],
    'london': [51.5074, -0.1278],
    'uk': [55.3781, -3.4360],
    'new york': [40.7128, -74.0060],
    'usa': [37.0902, -95.7129],
    'san francisco': [37.7749, -122.4194],
    'los angeles': [34.0522, -118.2437],
    'australia': [-25.2744, 133.7751],
    'sydney': [-33.8688, 151.2093],
    'melbourne': [-37.8136, 144.9631],
    'new zealand': [-40.9006, 174.8860],
    'auckland': [-36.8485, 174.7633],
    'queenstown': [-45.0312, 168.6626]
  };

  for (const [name, coords] of Object.entries(knownPlaces)) {
    if (q.includes(name) || name.includes(q)) {
      return coords;
    }
  }

  return [48.8566, 2.3522]; // Paris default
}

// 6 Rich Luxury Trips for Showcase Profile (4 Completed with 6-7 photos/day, 2 in Draft)
export const DEMO_USER_TRIPS = [
  // 1. Amalfi Coast (Completed)
  {
    id: 'demo-trip-amalfi',
    title: 'The Ultimate Amalfi Coast Adventurer & Hidden Gems',
    destination: 'Amalfi Coast',
    country: 'Italy',
    centerCoordinates: [40.634, 14.6027] as [number, number],
    daysCount: 4,
    partyType: 'couple' as const,
    vibes: ['Beach & Coastal', 'Food & Culinary', 'Connect with Nature'],
    budget: 180000,
    coverImage: 'https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=1600&q=80',
    status: 'completed' as const,
    days: [
      {
        dayNumber: 1,
        title: 'Arrival & Positano Cliffside Impressions',
        theme: 'Cliffside vistas, pastel alleys & fresh limoncello spritz',
        activities: [
          {
            id: 'act-amalfi-1',
            name: 'Positano Cliffside Village & Spiaggia Grande',
            locationName: 'Positano, Amalfi Coast',
            category: 'sightseeing' as const,
            coordinates: [40.6281, 14.485] as [number, number],
            durationMinutes: 180,
            timeOfDay: 'morning' as const,
            notes: 'Iconic cascading pastel houses, pebbled beach, and seaside espresso bars.',
            photoUrl: 'https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=800&q=80'
          },
          {
            id: 'act-amalfi-2',
            name: 'Path of the Gods (Sentiero degli Dei)',
            locationName: 'Bomerano to Nocelle',
            category: 'adventure' as const,
            coordinates: [40.6195, 14.5028] as [number, number],
            durationMinutes: 180,
            timeOfDay: 'afternoon' as const,
            notes: 'Breathtaking coastal hiking trail perched 600 meters above the sea.',
            photoUrl: 'https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=800&q=80'
          }
        ]
      },
      {
        dayNumber: 2,
        title: 'Ravello Gardens & Terrace Infinity Dinner',
        theme: 'Classical music gardens and sunset wine tasting',
        activities: [
          {
            id: 'act-amalfi-3',
            name: 'Villa Cimbrone & Infinity Terrace',
            locationName: 'Ravello, Amalfi Coast',
            category: 'sightseeing' as const,
            coordinates: [40.6473, 14.6111] as [number, number],
            durationMinutes: 120,
            timeOfDay: 'morning' as const,
            notes: 'Statue-lined marble balcony overlooking the azure Mediterranean.',
            photoUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80'
          }
        ]
      }
    ],
    memories: [
      {
        dayNumber: 1,
        photos: [
          { id: 'mem-a1', url: 'https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=800&q=80', caption: 'Positano pastel houses at golden hour' },
          { id: 'mem-a2', url: 'https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=800&q=80', caption: 'Path of the Gods clifftop view' },
          { id: 'mem-a3', url: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80', caption: 'Fresh lemon tagliolini in Positano' },
          { id: 'mem-a4', url: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80', caption: 'Morning balcony coffee overlooking the sea' },
          { id: 'mem-a5', url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80', caption: 'Spiaggia Grande blue beach umbrellas' },
          { id: 'mem-a6', url: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=800&q=80', caption: 'Cobblestone alleyway with bougainvillea' },
          { id: 'mem-a7', url: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80', caption: 'Ice-cold artisanal limoncello spritz' }
        ],
        highlightStory: 'Standing on the cliffside terrace with a fresh limoncello spritz watching the yachts drift in the twilight.',
        moodEmoji: '🥰'
      },
      {
        dayNumber: 2,
        photos: [
          { id: 'mem-a8', url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80', caption: 'Infinity Terrace overlooking the blue sea' },
          { id: 'mem-a9', url: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80', caption: 'Villa Cimbrone classical rose garden' },
          { id: 'mem-a10', url: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=800&q=80', caption: 'Ravello piazza espresso and pastries' },
          { id: 'mem-a11', url: 'https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=800&q=80', caption: 'Ancient stone archway in Ravello' },
          { id: 'mem-a12', url: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80', caption: 'Candlelit terrace dining with Campanian wine' },
          { id: 'mem-a13', url: 'https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=800&q=80', caption: 'Cliffside sunset over the bay of Salerno' },
          { id: 'mem-a14', url: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80', caption: 'Peaceful afternoon listening to piano' }
        ],
        highlightStory: 'Classical piano music echoing through the historic rose gardens of Villa Cimbrone.',
        moodEmoji: '✨'
      }
    ],
    createdAt: '2026-06-15T10:00:00.000Z',
    updatedAt: '2026-06-20T18:30:00.000Z'
  },

  // 2. Swiss Alps (Completed)
  {
    id: 'demo-trip-swiss',
    title: 'Swiss Alps Grand Alpine Peaks, Gondolas & Glaciers',
    destination: 'Swiss Alps',
    country: 'Switzerland',
    centerCoordinates: [46.559, 7.986] as [number, number],
    daysCount: 3,
    partyType: 'friends' as const,
    vibes: ['Adventure & Thrills', 'Connect with Nature', 'Beach & Coastal'],
    budget: 250000,
    coverImage: 'https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&w=1600&q=80',
    status: 'completed' as const,
    days: [
      {
        dayNumber: 1,
        title: 'Jungfraujoch Top of Europe & Glacier Walk',
        theme: 'Cogwheel train into the high glacier peaks',
        activities: [
          {
            id: 'act-s1',
            name: 'Jungfraujoch (Top of Europe)',
            locationName: 'Bernese Oberland',
            category: 'adventure' as const,
            coordinates: [46.5475, 7.9822] as [number, number],
            durationMinutes: 240,
            timeOfDay: 'morning' as const,
            notes: 'Highest railway station in Europe with Ice Palace carved into the glacier.',
            photoUrl: 'https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&w=800&q=80'
          }
        ]
      },
      {
        dayNumber: 2,
        title: 'Lauterbrunnen Valley of 72 Waterfalls',
        theme: 'Gushing cliff waterfalls and fairytale chalet meadows',
        activities: [
          {
            id: 'act-s2',
            name: 'Lauterbrunnen Valley of 72 Waterfalls & Staubbach Falls',
            locationName: 'Lauterbrunnen, Switzerland',
            category: 'nature' as const,
            coordinates: [46.5936, 7.9084] as [number, number],
            durationMinutes: 150,
            timeOfDay: 'morning' as const,
            notes: 'Almost 300m vertical drop waterfall spraying over the village.',
            photoUrl: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=800&q=80'
          }
        ]
      }
    ],
    memories: [
      {
        dayNumber: 1,
        photos: [
          { id: 'mem-s1', url: 'https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&w=800&q=80', caption: 'Sphinx Observatory perched on the summit' },
          { id: 'mem-s2', url: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=800&q=80', caption: 'High alpine snow plateau walk' },
          { id: 'mem-s3', url: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80', caption: 'Aletsch glacier stretching into infinity' },
          { id: 'mem-s4', url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80', caption: 'Cogwheel red train winding through the mountain' },
          { id: 'mem-s5', url: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80', caption: 'Carved ice sculptures in the glacier palace' },
          { id: 'mem-s6', url: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=800&q=80', caption: 'Summit hot chocolate with whipped cream' },
          { id: 'mem-s7', url: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80', caption: 'Alpine mountain chalet sunset' }
        ],
        highlightStory: 'Stepping out onto the snow plateau with 360-degree views of the Swiss Alps.',
        moodEmoji: '🥾'
      },
      {
        dayNumber: 2,
        photos: [
          { id: 'mem-s8', url: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80', caption: 'Fairytale chalets under Staubbach waterfall' },
          { id: 'mem-s9', url: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=800&q=80', caption: 'Glacial valley wildflower meadow' },
          { id: 'mem-s10', url: 'https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&w=800&q=80', caption: 'Trümmelbach corkscrew waterfalls inside the mountain' },
          { id: 'mem-s11', url: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=800&q=80', caption: 'Swiss bakery apple strudel and cappuccino' },
          { id: 'mem-s12', url: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80', caption: 'Bubbling pot of Gruyère cheese fondue' },
          { id: 'mem-s13', url: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80', caption: 'Wooden chalet balcony with flower boxes' },
          { id: 'mem-s14', url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80', caption: 'Evening mist descending on the vertical cliffs' }
        ],
        highlightStory: 'Warm Swiss cheese fondue dinner with the group by the fireplace after a full day of hiking.',
        moodEmoji: '🔥'
      }
    ],
    createdAt: '2026-07-01T09:00:00.000Z',
    updatedAt: '2026-07-06T19:00:00.000Z'
  },

  // 3. Bali (Completed)
  {
    id: 'demo-trip-bali',
    title: 'Bali Tropical Waterfalls, Sacred Temples & Wellness',
    destination: 'Bali',
    country: 'Indonesia',
    centerCoordinates: [-8.4095, 115.1889] as [number, number],
    daysCount: 4,
    partyType: 'couple' as const,
    vibes: ['Spiritual & Wellness', 'Connect with Nature', 'Beach & Coastal'],
    budget: 65000,
    coverImage: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1600&q=80',
    status: 'completed' as const,
    days: [
      {
        dayNumber: 1,
        title: 'Tegallalang Terraces & Jungle Pool Bliss',
        theme: 'Morning rice paddy walk and tropical coconut bowls',
        activities: [
          {
            id: 'act-b1',
            name: 'Tegallalang Rice Terraces & Jungle Swing',
            locationName: 'Ubud, Bali',
            category: 'nature' as const,
            coordinates: [-8.4343, 115.2778] as [number, number],
            durationMinutes: 120,
            timeOfDay: 'morning' as const,
            notes: 'Early morning sunlight illuminating the layered palm terraces.',
            photoUrl: 'https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?auto=format&fit=crop&w=800&q=80'
          }
        ]
      },
      {
        dayNumber: 2,
        title: 'Uluwatu Sunset Clifftop & Kecak Fire Dance',
        theme: '70-meter limestone cliffs over crashing surf',
        activities: [
          {
            id: 'act-b3',
            name: 'Uluwatu Temple & Sunset Kecak Fire Dance',
            locationName: 'South Kuta, Bali',
            category: 'culture' as const,
            coordinates: [-8.8291, 115.0849] as [number, number],
            durationMinutes: 150,
            timeOfDay: 'evening' as const,
            notes: 'Mesmerizing chant performance against the backdrop of the setting sun.',
            photoUrl: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=800&q=80'
          }
        ]
      }
    ],
    memories: [
      {
        dayNumber: 1,
        photos: [
          { id: 'mem-b1', url: 'https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?auto=format&fit=crop&w=800&q=80', caption: 'Lush green rice terraces in Ubud dawn light' },
          { id: 'mem-b2', url: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80', caption: 'Holy water purification fountain at Tirta Empul' },
          { id: 'mem-b3', url: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=800&q=80', caption: 'Floating breakfast in our jungle pool villa' },
          { id: 'mem-b4', url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80', caption: 'Giant jungle swing over the palm valley' },
          { id: 'mem-b5', url: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=800&q=80', caption: 'Dragonfruit smoothie bowls and fresh coconuts' },
          { id: 'mem-b6', url: 'https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=800&q=80', caption: 'Hidden jungle waterfall with cascading spray' },
          { id: 'mem-b7', url: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80', caption: 'Evening flower bath with frangipani blossoms' }
        ],
        highlightStory: 'Waking up to the sounds of tropical birds and rainforest mist over our infinity pool.',
        moodEmoji: '🌴'
      },
      {
        dayNumber: 2,
        photos: [
          { id: 'mem-b8', url: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=800&q=80', caption: 'Uluwatu clifftop temple in golden glow' },
          { id: 'mem-b9', url: 'https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?auto=format&fit=crop&w=800&q=80', caption: 'Kecak fire dancers chanting at dusk' },
          { id: 'mem-b10', url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80', caption: 'Crashing Indian ocean waves 70m below' },
          { id: 'mem-b11', url: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80', caption: 'Grilled seafood feast on Jimbaran beach' },
          { id: 'mem-b12', url: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80', caption: 'Candlelit tables right on the sand' },
          { id: 'mem-b13', url: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80', caption: 'Balinese carved stone guardian statue' },
          { id: 'mem-b14', url: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=800&q=80', caption: 'Crimson sky fading over the horizon' }
        ],
        highlightStory: 'Watching the Kecak fire dancers chant in unison as the ocean glowed crimson below.',
        moodEmoji: '🔥'
      }
    ],
    createdAt: '2026-04-12T07:00:00.000Z',
    updatedAt: '2026-04-18T16:00:00.000Z'
  },

  // 4. Paris (Completed)
  {
    id: 'demo-trip-paris',
    title: 'Parisian Art, Gourmet Patisseries & Seine River Magic',
    destination: 'Paris',
    country: 'France',
    centerCoordinates: [48.8566, 2.3522] as [number, number],
    daysCount: 4,
    partyType: 'family' as const,
    vibes: ['History & Culture', 'Food & Culinary', 'Beach & Coastal'],
    budget: 150000,
    coverImage: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=1600&q=80',
    status: 'completed' as const,
    days: [
      {
        dayNumber: 1,
        title: 'Eiffel Tower Picnic & Trocadéro Sunset',
        theme: 'Fresh baguettes, comte cheese & sparkling Eiffel Tower',
        activities: [
          {
            id: 'act-p1',
            name: 'Eiffel Tower & Champ de Mars Lawn',
            locationName: '7th arrondissement, Paris',
            category: 'sightseeing' as const,
            coordinates: [48.8584, 2.2945] as [number, number],
            durationMinutes: 150,
            timeOfDay: 'afternoon' as const,
            notes: 'Afternoon picnic on the grass followed by ascending to the summit.',
            photoUrl: 'https://images.unsplash.com/photo-1511739001486-6bfe10ce785f?auto=format&fit=crop&w=800&q=80'
          }
        ]
      }
    ],
    memories: [
      {
        dayNumber: 1,
        photos: [
          { id: 'mem-p1', url: 'https://images.unsplash.com/photo-1511739001486-6bfe10ce785f?auto=format&fit=crop&w=800&q=80', caption: 'Picnic on Champ de Mars under the Eiffel Tower' },
          { id: 'mem-p2', url: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=800&q=80', caption: 'Fresh buttery croissants and hot chocolate' },
          { id: 'mem-p3', url: 'https://images.unsplash.com/photo-1499856871958-5b9627545d1a?auto=format&fit=crop&w=800&q=80', caption: 'Louvre glass pyramid reflecting in the courtyard' },
          { id: 'mem-p4', url: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=800&q=80', caption: 'Drifting under Pont Alexandre III on the Seine' },
          { id: 'mem-p5', url: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80', caption: 'Street cafe bistrot with rattan chairs' },
          { id: 'mem-p6', url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80', caption: 'Sacré-Cœur painters square in Montmartre' },
          { id: 'mem-p7', url: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=800&q=80', caption: '20,000 sparkling lights at 10 PM' }
        ],
        highlightStory: 'The kids watching the Eiffel Tower sparkle with 20,000 golden lights for the first time at 10 PM.',
        moodEmoji: '🥐'
      }
    ],
    createdAt: '2026-03-20T11:00:00.000Z',
    updatedAt: '2026-03-26T20:00:00.000Z'
  },

  // 5. DRAFT TRIP 1: Kyoto
  {
    id: 'demo-trip-kyoto-draft',
    title: 'Kyoto Sacred Shrines, Zen Gardens & Culinary Journey',
    destination: 'Kyoto',
    country: 'Japan',
    centerCoordinates: [35.0116, 135.7681] as [number, number],
    daysCount: 5,
    partyType: 'solo' as const,
    vibes: ['Spiritual & Wellness', 'History & Culture', 'Food & Culinary', 'Beach & Coastal'],
    budget: 120000,
    coverImage: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1600&q=80',
    status: 'draft' as const,
    days: [
      {
        dayNumber: 1,
        title: 'Dawn Torii Hike & Forest Sanctuaries',
        theme: 'Sunrise at Fushimi Inari with zero crowds',
        activities: [
          {
            id: 'act-kd1',
            name: 'Fushimi Inari Shrine (Torii Gates Hike)',
            locationName: 'Fushimi Ward, Kyoto',
            category: 'culture' as const,
            coordinates: [34.9671, 135.7727] as [number, number],
            durationMinutes: 150,
            timeOfDay: 'morning' as const,
            notes: 'Hiked all the way to Yotsutsuji intersection for panoramic city view.',
            photoUrl: 'https://images.unsplash.com/photo-1478436127897-769e00d28e1e?auto=format&fit=crop&w=800&q=80'
          }
        ]
      }
    ],
    createdAt: '2026-08-10T08:00:00.000Z',
    updatedAt: '2026-08-12T17:00:00.000Z'
  },

  // 6. DRAFT TRIP 2: Tokyo Futuristic Highlights & Izakaya Trails
  {
    id: 'demo-trip-tokyo-draft',
    title: 'Tokyo Neon Skylines, teamLab Wonders & Tsukiji Bites',
    destination: 'Tokyo',
    country: 'Japan',
    centerCoordinates: [35.6762, 139.6503] as [number, number],
    daysCount: 4,
    partyType: 'friends' as const,
    vibes: ['History & Culture', 'Food & Culinary', 'Social & Nightlife'],
    budget: 95000,
    coverImage: 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&w=1600&q=80',
    status: 'draft' as const,
    days: [
      {
        dayNumber: 1,
        title: 'Asakusa Tradition & Shibuya Crossing Neon',
        theme: 'Senso-ji incense and Shibuya Sky panorama',
        activities: [
          {
            id: 'act-tk-1',
            name: 'Senso-ji Temple & Nakamise Dori',
            locationName: 'Asakusa, Tokyo',
            category: 'culture' as const,
            coordinates: [35.7148, 139.7967] as [number, number],
            durationMinutes: 120,
            timeOfDay: 'morning' as const,
            notes: 'Tokyo’s oldest temple with red lantern entrance.',
            photoUrl: 'https://images.unsplash.com/photo-1545569341-9eb8b30979d9?auto=format&fit=crop&w=800&q=80'
          },
          {
            id: 'act-tk-2',
            name: 'Shibuya Crossing & Shibuya Sky Observation Deck',
            locationName: 'Shibuya, Tokyo',
            category: 'sightseeing' as const,
            coordinates: [35.6595, 139.7004] as [number, number],
            durationMinutes: 90,
            timeOfDay: 'evening' as const,
            notes: '360 rooftop sunset and neon night views.',
            photoUrl: 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&w=800&q=80'
          }
        ]
      }
    ],
    createdAt: '2026-08-14T09:00:00.000Z',
    updatedAt: '2026-08-16T14:00:00.000Z'
  }
];

export const SAMPLE_TRIPS = DEMO_USER_TRIPS.slice(0, 3);

export interface GlobalDestinationItem {
  id: string;
  name: string;
  locationName: string;
  country: string;
  type: 'city' | 'town' | 'region' | 'country' | 'island';
  flag: string;
  coordinates: [number, number];
  coverImage: string;
  tagline: string;
  recommendedVibes: string[];
}

export const GLOBAL_DESTINATIONS_CATALOG: GlobalDestinationItem[] = [
  // ==========================================
  // COUNTRIES
  // ==========================================
  { id: 'c-japan', name: 'Japan', locationName: 'East Asia', country: 'Japan', type: 'country', flag: '🇯🇵', coordinates: [36.2048, 138.2529], coverImage: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1200&q=80', tagline: 'Land of the rising sun, ancient shrines & bullet trains', recommendedVibes: ['History & Culture', 'Food & Culinary', 'Connect with Nature'] },
  { id: 'c-italy', name: 'Italy', locationName: 'Southern Europe', country: 'Italy', type: 'country', flag: '🇮🇹', coordinates: [41.8719, 12.5674], coverImage: 'https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=1200&q=80', tagline: 'Renaissance art, dramatic coastlines & world-famous pasta', recommendedVibes: ['History & Culture', 'Food & Culinary', 'Beach & Coastal'] },
  { id: 'c-france', name: 'France', locationName: 'Western Europe', country: 'France', type: 'country', flag: '🇫🇷', coordinates: [46.2276, 2.2137], coverImage: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=1200&q=80', tagline: 'Haussmann boulevards, gourmet cuisine & Côte d’Azur glamour', recommendedVibes: ['History & Culture', 'Food & Culinary', 'Beach & Coastal'] },
  { id: 'c-spain', name: 'Spain', locationName: 'Southwestern Europe', country: 'Spain', type: 'country', flag: '🇪🇸', coordinates: [40.4637, -3.7492], coverImage: 'https://images.unsplash.com/photo-1583422409516-2895a77efded?auto=format&fit=crop&w=1200&q=80', tagline: 'Gaudí architecture, tapas culture & Mediterranean beaches', recommendedVibes: ['History & Culture', 'Social & Nightlife', 'Food & Culinary'] },
  { id: 'c-greece', name: 'Greece', locationName: 'Southeastern Europe', country: 'Greece', type: 'country', flag: '🇬🇷', coordinates: [39.0742, 21.8243], coverImage: 'https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?auto=format&fit=crop&w=1200&q=80', tagline: 'Whitewashed Aegean islands, turquoise waters & ancient myths', recommendedVibes: ['Beach & Coastal', 'History & Culture', 'Connect with Nature'] },
  { id: 'c-switzerland', name: 'Switzerland', locationName: 'Central Europe', country: 'Switzerland', type: 'country', flag: '🇨🇭', coordinates: [46.8182, 8.2275], coverImage: 'https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&w=1200&q=80', tagline: 'Snow-capped Alpine peaks, glacier lakes & cogwheel railways', recommendedVibes: ['Adventure & Thrills', 'Connect with Nature', 'Beach & Coastal'] },
  { id: 'c-uk', name: 'United Kingdom', locationName: 'Northwestern Europe', country: 'United Kingdom', type: 'country', flag: '🇬🇧', coordinates: [55.3781, -3.4360], coverImage: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=1200&q=80', tagline: 'Historic royal palaces, world-class museums & cozy pubs', recommendedVibes: ['History & Culture', 'Food & Culinary', 'Hidden Gems'] },
  { id: 'c-usa', name: 'United States', locationName: 'North America', country: 'USA', type: 'country', flag: '🇺🇸', coordinates: [37.0902, -95.7129], coverImage: 'https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?auto=format&fit=crop&w=1200&q=80', tagline: 'Vibrant mega-cities, breathtaking national parks & coastlines', recommendedVibes: ['Social & Nightlife', 'Adventure & Thrills', 'Food & Culinary'] },
  { id: 'c-indonesia', name: 'Indonesia', locationName: 'Southeast Asia', country: 'Indonesia', type: 'country', flag: '🇮🇩', coordinates: [-0.7893, 113.9213], coverImage: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1200&q=80', tagline: 'Tropical paradise of volcanic islands, sacred temples & surf', recommendedVibes: ['Spiritual & Wellness', 'Connect with Nature', 'Beach & Coastal'] },
  { id: 'c-thailand', name: 'Thailand', locationName: 'Southeast Asia', country: 'Thailand', type: 'country', flag: '🇹🇭', coordinates: [15.8700, 100.9925], coverImage: 'https://images.unsplash.com/photo-1508009603885-50cf7c579365?auto=format&fit=crop&w=1200&q=80', tagline: 'Gilded Buddhist temples, limestone coves & spicy street food', recommendedVibes: ['Food & Culinary', 'History & Culture', 'Beach & Coastal'] },
  { id: 'c-uae', name: 'United Arab Emirates', locationName: 'Middle East', country: 'United Arab Emirates', type: 'country', flag: '🇦🇪', coordinates: [23.4241, 53.8478], coverImage: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1200&q=80', tagline: 'Futuristic architectural wonders & golden desert dunes', recommendedVibes: ['Adventure & Thrills', 'Social & Nightlife', 'Beach & Coastal'] },
  { id: 'c-india', name: 'India', locationName: 'South Asia', country: 'India', type: 'country', flag: '🇮🇳', coordinates: [20.5937, 78.9629], coverImage: 'https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=1200&q=80', tagline: 'Royal palaces, spiritual sanctuaries & incredible spice culinary trails', recommendedVibes: ['History & Culture', 'Food & Culinary', 'Spiritual & Wellness'] },
  { id: 'c-egypt', name: 'Egypt', locationName: 'North Africa', country: 'Egypt', type: 'country', flag: '🇪🇬', coordinates: [26.8206, 30.8025], coverImage: 'https://images.unsplash.com/photo-1503177119275-0aa32b3a9368?auto=format&fit=crop&w=1200&q=80', tagline: 'Ancient Pyramids of Giza, the Nile River & Pharaoh tombs', recommendedVibes: ['History & Culture', 'Adventure & Thrills'] },
  { id: 'c-australia', name: 'Australia', locationName: 'Oceania', country: 'Australia', type: 'country', flag: '🇦🇺', coordinates: [-25.2744, 133.7751], coverImage: 'https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?auto=format&fit=crop&w=1200&q=80', tagline: 'Sun-drenched harbour cities, coral reefs & outback wilderness', recommendedVibes: ['Connect with Nature', 'Adventure & Thrills', 'Food & Culinary'] },
  { id: 'c-morocco', name: 'Morocco', locationName: 'North Africa', country: 'Morocco', type: 'country', flag: '🇲🇦', coordinates: [31.7917, -7.0926], coverImage: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1200&q=80', tagline: 'Ochre medinas, Saharan dunes & fragrant tagines', recommendedVibes: ['History & Culture', 'Hidden Gems', 'Food & Culinary'] },
  { id: 'c-iceland', name: 'Iceland', locationName: 'Northern Europe', country: 'Iceland', type: 'country', flag: '🇮🇸', coordinates: [64.9631, -19.0208], coverImage: 'https://images.unsplash.com/photo-1504893524553-b855bce32c67?auto=format&fit=crop&w=1200&q=80', tagline: 'Land of fire and ice, geothermal lagoons & Northern Lights', recommendedVibes: ['Connect with Nature', 'Adventure & Thrills', 'Spiritual & Wellness'] },
  { id: 'c-peru', name: 'Peru', locationName: 'South America', country: 'Peru', type: 'country', flag: '🇵🇪', coordinates: [-9.1900, -75.0152], coverImage: 'https://images.unsplash.com/photo-1526392060635-9d6019884377?auto=format&fit=crop&w=1200&q=80', tagline: 'Mystical Incan citadel of Machu Picchu & Andean cloud forests', recommendedVibes: ['Adventure & Thrills', 'History & Culture'] },
  { id: 'c-brazil', name: 'Brazil', locationName: 'South America', country: 'Brazil', type: 'country', flag: '🇧🇷', coordinates: [-14.2350, -51.9253], coverImage: 'https://images.unsplash.com/photo-1483729558449-99ef09a8c325?auto=format&fit=crop&w=1200&q=80', tagline: 'Samba rhythms, golden beaches & lush Amazon rainforest', recommendedVibes: ['Social & Nightlife', 'Connect with Nature', 'Food & Culinary'] },
  { id: 'c-germany', name: 'Germany', locationName: 'Central Europe', country: 'Germany', type: 'country', flag: '🇩🇪', coordinates: [51.1657, 10.4515], coverImage: 'https://images.unsplash.com/photo-1467269204594-9661b134dd2b?auto=format&fit=crop&w=1200&q=80', tagline: 'Fairytale castles, Bavarian Alps & cutting-edge cultural capitals', recommendedVibes: ['History & Culture', 'Food & Culinary', 'Adventure & Thrills'] },
  { id: 'c-portugal', name: 'Portugal', locationName: 'Southern Europe', country: 'Portugal', type: 'country', flag: '🇵🇹', coordinates: [39.3999, -8.2245], coverImage: 'https://images.unsplash.com/photo-1509840841025-9088ba78a826?auto=format&fit=crop&w=1200&q=80', tagline: 'Sunlit terracotta rooftops, golden Atlantic cliffs & pastéis de nata', recommendedVibes: ['Beach & Coastal', 'Food & Culinary', 'History & Culture'] },
  { id: 'c-netherlands', name: 'Netherlands', locationName: 'Western Europe', country: 'Netherlands', type: 'country', flag: '🇳🇱', coordinates: [52.1326, 5.2913], coverImage: 'https://images.unsplash.com/photo-1512470876302-972faa2aa9a4?auto=format&fit=crop&w=1200&q=80', tagline: 'Historic canal rings, windmill countryside & vibrant bike culture', recommendedVibes: ['History & Culture', 'Beach & Coastal', 'Hidden Gems'] },
  { id: 'c-vietnam', name: 'Vietnam', locationName: 'Southeast Asia', country: 'Vietnam', type: 'country', flag: '🇻🇳', coordinates: [14.0583, 108.2772], coverImage: 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1200&q=80', tagline: 'Emerald limestone karsts of Ha Long Bay, lantern towns & pho street stalls', recommendedVibes: ['Food & Culinary', 'Connect with Nature', 'History & Culture'] },
  { id: 'c-turkey', name: 'Turkey', locationName: 'Eurasia', country: 'Turkey', type: 'country', flag: '🇹🇷', coordinates: [38.9637, 35.2433], coverImage: 'https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?auto=format&fit=crop&w=1200&q=80', tagline: 'Where East meets West: Bosphorus minarets & hot air balloons over Cappadocia', recommendedVibes: ['History & Culture', 'Adventure & Thrills', 'Food & Culinary'] },
  { id: 'c-mexico', name: 'Mexico', locationName: 'North America', country: 'Mexico', type: 'country', flag: '🇲🇽', coordinates: [23.6345, -102.5528], coverImage: 'https://images.unsplash.com/photo-1518105779142-d975f22f1b0a?auto=format&fit=crop&w=1200&q=80', tagline: 'Mayan pyramids, turquoise cenotes & authentic regional gastronomy', recommendedVibes: ['Food & Culinary', 'History & Culture', 'Beach & Coastal'] },
  { id: 'c-canada', name: 'Canada', locationName: 'North America', country: 'Canada', type: 'country', flag: '🇨🇦', coordinates: [56.1304, -106.3468], coverImage: 'https://images.unsplash.com/photo-1503614472-8c93d56e92ce?auto=format&fit=crop&w=1200&q=80', tagline: 'Majestic Rocky Mountains, turquoise glacial lakes & multicultural cities', recommendedVibes: ['Connect with Nature', 'Adventure & Thrills', 'Beach & Coastal'] },
  { id: 'c-norway', name: 'Norway', locationName: 'Northern Europe', country: 'Norway', type: 'country', flag: '🇳🇴', coordinates: [60.4720, 8.4689], coverImage: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80', tagline: 'Dramatic deep fjords, Midnight Sun & Arctic peaks', recommendedVibes: ['Connect with Nature', 'Adventure & Thrills'] },
  { id: 'c-austria', name: 'Austria', locationName: 'Central Europe', country: 'Austria', type: 'country', flag: '🇦🇹', coordinates: [47.5162, 14.5501], coverImage: 'https://images.unsplash.com/photo-1516550893923-42d28e5677af?auto=format&fit=crop&w=1200&q=80', tagline: 'Imperial palaces in Vienna, Sound of Music valleys & Alpine chalets', recommendedVibes: ['History & Culture', 'Connect with Nature', 'Beach & Coastal'] },
  { id: 'c-newzealand', name: 'New Zealand', locationName: 'Oceania', country: 'New Zealand', type: 'country', flag: '🇳🇿', coordinates: [-40.9006, 174.8860], coverImage: 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=1200&q=80', tagline: 'Epic Middle-earth landscapes, towering fiords & adventure capitals', recommendedVibes: ['Adventure & Thrills', 'Connect with Nature'] },

  // ==========================================
  // CITIES, TOWNS & ISLANDS
  // ==========================================
  // Japan
  { id: 'd-tokyo', name: 'Tokyo', locationName: 'Kanto, Japan', country: 'Japan', type: 'city', flag: '🇯🇵', coordinates: [35.6762, 139.6503], coverImage: 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&w=800&q=80', tagline: 'Neon skylines, ancient shrines & Michelin-starred dining', recommendedVibes: ['History & Culture', 'Food & Culinary', 'Social & Nightlife'] },
  { id: 'd-kyoto', name: 'Kyoto', locationName: 'Kansai, Japan', country: 'Japan', type: 'city', flag: '🇯🇵', coordinates: [35.0116, 135.7681], coverImage: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=800&q=80', tagline: 'Ancient shrines, bamboo groves & serene tea ceremonies', recommendedVibes: ['Spiritual & Wellness', 'History & Culture', 'Beach & Coastal'] },
  { id: 'd-osaka', name: 'Osaka', locationName: 'Kansai, Japan', country: 'Japan', type: 'city', flag: '🇯🇵', coordinates: [34.6937, 135.5023], coverImage: 'https://images.unsplash.com/photo-1590559899731-a382839e5549?auto=format&fit=crop&w=800&q=80', tagline: 'The Nation’s Kitchen: Dotonbori neon lights, takoyaki & grand castle', recommendedVibes: ['Food & Culinary', 'Social & Nightlife', 'History & Culture'] },
  { id: 'd-hakone', name: 'Hakone', locationName: 'Kanagawa, Japan', country: 'Japan', type: 'town', flag: '🇯🇵', coordinates: [35.2323, 139.1069], coverImage: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=800&q=80', tagline: 'Mount Fuji views, soothing hot spring onsens & Lake Ashi pirate ships', recommendedVibes: ['Spiritual & Wellness', 'Connect with Nature', 'Beach & Coastal'] },
  { id: 'd-nara', name: 'Nara', locationName: 'Kansai, Japan', country: 'Japan', type: 'city', flag: '🇯🇵', coordinates: [34.6851, 135.8048], coverImage: 'https://images.unsplash.com/photo-1545569341-9eb8b30979d9?auto=format&fit=crop&w=800&q=80', tagline: 'Free-roaming sacred deer, Great Buddha at Todai-ji & ancient pagodas', recommendedVibes: ['History & Culture', 'Connect with Nature'] },

  // Italy
  { id: 'd-rome', name: 'Rome', locationName: 'Lazio, Italy', country: 'Italy', type: 'city', flag: '🇮🇹', coordinates: [41.9028, 12.4964], coverImage: 'https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=800&q=80', tagline: 'The Eternal City: Colosseum, Vatican frescoes & piazzas', recommendedVibes: ['History & Culture', 'Food & Culinary', 'Beach & Coastal'] },
  { id: 'd-amalfi', name: 'Amalfi Coast', locationName: 'Campania, Italy', country: 'Italy', type: 'region', flag: '🇮🇹', coordinates: [40.6340, 14.6027], coverImage: 'https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=800&q=80', tagline: 'Cascading cliffside pastel villages & turquoise waters', recommendedVibes: ['Beach & Coastal', 'Food & Culinary', 'Connect with Nature'] },
  { id: 'd-positano', name: 'Positano', locationName: 'Amalfi Coast, Italy', country: 'Italy', type: 'town', flag: '🇮🇹', coordinates: [40.6281, 14.4850], coverImage: 'https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=800&q=80', tagline: 'Iconic cliffside jewel with pebbled beach & limoncello bars', recommendedVibes: ['Beach & Coastal', 'Food & Culinary'] },
  { id: 'd-florence', name: 'Florence', locationName: 'Tuscany, Italy', country: 'Italy', type: 'city', flag: '🇮🇹', coordinates: [43.7696, 11.2558], coverImage: 'https://images.unsplash.com/photo-1543429776-2782fc8e1acd?auto=format&fit=crop&w=800&q=80', tagline: 'Cradle of the Renaissance, Brunelleschi’s Duomo & Uffizi', recommendedVibes: ['History & Culture', 'Food & Culinary', 'Beach & Coastal'] },
  { id: 'd-venice', name: 'Venice', locationName: 'Veneto, Italy', country: 'Italy', type: 'city', flag: '🇮🇹', coordinates: [45.4408, 12.3155], coverImage: 'https://images.unsplash.com/photo-1514890547357-a9ee288728e0?auto=format&fit=crop&w=800&q=80', tagline: 'Gondolas drifting through romantic canals & St. Mark’s Basilica', recommendedVibes: ['History & Culture', 'Beach & Coastal', 'Hidden Gems'] },
  { id: 'd-como', name: 'Lake Como', locationName: 'Lombardy, Italy', country: 'Italy', type: 'region', flag: '🇮🇹', coordinates: [45.9904, 9.2572], coverImage: 'https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=800&q=80', tagline: 'Lakeside aristocratic villas, Bellagio alleys & snow-capped backdrop', recommendedVibes: ['Beach & Coastal', 'Connect with Nature'] },
  { id: 'd-cinqueterre', name: 'Cinque Terre', locationName: 'Liguria, Italy', country: 'Italy', type: 'region', flag: '🇮🇹', coordinates: [44.1461, 9.6439], coverImage: 'https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=800&q=80', tagline: 'Five vibrant pastel fishing villages perched along rocky cliffs', recommendedVibes: ['Connect with Nature', 'Adventure & Thrills', 'Food & Culinary'] },

  // France
  { id: 'd-paris', name: 'Paris', locationName: 'Île-de-France, France', country: 'France', type: 'city', flag: '🇫🇷', coordinates: [48.8566, 2.3522], coverImage: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=800&q=80', tagline: 'Eiffel Tower, world-class Louvre art & charming café terraces', recommendedVibes: ['History & Culture', 'Food & Culinary', 'Beach & Coastal'] },
  { id: 'd-nice', name: 'Nice', locationName: 'French Riviera, France', country: 'France', type: 'city', flag: '🇫🇷', coordinates: [43.7102, 7.2620], coverImage: 'https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=800&q=80', tagline: 'Promenade des Anglais, Mediterranean sea breeze & Old Town', recommendedVibes: ['Beach & Coastal', 'Food & Culinary', 'Connect with Nature'] },

  // Spain
  { id: 'd-barcelona', name: 'Barcelona', locationName: 'Catalonia, Spain', country: 'Spain', type: 'city', flag: '🇪🇸', coordinates: [41.3879, 2.1699], coverImage: 'https://images.unsplash.com/photo-1583422409516-2895a77efded?auto=format&fit=crop&w=800&q=80', tagline: 'Gaudí’s Sagrada Família, Park Güell & seaside tapas', recommendedVibes: ['History & Culture', 'Food & Culinary', 'Social & Nightlife'] },
  { id: 'd-madrid', name: 'Madrid', locationName: 'Community of Madrid, Spain', country: 'Spain', type: 'city', flag: '🇪🇸', coordinates: [40.4168, -3.7038], coverImage: 'https://images.unsplash.com/photo-1539037116277-4db20889f2d4?auto=format&fit=crop&w=800&q=80', tagline: 'Royal Palace, Prado Museum, sunny plazas & churros con chocolate', recommendedVibes: ['History & Culture', 'Food & Culinary', 'Social & Nightlife'] },
  { id: 'd-seville', name: 'Seville', locationName: 'Andalusia, Spain', country: 'Spain', type: 'city', flag: '🇪🇸', coordinates: [37.3891, -5.9845], coverImage: 'https://images.unsplash.com/photo-1558642452-9d2a7deb7f62?auto=format&fit=crop&w=800&q=80', tagline: 'Flamenco rhythms, Plaza de España & Alcázar Moorish courtyards', recommendedVibes: ['History & Culture', 'Food & Culinary'] },

  // Greece
  { id: 'd-santorini', name: 'Santorini', locationName: 'Cyclades, Greece', country: 'Greece', type: 'island', flag: '🇬🇷', coordinates: [36.3932, 25.4615], coverImage: 'https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?auto=format&fit=crop&w=800&q=80', tagline: 'Whitewashed cliffside villas, iconic blue domes & caldera sunsets', recommendedVibes: ['Beach & Coastal', 'Food & Culinary', 'Connect with Nature'] },
  { id: 'd-athens', name: 'Athens', locationName: 'Attica, Greece', country: 'Greece', type: 'city', flag: '🇬🇷', coordinates: [37.9838, 23.7275], coverImage: 'https://images.unsplash.com/photo-1555993539-1732b0258235?auto=format&fit=crop&w=800&q=80', tagline: 'Acropolis & Parthenon, ancient Agora & lively Plaka tavernas', recommendedVibes: ['History & Culture', 'Food & Culinary'] },
  { id: 'd-mykonos', name: 'Mykonos', locationName: 'Cyclades, Greece', country: 'Greece', type: 'island', flag: '🇬🇷', coordinates: [37.4467, 25.3289], coverImage: 'https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?auto=format&fit=crop&w=800&q=80', tagline: 'Iconic windmills, Little Venice sunset drinks & crystal beaches', recommendedVibes: ['Social & Nightlife', 'Beach & Coastal'] },

  // Switzerland
  { id: 'd-swissalps', name: 'Swiss Alps', locationName: 'Bernese Oberland, Switzerland', country: 'Switzerland', type: 'region', flag: '🇨🇭', coordinates: [46.5590, 7.9860], coverImage: 'https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&w=800&q=80', tagline: 'Jungfraujoch glacier, alpine hikes & scenic cogwheel railways', recommendedVibes: ['Adventure & Thrills', 'Connect with Nature'] },
  { id: 'd-interlaken', name: 'Interlaken', locationName: 'Bernese Oberland, Switzerland', country: 'Switzerland', type: 'town', flag: '🇨🇭', coordinates: [46.6863, 7.8632], coverImage: 'https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&w=800&q=80', tagline: 'Adventure capital nestled between emerald Lake Thun and Lake Brienz', recommendedVibes: ['Adventure & Thrills', 'Connect with Nature'] },
  { id: 'd-zermatt', name: 'Zermatt', locationName: 'Valais, Switzerland', country: 'Switzerland', type: 'town', flag: '🇨🇭', coordinates: [45.9763, 7.7491], coverImage: 'https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&w=800&q=80', tagline: 'Car-free mountain resort nestled at the foot of the Matterhorn', recommendedVibes: ['Adventure & Thrills', 'Connect with Nature'] },

  // USA
  { id: 'd-nyc', name: 'New York City', locationName: 'New York, USA', country: 'USA', type: 'city', flag: '🇺🇸', coordinates: [40.7128, -74.0060], coverImage: 'https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?auto=format&fit=crop&w=800&q=80', tagline: 'Central Park, Broadway theater & world-renowned skyline', recommendedVibes: ['Social & Nightlife', 'Food & Culinary', 'History & Culture'] },
  { id: 'd-sf', name: 'San Francisco', locationName: 'California, USA', country: 'USA', type: 'city', flag: '🇺🇸', coordinates: [37.7749, -122.4194], coverImage: 'https://images.unsplash.com/photo-1501594907352-04cda38ebc29?auto=format&fit=crop&w=800&q=80', tagline: 'Golden Gate Bridge, historic cable cars & sourdough bakeries', recommendedVibes: ['Connect with Nature', 'Food & Culinary'] },
  { id: 'd-hawaii', name: 'Hawaii (Oahu & Maui)', locationName: 'Hawaii, USA', country: 'USA', type: 'island', flag: '🇺🇸', coordinates: [21.3069, -157.8583], coverImage: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80', tagline: 'Emerald volcanic peaks, Pacific surf breaks & Aloha spirit', recommendedVibes: ['Connect with Nature', 'Adventure & Thrills', 'Beach & Coastal'] },

  // UK
  { id: 'd-london', name: 'London', locationName: 'Greater London, UK', country: 'United Kingdom', type: 'city', flag: '🇬🇧', coordinates: [51.5074, -0.1278], coverImage: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=800&q=80', tagline: 'Big Ben, Buckingham Palace & world-class British Museum', recommendedVibes: ['History & Culture', 'Food & Culinary', 'Hidden Gems'] },
  { id: 'd-edinburgh', name: 'Edinburgh', locationName: 'Scotland, UK', country: 'United Kingdom', type: 'city', flag: '🇬🇧', coordinates: [55.9533, -3.1883], coverImage: 'https://images.unsplash.com/photo-1506377247377-2a5b3b417ebb?auto=format&fit=crop&w=800&q=80', tagline: 'Dramatic volcanic castle, Royal Mile cobblestones & Arthur’s Seat', recommendedVibes: ['History & Culture', 'Connect with Nature'] },

  // Indonesia
  { id: 'd-bali', name: 'Bali', locationName: 'Lesser Sunda, Indonesia', country: 'Indonesia', type: 'island', flag: '🇮🇩', coordinates: [-8.4095, 115.1889], coverImage: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=800&q=80', tagline: 'Lush terraced rice fields, spiritual temples & beach sunsets', recommendedVibes: ['Spiritual & Wellness', 'Beach & Coastal', 'Connect with Nature'] },
  { id: 'd-ubud', name: 'Ubud', locationName: 'Bali, Indonesia', country: 'Indonesia', type: 'town', flag: '🇮🇩', coordinates: [-8.5069, 115.2625], coverImage: 'https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?auto=format&fit=crop&w=800&q=80', tagline: 'Cultural heart of Bali with jungle yoga retreats & artisan crafts', recommendedVibes: ['Spiritual & Wellness', 'Connect with Nature'] },

  // Thailand
  { id: 'd-bangkok', name: 'Bangkok', locationName: 'Central Thailand', country: 'Thailand', type: 'city', flag: '🇹🇭', coordinates: [13.7563, 100.5018], coverImage: 'https://images.unsplash.com/photo-1508009603885-50cf7c579365?auto=format&fit=crop&w=800&q=80', tagline: 'Grand Palace, porcelain spires of Wat Arun & vibrant night markets', recommendedVibes: ['Food & Culinary', 'History & Culture', 'Social & Nightlife'] },
  { id: 'd-phuket', name: 'Phuket', locationName: 'Southern Thailand', country: 'Thailand', type: 'island', flag: '🇹🇭', coordinates: [7.8804, 98.3923], coverImage: 'https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=800&q=80', tagline: 'Emerald Andaman waters, limestone island hopping & Sino-Portuguese heritage', recommendedVibes: ['Beach & Coastal', 'Adventure & Thrills', 'Food & Culinary'] },

  // UAE
  { id: 'd-dubai', name: 'Dubai', locationName: 'Emirate of Dubai, UAE', country: 'United Arab Emirates', type: 'city', flag: '🇦🇪', coordinates: [25.2048, 55.2708], coverImage: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=800&q=80', tagline: 'Burj Khalifa, luxury beach resorts & red sand desert safaris', recommendedVibes: ['Adventure & Thrills', 'Social & Nightlife', 'Beach & Coastal'] },

  // Singapore
  { id: 'd-singapore', name: 'Singapore', locationName: 'Southeast Asia', country: 'Singapore', type: 'city', flag: '🇸🇬', coordinates: [1.3521, 103.8198], coverImage: 'https://images.unsplash.com/photo-1525625293386-3f8f99389edd?auto=format&fit=crop&w=800&q=80', tagline: 'Gardens by the Bay supertrees & Michelin hawker centers', recommendedVibes: ['History & Culture', 'Food & Culinary', 'Connect with Nature'] },

  // India
  { id: 'd-jaipur', name: 'Jaipur', locationName: 'Rajasthan, India', country: 'India', type: 'city', flag: '🇮🇳', coordinates: [26.9124, 75.7873], coverImage: 'https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=800&q=80', tagline: 'The Pink City: Amber Fort palace, Hawa Mahal & royal heritage', recommendedVibes: ['History & Culture', 'Food & Culinary', 'Hidden Gems'] },
  { id: 'd-goa', name: 'Goa', locationName: 'Western Coast, India', country: 'India', type: 'region', flag: '🇮🇳', coordinates: [15.2993, 74.1240], coverImage: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80', tagline: 'Golden Arabian Sea beaches, Portuguese colonial churches & beach shacks', recommendedVibes: ['Beach & Coastal', 'Social & Nightlife', 'Food & Culinary'] },

  // Egypt
  { id: 'd-cairo', name: 'Cairo', locationName: 'Nile Valley, Egypt', country: 'Egypt', type: 'city', flag: '🇪🇬', coordinates: [30.0444, 31.2357], coverImage: 'https://images.unsplash.com/photo-1503177119275-0aa32b3a9368?auto=format&fit=crop&w=800&q=80', tagline: 'Great Pyramids of Giza, Grand Egyptian Museum & Nile sunsets', recommendedVibes: ['History & Culture', 'Adventure & Thrills'] },

  // Australia
  { id: 'd-sydney', name: 'Sydney', locationName: 'New South Wales, Australia', country: 'Australia', type: 'city', flag: '🇦🇺', coordinates: [-33.8688, 151.2093], coverImage: 'https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?auto=format&fit=crop&w=800&q=80', tagline: 'Sydney Opera House sails, Harbour Bridge & Bondi coastal walks', recommendedVibes: ['Connect with Nature', 'Adventure & Thrills', 'Food & Culinary'] },

  // Morocco
  { id: 'd-marrakech', name: 'Marrakech', locationName: 'Marrakech-Safi, Morocco', country: 'Morocco', type: 'city', flag: '🇲🇦', coordinates: [31.6295, -7.9811], coverImage: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=800&q=80', tagline: 'Jardin Majorelle cobalt oasis, Medina souks & Jemaa el-Fnaa', recommendedVibes: ['History & Culture', 'Food & Culinary', 'Hidden Gems'] },

  // Iceland
  { id: 'd-reykjavik', name: 'Reykjavik', locationName: 'Capital Region, Iceland', country: 'Iceland', type: 'city', flag: '🇮🇸', coordinates: [64.1466, -21.9426], coverImage: 'https://images.unsplash.com/photo-1504893524553-b855bce32c67?auto=format&fit=crop&w=800&q=80', tagline: 'Blue Lagoon geothermal spa, Black Sand Beach & Northern Lights', recommendedVibes: ['Connect with Nature', 'Adventure & Thrills', 'Spiritual & Wellness'] },

  // Peru
  { id: 'd-machupicchu', name: 'Machu Picchu', locationName: 'Cusco Region, Peru', country: 'Peru', type: 'region', flag: '🇵🇪', coordinates: [-13.1631, -72.5450], coverImage: 'https://images.unsplash.com/photo-1526392060635-9d6019884377?auto=format&fit=crop&w=800&q=80', tagline: 'Lost Incan Citadel in the Andean cloud forest & Sacred Valley', recommendedVibes: ['Adventure & Thrills', 'History & Culture'] },

  // Brazil
  { id: 'd-rio', name: 'Rio de Janeiro', locationName: 'Southeast Brazil', country: 'Brazil', type: 'city', flag: '🇧🇷', coordinates: [-22.9068, -43.1729], coverImage: 'https://images.unsplash.com/photo-1483729558449-99ef09a8c325?auto=format&fit=crop&w=800&q=80', tagline: 'Christ the Redeemer, Sugarloaf Mountain & Copacabana sands', recommendedVibes: ['Social & Nightlife', 'Connect with Nature', 'Food & Culinary'] }
];

