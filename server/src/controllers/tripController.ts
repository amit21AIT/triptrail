import { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';

const activitySchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1).max(500).default('Activity'),
  locationName: z.string().max(500).optional().default(''),
  category: z.string().optional().default('sightseeing'),
  coordinates: z.any().optional(),
  durationMinutes: z.number().optional().default(60),
  timeOfDay: z.string().optional().default('morning'),
  notes: z.string().optional().nullable(),
  photoUrl: z.string().optional().nullable(),
  costEstimate: z.string().optional().nullable(),
  bookings: z.array(z.any()).optional().default([])
});

const daySchema = z.object({
  dayNumber: z.number().int().min(1).max(100),
  date: z.string().optional().nullable(),
  title: z.string().max(500).optional(),
  theme: z.string().max(500).optional().nullable(),
  notes: z.string().optional().nullable(),
  activities: z.array(activitySchema).optional().default([])
});

const saveTripSchema = z.object({
  id: z.string().max(150).optional(),
  userId: z.string().optional().nullable(),
  title: z.string().max(500).default('Untitled Trip'),
  destination: z.string().max(500).default(''),
  country: z.string().max(200).optional().nullable(),
  coverImage: z.string().optional().nullable(),
  daysCount: z.number().int().optional(),
  partyType: z.string().max(100).default('solo'),
  vibes: z.any().optional(),
  budget: z.number().optional().nullable(),
  specialInstructions: z.string().optional().nullable(),
  startDate: z.string().optional().nullable(),
  endDate: z.string().optional().nullable(),
  status: z.string().default('draft'),
  centerCoordinates: z.any().optional().nullable(),
  isItineraryPublic: z.boolean().optional().default(false),
  isMemoriesPublic: z.boolean().optional().default(false),
  publishToCommunity: z.boolean().optional().default(false),
  shareCode: z.string().optional().nullable(),
  shareSlug: z.string().max(200).optional().nullable(),
  memoriesShareSlug: z.string().max(200).optional().nullable(),
  creatorName: z.string().optional().nullable(),
  creatorAvatar: z.string().optional().nullable(),
  creatorBio: z.string().optional().nullable(),
  creatorHomeCountry: z.string().optional().nullable(),
  memoryTheme: z.string().optional().nullable(),
  likesCount: z.number().optional().nullable(),
  clonesCount: z.number().optional().nullable(),
  days: z.array(daySchema).optional().default([]),
  expenses: z.array(z.any()).optional().default([]),
  memories: z.array(z.any()).optional().default([])
}).passthrough();

