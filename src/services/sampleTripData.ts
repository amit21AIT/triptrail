import type { Trip, DayPlan, TripExpense } from '../types/trip';
import { CURATED_DESTINATIONS } from './destinationsData';

export function createSampleMasterpieceTrip(userId?: string): Trip {
  const destinationKey = 'rome';
  const curated = CURATED_DESTINATIONS[destinationKey] || CURATED_DESTINATIONS['tokyo'];

  const days: DayPlan[] = [
    {
      dayNumber: 1,
      title: 'Day 1: Imperial Rome & Historic Alleys',
      theme: 'Ancient Colosseum, Forum & Evening Piazzas',
      activities: [
        {
          id: `act-${Date.now()}-1`,
          name: 'Colosseum & Roman Forum Archaeological Park',
          locationName: 'Piazza del Colosseo, Rome',
          category: 'culture',
          coordinates: [41.8902, 12.4922],
          durationMinutes: 180,
          timeOfDay: 'morning',
          notes: 'Epic 2,000-year-old amphitheater and the heart of the ancient Roman Empire.',
          photoUrl: 'https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=800&q=80',
          booking: {
            id: 'bk-colosseum-1',
            type: 'activity',
            providerName: 'Priority Entry with Arena Floor Access',
            referenceCode: 'ROMA-7829X'
          }
        },
        {
          id: `act-${Date.now()}-2`,
          name: 'Trevi Fountain & Spanish Steps Promenade',
          locationName: 'Piazza di Trevi, Rome',
          category: 'sightseeing',
          coordinates: [41.9009, 12.4833],
          durationMinutes: 75,
          timeOfDay: 'afternoon',
          notes: 'Toss a coin into the legendary Baroque masterpiece fountain for good fortune.',
          photoUrl: 'https://images.unsplash.com/photo-1525874684015-58379d421a52?auto=format&fit=crop&w=800&q=80'
        },
        {
          id: `act-${Date.now()}-3`,
          name: 'Trastevere Cobblestone Culinary Walk',
          locationName: 'Trastevere, Rome',
          category: 'food',
          coordinates: [41.8887, 12.4704],
          durationMinutes: 120,
          timeOfDay: 'evening',
          notes: 'Artisan pasta, authentic Roman Cacio e Pepe, and gelato along lit cobblestone lanes.',
          photoUrl: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=800&q=80'
        }
      ]
    },
    {
      dayNumber: 2,
      title: 'Day 2: Vatican Splendor & Pantheon Whispers',
      theme: 'Sistine Chapel, St. Peter\'s Basilica & Sunset Views',
      activities: [
        {
          id: `act-${Date.now()}-4`,
          name: 'Vatican Museums & Sistine Chapel',
          locationName: 'Vatican City, Rome',
          category: 'culture',
          coordinates: [41.9067, 12.4536],
          durationMinutes: 210,
          timeOfDay: 'morning',
          notes: 'Michelangelo’s legendary ceiling frescoes and the stunning Spiral Bramante Staircase.',
          photoUrl: 'https://images.unsplash.com/photo-1548625361-195fe2168df1?auto=format&fit=crop&w=800&q=80',
          booking: {
            id: 'bk-vatican-1',
            type: 'activity',
            providerName: 'Early Access Vatican & Sistine Pass',
            referenceCode: 'VAT-9011B'
          }
        },
        {
          id: `act-${Date.now()}-5`,
          name: 'Pantheon & Piazza Navona Fountains',
          locationName: 'Piazza della Rotonda, Rome',
          category: 'sightseeing',
          coordinates: [41.8986, 12.4769],
          durationMinutes: 90,
          timeOfDay: 'afternoon',
          notes: 'The world’s largest unreinforced concrete dome standing intact since 125 AD.',
          photoUrl: 'https://images.unsplash.com/photo-1588614959060-4d144f28b207?auto=format&fit=crop&w=800&q=80'
        }
      ]
    },
    {
      dayNumber: 3,
      title: 'Day 3: Borghese Gardens & Roman Sunsets',
      theme: 'Villa Borghese, Panoramas & Farewell Aperitivo',
      activities: [
        {
          id: `act-${Date.now()}-6`,
          name: 'Galleria Borghese & Villa Gardens',
          locationName: 'Piazzale Scipione Borghese, Rome',
          category: 'nature',
          coordinates: [41.9138, 12.4922],
          durationMinutes: 120,
          timeOfDay: 'morning',
          notes: 'Bernini marble masterpieces set inside serene leafy Renaissance parklands.',
          photoUrl: 'https://images.unsplash.com/photo-1515542622106-78bda8ba0e5b?auto=format&fit=crop&w=800&q=80'
        }
      ]
    }
  ];

  const sampleExpenses: TripExpense[] = [
    {
      id: 'exp-1',
      title: 'Colosseum Priority Tickets (2 Pax)',
      amount: 4800,
      category: 'tickets',
      dayNumber: 1,
      activityName: 'Colosseum & Roman Forum Archaeological Park',
      paidBy: 'Alex',
      splitCount: 2,
      createdAt: new Date().toISOString()
    },
    {
      id: 'exp-2',
      title: 'Trastevere Handmade Pasta & Chianti Wine',
      amount: 3600,
      category: 'food',
      dayNumber: 1,
      activityName: 'Trastevere Cobblestone Culinary Walk',
      paidBy: 'Elena',
      splitCount: 2,
      createdAt: new Date().toISOString()
    },
    {
      id: 'exp-3',
      title: 'Vatican Museums & Sistine Chapel Pass',
      amount: 6400,
      category: 'tickets',
      dayNumber: 2,
      activityName: 'Vatican Museums & Sistine Chapel',
      paidBy: 'Alex',
      splitCount: 2,
      createdAt: new Date().toISOString()
    },
    {
      id: 'exp-4',
      title: 'Boutique Hotel Navona Stays (3 Nights)',
      amount: 32000,
      category: 'stay',
      dayNumber: 1,
      paidBy: 'Alex',
      splitCount: 2,
      createdAt: new Date().toISOString()
    }
  ];

  const sampleMemories = [
    {
      dayNumber: 1,
      highlightStory: 'Watching the sun cast golden reflections across the ancient Colosseum stones before strolling down Trastevere.',
      moodEmoji: '✨',
      photos: [
        {
          id: 'mem-p1',
          url: 'https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=800&q=80',
          caption: 'Colosseum at golden hour 🏛️',
          takenAt: '10:30 AM'
        },
        {
          id: 'mem-p2',
          url: 'https://images.unsplash.com/photo-1525874684015-58379d421a52?auto=format&fit=crop&w=800&q=80',
          caption: 'Coins tossed into Trevi Fountain ⛲',
          takenAt: '3:45 PM'
        },
        {
          id: 'mem-p3',
          url: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=800&q=80',
          caption: 'Evening Trastevere pasta & Chianti 🍷',
          takenAt: '8:15 PM'
        }
      ]
    },
    {
      dayNumber: 2,
      highlightStory: 'The morning light filtering into the Pantheon dome was pure architectural magic.',
      moodEmoji: '🕊️',
      photos: [
        {
          id: 'mem-p4',
          url: 'https://images.unsplash.com/photo-1548625361-195fe2168df1?auto=format&fit=crop&w=800&q=80',
          caption: 'Vatican Spiral Staircase 🌀',
          takenAt: '11:00 AM'
        },
        {
          id: 'mem-p5',
          url: 'https://images.unsplash.com/photo-1588614959060-4d144f28b207?auto=format&fit=crop&w=800&q=80',
          caption: 'Piazza Navona street artists 🎨',
          takenAt: '4:20 PM'
        }
      ]
    }
  ];

  const sampleTrip: Trip = {
    id: `trip_sample_rome_${Date.now()}`,
    userId,
    title: 'Rome Ancient Wonders & Dolce Vita Masterplan',
    destination: 'Rome',
    country: 'Italy',
    coverImage: curated.coverImage,
    daysCount: 3,
    partyType: 'couple',
    vibes: ['History & Culture', 'Food & Culinary', 'Art & Museums'],
    budget: 85000,
    startDate: new Date().toISOString().split('T')[0],
    status: 'draft',
    centerCoordinates: curated.center,
    days,
    expenses: sampleExpenses,
    memories: sampleMemories,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  return sampleTrip;
}