function generateResourceHash(prefix: 'tr' | 'mem'): string {
  const chars = '23456789abcdefghjkmnpqrstuvwxyz';
  let hash = `${prefix}_`;
  for (let i = 0; i < 10; i++) {
    hash += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return hash;
}

// Used only for PUT /:id (updating existing trip by its DB id from the URL param)
const updateTripSchema = saveTripSchema;


function formatTripOutput(trip: any) {
  let vibes: string[] = [];
  try {
    vibes = typeof trip.vibes === 'string' ? JSON.parse(trip.vibes) : (trip.vibes || []);
  } catch {
    vibes = [];
  }

  const days = (trip.days || []).map((day: any) => ({
    dayNumber: day.dayNumber,
    date: day.date || undefined,
    title: day.title,
    theme: day.theme || undefined,
    notes: day.notes || undefined,
    activities: (day.activities || []).map((act: any) => {
      let bookings = [];
      try {
        bookings = typeof act.bookings === 'string' ? JSON.parse(act.bookings) : (act.bookings || []);
      } catch {
        bookings = [];
      }
      return {
        id: act.id,
        name: act.name,
        locationName: act.locationName,
        category: act.category,
        coordinates: [act.lat || 0, act.lng || 0] as [number, number],
        durationMinutes: act.durationMinutes,
        timeOfDay: act.timeOfDay,
        notes: act.notes || undefined,
        photoUrl: act.photoUrl || undefined,
        costEstimate: act.costEstimate || undefined,
        bookings
      };
    })
  }));

  const expenses = (trip.expenses || []).map((exp: any) => ({
    id: exp.id,
    title: exp.title,
    amount: exp.amount,
    currency: exp.currency,
    category: exp.category,
    paidBy: exp.paidBy,
    splitType: exp.splitType,
    dayNumber: exp.dayNumber || undefined,
    date: exp.date || undefined,
    notes: exp.notes || undefined
  }));

  const memories = (trip.memories || []).map((mem: any) => {
    let photos = [];
    try {
      photos = typeof mem.photos === 'string' ? JSON.parse(mem.photos) : (mem.photos || []);
    } catch {
      photos = [];
    }
    return {
      dayNumber: mem.dayNumber,
      photos,
      highlightStory: mem.highlightStory || undefined,
      favoriteMoment: mem.favoriteMoment || undefined,
      moodEmoji: mem.moodEmoji || undefined,
      topDishOrExperience: mem.topDishOrExperience || undefined
    };
  });

  return {
    id: trip.id,
    userId: trip.userId || undefined,
    creatorName: trip.user?.name || (trip as any).creatorName || undefined,
    creatorAvatar: trip.user?.avatarUrl || (trip as any).creatorAvatar || undefined,
    creatorBio: trip.user?.bio || (trip as any).creatorBio || undefined,
    creatorHomeCountry: trip.user?.homeCountry || (trip as any).creatorHomeCountry || undefined,
    title: trip.title,
    destination: trip.destination,
    country: trip.country || undefined,
    coverImage: trip.coverImage || undefined,
    daysCount: trip.daysCount,
    partyType: trip.partyType,
    vibes,
    budget: trip.budget || undefined,
    specialInstructions: trip.specialInstructions || undefined,
    startDate: trip.startDate || undefined,
    endDate: trip.endDate || undefined,
    status: trip.status || 'draft',
    centerCoordinates: (trip.centerLat != null && trip.centerLng != null) ? [trip.centerLat, trip.centerLng] : undefined,
    isItineraryPublic: trip.isItineraryPublic || false,
    isMemoriesPublic: trip.isMemoriesPublic || false,
    shareSlug: trip.shareSlug || (trip.id ? `tr_${trip.id.replace(/[^a-z0-9]/gi, '').slice(-8)}` : undefined),
    memoriesShareSlug: trip.memoriesShareSlug || (trip.id ? `mem_${trip.id.replace(/[^a-z0-9]/gi, '').slice(-8)}` : undefined),
    createdAt: trip.createdAt ? (typeof trip.createdAt === 'string' ? trip.createdAt : trip.createdAt.toISOString()) : new Date().toISOString(),
    updatedAt: trip.updatedAt ? (typeof trip.updatedAt === 'string' ? trip.updatedAt : trip.updatedAt.toISOString()) : new Date().toISOString(),
    days,
    expenses,
    memories
  };
}

export async function getUserTrips(req: Request, res: Response): Promise<void> {
  const userId = req.user?.id;
  if (!userId) {
    res.status(401).json({ success: false, error: 'Unauthorized' });
    return;
  }

  const trips = await prisma.trip.findMany({
    where: { userId },
    include: {
      days: {
        include: { activities: { orderBy: { orderIndex: 'asc' } } },
        orderBy: { dayNumber: 'asc' }
      },
      expenses: { orderBy: { createdAt: 'desc' } },
      memories: { orderBy: { dayNumber: 'asc' } }
    },
    orderBy: { updatedAt: 'desc' }
  });

  res.json({
    success: true,
    trips: trips.map(formatTripOutput)
  });
}

export async function getTripById(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const userId = req.user?.id;

  const trip = await prisma.trip.findUnique({
    where: { id },
    include: {
      days: {
        include: { activities: { orderBy: { orderIndex: 'asc' } } },
        orderBy: { dayNumber: 'asc' }
      },
      expenses: { orderBy: { createdAt: 'desc' } },
      memories: { orderBy: { dayNumber: 'asc' } }
    }
  });

  if (!trip) {
    res.status(404).json({ success: false, error: 'Trip not found' });
    return;
  }

  // Strict Privacy: Only trip owner can access if not public
  if (trip.userId && trip.userId !== userId && !trip.isItineraryPublic && !trip.isMemoriesPublic) {
    res.status(403).json({ success: false, error: 'Access denied: This trip is private' });
    return;
  }

  res.json({
    success: true,
    trip: formatTripOutput(trip)
  });
}

export async function saveTrip(req: Request, res: Response): Promise<void> {
  const targetUserId = req.user?.id || (req.body as any).userId;

  // Validate and sanitize the entire body. Rejects oversized/malformed payloads.
  const tripData = saveTripSchema.parse(req.body);

  const rawId = (req.params.id || tripData.id || '').trim();
  let tripId = rawId || `trip_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;

  if (rawId) {
    const existing = await prisma.trip.findUnique({ where: { id: rawId } });
    if (existing && existing.userId && targetUserId && existing.userId !== targetUserId) {
      res.status(403).json({ success: false, error: 'Forbidden: You cannot modify another user\'s trip' });
      return;
    }
  }

  const centerLat = tripData.centerCoordinates ? tripData.centerCoordinates[0] : null;
  const centerLng = tripData.centerCoordinates ? tripData.centerCoordinates[1] : null;
  const effectiveShareSlug = tripData.shareSlug || generateResourceHash('tr');
  const effectiveMemoriesShareSlug = tripData.memoriesShareSlug || generateResourceHash('mem');

  // Verify or auto-link userId in DB to prevent foreign key errors
  let effectiveUserId: string | null = null;
  if (targetUserId && targetUserId !== 'guest') {
    let userExists = await prisma.user.findUnique({ where: { id: targetUserId } });
    if (!userExists && !targetUserId.startsWith('usr_demo_')) {
      try {
        const creatorName = tripData.creatorName || 'Traveler';
        const cleanEmail = `${targetUserId}@triptrail.local`;
        const chars = '23456789abcdefghjkmnpqrstuvwxyz';
        let atlasShareHash = 'at_';
        for (let i = 0; i < 10; i++) atlasShareHash += chars.charAt(Math.floor(Math.random() * chars.length));
        userExists = await prisma.user.create({
          data: {
            id: targetUserId,
            name: creatorName,
            email: cleanEmail,
            username: creatorName.toLowerCase().replace(/[^a-z0-9]/g, '_').replace(/_+/g, '_').slice(0, 30),
            atlasShareHash,
            avatarUrl: tripData.creatorAvatar || null,
            isProfileCompleted: true
          }
        });
      } catch {
        // User may exist or concurrent insert
      }
    }
    if (userExists) {
      effectiveUserId = userExists.id;
    }
  }

  // Use interactive transaction to upsert trip, days, activities, and expenses
  const saved = await prisma.$transaction(async (tx) => {
    // Delete existing sub-records if trip already exists
    const existing = await tx.trip.findUnique({ where: { id: tripId } });
    if (existing) {
      // Delete old relations to replace with fresh snapshot
      await tx.activity.deleteMany({ where: { dayPlan: { tripId } } });
      await tx.dayPlan.deleteMany({ where: { tripId } });
      await tx.expense.deleteMany({ where: { tripId } });
      await tx.memory.deleteMany({ where: { tripId } });
    }

    // Upsert parent trip
    const trip = await tx.trip.upsert({
      where: { id: tripId },
      create: {
        id: tripId,
        userId: effectiveUserId,
        title: tripData.title,
        destination: tripData.destination,
        country: tripData.country || null,
        coverImage: tripData.coverImage || null,
        daysCount: tripData.daysCount || (tripData.days ? tripData.days.length : 3),
        partyType: tripData.partyType,
        vibes: JSON.stringify(tripData.vibes),
        budget: tripData.budget || null,
        specialInstructions: tripData.specialInstructions || null,
        startDate: tripData.startDate || null,
        endDate: tripData.endDate || null,
        status: tripData.status,
        centerLat,
        centerLng,
        isItineraryPublic: tripData.isItineraryPublic,
        isMemoriesPublic: tripData.isMemoriesPublic,
        shareSlug: tripData.shareSlug || existing?.shareSlug || effectiveShareSlug,
        memoriesShareSlug: tripData.memoriesShareSlug || existing?.memoriesShareSlug || effectiveMemoriesShareSlug
      },
      update: {
        title: tripData.title,
        destination: tripData.destination,
        country: tripData.country || null,
        coverImage: tripData.coverImage || null,
        daysCount: tripData.daysCount || (tripData.days ? tripData.days.length : 3),
        partyType: tripData.partyType,
        vibes: JSON.stringify(tripData.vibes),
        budget: tripData.budget || null,
        specialInstructions: tripData.specialInstructions || null,
        startDate: tripData.startDate || null,
        endDate: tripData.endDate || null,
        status: tripData.status,
        centerLat,
        centerLng,
        isItineraryPublic: tripData.isItineraryPublic,
        isMemoriesPublic: tripData.isMemoriesPublic,
        shareSlug: tripData.shareSlug || existing?.shareSlug || effectiveShareSlug,
        memoriesShareSlug: tripData.memoriesShareSlug || existing?.memoriesShareSlug || effectiveMemoriesShareSlug,
        updatedAt: new Date()
      }
    });

    // Create Days & Activities
    for (const day of tripData.days) {
      const createdDay = await tx.dayPlan.create({
        data: {
          tripId: trip.id,
          dayNumber: day.dayNumber,
          date: day.date || null,
          title: day.title || `Day ${day.dayNumber}`,
          theme: day.theme || null,
          notes: day.notes || null
        }
      });

      for (let i = 0; i < day.activities.length; i++) {
        const act = day.activities[i];
        const actLat = act.coordinates ? act.coordinates[0] : 0;
        const actLng = act.coordinates ? act.coordinates[1] : 0;
        await tx.activity.create({
          data: {
            // Always generate activity IDs server-side
            id: `act_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
            dayPlanId: createdDay.id,
            name: act.name,
            locationName: act.locationName || '',
            category: act.category,
            lat: actLat,
            lng: actLng,
            durationMinutes: act.durationMinutes,
            timeOfDay: act.timeOfDay,
            notes: act.notes || null,
            photoUrl: act.photoUrl || null,
            costEstimate: act.costEstimate || null,
            bookings: JSON.stringify(act.bookings || []),
            orderIndex: i
          }
        });
      }
    }

    // Create Expenses
    for (const exp of tripData.expenses) {
      await tx.expense.create({
        data: {
          id: `exp_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
          tripId: trip.id,
          title: exp.title,
          amount: exp.amount,
          currency: exp.currency,
          category: exp.category,
          paidBy: exp.paidBy,
          splitType: exp.splitType,
          dayNumber: exp.dayNumber || null,
          date: exp.date || null,
          notes: exp.notes || null
        }
      });
    }

    // Create Memories
    for (const mem of tripData.memories) {
      await tx.memory.create({
        data: {
          tripId: trip.id,
          dayNumber: mem.dayNumber,
          photos: JSON.stringify(mem.photos),
          highlightStory: mem.highlightStory || null,
          favoriteMoment: mem.favoriteMoment || null,
          moodEmoji: mem.moodEmoji || null,
          topDishOrExperience: mem.topDishOrExperience || null
        }
      });
    }

    return trip;
  });


  // Fetch complete nested trip
  const completeTrip = await prisma.trip.findUnique({
    where: { id: saved.id },
    include: {
      days: {
        include: { activities: { orderBy: { orderIndex: 'asc' } } },
        orderBy: { dayNumber: 'asc' }
      },
      expenses: { orderBy: { createdAt: 'desc' } },
      memories: { orderBy: { dayNumber: 'asc' } }
    }
  });

  res.status(200).json({
    success: true,
    trip: formatTripOutput(completeTrip)
  });
}

export async function deleteTrip(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const userId = req.user?.id;

  const trip = await prisma.trip.findUnique({ where: { id } });
  if (!trip) {
    res.status(404).json({ success: false, error: 'Trip not found' });
    return;
  }

  if (trip.userId && trip.userId !== userId) {
    res.status(403).json({ success: false, error: 'Forbidden: You can only delete your own trips' });
    return;
  }

  await prisma.trip.delete({ where: { id } });

  res.json({
    success: true,
    message: 'Trip deleted successfully'
  });
}

export async function getPublicTrip(req: Request, res: Response): Promise<void> {
  const { shareSlug } = req.params;

  const trip = await prisma.trip.findFirst({
    where: {
      OR: [
        { shareSlug },
        { memoriesShareSlug: shareSlug },
        { id: shareSlug }
      ]
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          avatarUrl: true,
          bio: true,
          homeCountry: true
        }
      },
      days: {
        include: { activities: { orderBy: { orderIndex: 'asc' } } },
        orderBy: { dayNumber: 'asc' }
      },
      expenses: true,
      memories: { orderBy: { dayNumber: 'asc' } }
    }
  });

  if (!trip) {
    res.status(404).json({ success: false, error: 'Shared trip not found' });
    return;
  }

  res.json({
    success: true,
    trip: formatTripOutput(trip)
  });
}
