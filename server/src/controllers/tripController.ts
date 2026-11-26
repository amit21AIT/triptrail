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
  googleMapsUrl: z.string().optional().nullable(),
  rating: z.number().optional().nullable(),
  placeType: z.string().optional().nullable(),
  openingHours: z.string().optional().nullable(),
  priceLevel: z.string().optional().nullable(),
  booking: z.any().optional().nullable(),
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

async function resolveUniqueShareSlug(
  field: 'shareSlug' | 'memoriesShareSlug',
  desired: string | null | undefined,
  tripId: string,
  prefix: 'tr' | 'mem'
): Promise<string> {
  if (desired) {
    const owner = await prisma.trip.findUnique({ where: { [field]: desired } as any });
    if (!owner || owner.id === tripId) {
      return desired;
    }
  }
  for (let i = 0; i < 15; i++) {
    const candidate = generateResourceHash(prefix);
    const owner = await prisma.trip.findUnique({ where: { [field]: candidate } as any });
    if (!owner || owner.id === tripId) {
      return candidate;
    }
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

interface EncodedActivityPayload {
  items: any[];
  meta?: {
    clientId?: string;
    googleMapsUrl?: string;
    rating?: number;
    placeType?: string;
    openingHours?: string;
    priceLevel?: string;
  };
}

function encodeActivityBookingsAndMeta(act: any): string {
  const items = Array.isArray(act.bookings) && act.bookings.length > 0
    ? act.bookings
    : (act.booking ? [act.booking] : []);
  const meta: EncodedActivityPayload['meta'] = {};
  if (act.id) meta.clientId = act.id;
  if (act.googleMapsUrl) meta.googleMapsUrl = act.googleMapsUrl;
  if (typeof act.rating === 'number') meta.rating = act.rating;
  if (act.placeType) meta.placeType = act.placeType;
  if (act.openingHours) meta.openingHours = act.openingHours;
  if (act.priceLevel) meta.priceLevel = act.priceLevel;

  if (Object.keys(meta).length === 0) {
    return JSON.stringify(items);
  }
  return JSON.stringify({ __v: 2, items, meta });
}

function decodeActivityBookingsAndMeta(raw: any, stripSensitiveBookings = false): {
  bookings: any[];
  meta: EncodedActivityPayload['meta'];
} {
  let bookings: any[] = [];
  let meta: EncodedActivityPayload['meta'] = {};
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (Array.isArray(parsed)) {
      bookings = parsed;
    } else if (parsed && typeof parsed === 'object' && Array.isArray(parsed.items)) {
      bookings = parsed.items;
      meta = parsed.meta || {};
    }
  } catch {
    bookings = [];
  }

  if (stripSensitiveBookings) {
    bookings = [];
  }

  return { bookings, meta };
}

function encodeExpenseSplitMeta(exp: any, activityIdMap: Map<string, string>): string {
  const mappedActId = exp.activityId ? (activityIdMap.get(exp.activityId) || exp.activityId) : undefined;
  return JSON.stringify({
    splitType: exp.splitType || 'equal',
    splitCount: typeof exp.splitCount === 'number' && exp.splitCount > 0 ? exp.splitCount : undefined,
    activityId: mappedActId,
    activityName: exp.activityName || undefined
  });
}

function decodeExpenseSplitMeta(rawSplitType: any, defaultSplitCount: number): {
  splitType: string;
  splitCount: number;
  activityId?: string;
  activityName?: string;
} {
  if (typeof rawSplitType === 'string' && rawSplitType.startsWith('{')) {
    try {
      const parsed = JSON.parse(rawSplitType);
      return {
        splitType: parsed.splitType || 'equal',
        splitCount: typeof parsed.splitCount === 'number' && parsed.splitCount > 0 ? parsed.splitCount : defaultSplitCount,
        activityId: parsed.activityId || undefined,
        activityName: parsed.activityName || undefined
      };
    } catch {
      // Fallback below
    }
  }
  return {
    splitType: typeof rawSplitType === 'string' ? rawSplitType : 'equal',
    splitCount: defaultSplitCount
  };
}

function getDefaultSplitForParty(partyType?: string): number {
  switch (partyType) {
    case 'solo': return 1;
    case 'couple': return 2;
    case 'friends': return 3;
    case 'family': return 4;
    default: return 2;
  }
}

function formatTripOutput(trip: any, options: { isPublicNonOwner?: boolean } = {}) {
  const { isPublicNonOwner = false } = options;
  let vibes: string[] = [];
  try {
    vibes = typeof trip.vibes === 'string' ? JSON.parse(trip.vibes) : (trip.vibes || []);
  } catch {
    vibes = [];
  }

  const defaultSplit = getDefaultSplitForParty(trip.partyType);

  const days = (trip.days || []).map((day: any) => ({
    dayNumber: day.dayNumber,
    date: day.date || undefined,
    title: day.title,
    theme: day.theme || undefined,
    notes: day.notes || undefined,
    activities: (day.activities || []).map((act: any) => {
      const { bookings, meta } = decodeActivityBookingsAndMeta(act.bookings, isPublicNonOwner);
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
        googleMapsUrl: meta?.googleMapsUrl || undefined,
        rating: meta?.rating,
        placeType: meta?.placeType || undefined,
        openingHours: meta?.openingHours || undefined,
        priceLevel: meta?.priceLevel || undefined,
        booking: bookings[0] || undefined,
        bookings
      };
    })
  }));

  const expenses = isPublicNonOwner
    ? []
    : (trip.expenses || []).map((exp: any) => {
        const splitMeta = decodeExpenseSplitMeta(exp.splitType, defaultSplit);
        return {
          id: exp.id,
          title: exp.title,
          amount: exp.amount,
          currency: exp.currency,
          category: exp.category,
          paidBy: exp.paidBy === 'You' ? undefined : exp.paidBy,
          splitType: splitMeta.splitType,
          splitCount: splitMeta.splitCount,
          activityId: splitMeta.activityId,
          activityName: splitMeta.activityName,
          dayNumber: exp.dayNumber || undefined,
          date: exp.date || undefined,
          notes: exp.notes || undefined,
          createdAt: exp.createdAt
            ? (typeof exp.createdAt === 'string' ? exp.createdAt : exp.createdAt.toISOString())
            : new Date().toISOString()
        };
      });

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
      user: {
        select: { id: true, name: true, avatarUrl: true, bio: true, homeCountry: true }
      },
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
    trips: trips.map(t => formatTripOutput(t))
  });
}

export async function getTripById(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const userId = req.user?.id;

  const trip = await prisma.trip.findUnique({
    where: { id },
    include: {
      user: {
        select: { id: true, name: true, avatarUrl: true, bio: true, homeCountry: true }
      },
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

  const isOwner = Boolean(userId && trip.userId && trip.userId === userId);
  if (!isOwner && !trip.isItineraryPublic && !trip.isMemoriesPublic) {
    res.status(403).json({ success: false, error: 'Access denied: This trip is private' });
    return;
  }

  res.json({
    success: true,
    trip: formatTripOutput(trip, { isPublicNonOwner: !isOwner })
  });
}

export async function saveTrip(req: Request, res: Response): Promise<void> {
  const authenticatedUserId = req.user?.id;
  if (!authenticatedUserId) {
    res.status(401).json({ success: false, error: 'Authentication required to save trips' });
    return;
  }

  // Verify user exists in DB
  const dbUser = await prisma.user.findUnique({ where: { id: authenticatedUserId } });
  if (!dbUser) {
    res.status(401).json({ success: false, error: 'Authenticated user account no longer exists' });
    return;
  }

  const tripData = saveTripSchema.parse(req.body);
  const rawId = (req.params.id || tripData.id || '').trim();
  let tripId = rawId || `trip_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;

  if (rawId) {
    const existing = await prisma.trip.findUnique({ where: { id: rawId } });
    if (existing && existing.userId && existing.userId !== authenticatedUserId) {
      // If a user is saving a cloned/sample trip whose ID collided with another user's trip,
      // reject direct modification of another user's trip.
      res.status(403).json({ success: false, error: 'Forbidden: You cannot modify another user\'s trip' });
      return;
    }
  }

  const centerLat = Array.isArray(tripData.centerCoordinates) && typeof tripData.centerCoordinates[0] === 'number'
    ? tripData.centerCoordinates[0]
    : null;
  const centerLng = Array.isArray(tripData.centerCoordinates) && typeof tripData.centerCoordinates[1] === 'number'
    ? tripData.centerCoordinates[1]
    : null;

  const existingTrip = await prisma.trip.findUnique({ where: { id: tripId } });
  const effectiveShareSlug = await resolveUniqueShareSlug(
    'shareSlug',
    tripData.shareSlug || existingTrip?.shareSlug,
    tripId,
    'tr'
  );
  const effectiveMemoriesShareSlug = await resolveUniqueShareSlug(
    'memoriesShareSlug',
    tripData.memoriesShareSlug || existingTrip?.memoriesShareSlug,
    tripId,
    'mem'
  );

  const saved = await prisma.$transaction(async (tx) => {
    if (existingTrip) {
      await tx.activity.deleteMany({ where: { dayPlan: { tripId } } });
      await tx.dayPlan.deleteMany({ where: { tripId } });
      await tx.expense.deleteMany({ where: { tripId } });
      await tx.memory.deleteMany({ where: { tripId } });
    }

    const trip = await tx.trip.upsert({
      where: { id: tripId },
      create: {
        id: tripId,
        userId: dbUser.id,
        title: tripData.title,
        destination: tripData.destination,
        country: tripData.country || null,
        coverImage: tripData.coverImage || null,
        daysCount: tripData.daysCount || (tripData.days ? tripData.days.length : 3),
        partyType: tripData.partyType,
        vibes: JSON.stringify(tripData.vibes || []),
        budget: tripData.budget ?? null,
        specialInstructions: tripData.specialInstructions || null,
        startDate: tripData.startDate || null,
        endDate: tripData.endDate || null,
        status: tripData.status,
        centerLat,
        centerLng,
        isItineraryPublic: tripData.isItineraryPublic,
        isMemoriesPublic: tripData.isMemoriesPublic,
        shareSlug: effectiveShareSlug,
        memoriesShareSlug: effectiveMemoriesShareSlug
      },
      update: {
        userId: dbUser.id,
        title: tripData.title,
        destination: tripData.destination,
        country: tripData.country || null,
        coverImage: tripData.coverImage || null,
        daysCount: tripData.daysCount || (tripData.days ? tripData.days.length : 3),
        partyType: tripData.partyType,
        vibes: JSON.stringify(tripData.vibes || []),
        budget: tripData.budget ?? null,
        specialInstructions: tripData.specialInstructions || null,
        startDate: tripData.startDate || null,
        endDate: tripData.endDate || null,
        status: tripData.status,
        centerLat,
        centerLng,
        isItineraryPublic: tripData.isItineraryPublic,
        isMemoriesPublic: tripData.isMemoriesPublic,
        shareSlug: effectiveShareSlug,
        memoriesShareSlug: effectiveMemoriesShareSlug,
        updatedAt: new Date()
      }
    });

    const activityIdMap = new Map<string, string>();
    const usedActivityIds = new Set<string>();

    // Create Days & Activities while preserving stable Activity IDs when safe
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
        const actLat = Array.isArray(act.coordinates) && typeof act.coordinates[0] === 'number' ? act.coordinates[0] : 0;
        const actLng = Array.isArray(act.coordinates) && typeof act.coordinates[1] === 'number' ? act.coordinates[1] : 0;

        let targetActId = act.id ? act.id.trim() : '';
        if (!targetActId || usedActivityIds.has(targetActId)) {
          targetActId = `act_${trip.id.slice(-8)}_${day.dayNumber}_${i}_${Math.random().toString(36).slice(2, 6)}`;
        } else {
          // Ensure another trip does not already own this primary key (e.g. shared sample/demo activity IDs)
          const conflict = await tx.activity.findUnique({ where: { id: targetActId }, select: { id: true } });
          if (conflict) {
            targetActId = `${trip.id.slice(-8)}_${targetActId}`.slice(0, 120);
            const secondCheck = await tx.activity.findUnique({ where: { id: targetActId }, select: { id: true } });
            if (secondCheck) {
              targetActId = `act_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 7)}`;
            }
          }
        }

        usedActivityIds.add(targetActId);
        if (act.id) {
          activityIdMap.set(act.id, targetActId);
        }

        await tx.activity.create({
          data: {
            id: targetActId,
            dayPlanId: createdDay.id,
            name: act.name,
            locationName: act.locationName || '',
            category: act.category || 'sightseeing',
            lat: actLat,
            lng: actLng,
            durationMinutes: act.durationMinutes || 60,
            timeOfDay: act.timeOfDay || 'morning',
            notes: act.notes || null,
            photoUrl: act.photoUrl || null,
            costEstimate: act.costEstimate || null,
            bookings: encodeActivityBookingsAndMeta(act),
            orderIndex: i
          }
        });
      }
    }

    // Create Expenses preserving IDs, timestamps, splitCount, and activity linkage
    const usedExpenseIds = new Set<string>();
    for (let i = 0; i < tripData.expenses.length; i++) {
      const exp = tripData.expenses[i];
      if (!exp || typeof exp.amount !== 'number' || isNaN(exp.amount)) continue;

      let targetExpId = typeof exp.id === 'string' ? exp.id.trim() : '';
      if (!targetExpId || usedExpenseIds.has(targetExpId)) {
        targetExpId = `exp_${Date.now()}_${i}_${Math.random().toString(36).substring(2, 8)}`;
      } else {
        const conflict = await tx.expense.findUnique({ where: { id: targetExpId }, select: { id: true } });
        if (conflict) {
          targetExpId = `exp_${Date.now()}_${i}_${Math.random().toString(36).substring(2, 8)}`;
        }
      }
      usedExpenseIds.add(targetExpId);

      const parsedCreatedAt = exp.createdAt ? new Date(exp.createdAt) : new Date();
      const validCreatedAt = isNaN(parsedCreatedAt.getTime()) ? new Date() : parsedCreatedAt;

      await tx.expense.create({
        data: {
          id: targetExpId,
          tripId: trip.id,
          title: String(exp.title || 'Expense').slice(0, 300),
          amount: Number(exp.amount) || 0,
          currency: String(exp.currency || 'INR').slice(0, 10),
          category: String(exp.category || 'misc').slice(0, 50),
          paidBy: String(exp.paidBy || 'You').slice(0, 100),
          splitType: encodeExpenseSplitMeta(exp, activityIdMap),
          dayNumber: typeof exp.dayNumber === 'number' && exp.dayNumber > 0 ? exp.dayNumber : null,
          date: exp.date ? String(exp.date) : null,
          notes: exp.notes ? String(exp.notes) : null,
          createdAt: validCreatedAt
        }
      });
    }

    // Create Memories
    for (const mem of tripData.memories) {
      if (!mem || typeof mem.dayNumber !== 'number') continue;
      await tx.memory.create({
        data: {
          tripId: trip.id,
          dayNumber: mem.dayNumber,
          photos: JSON.stringify(Array.isArray(mem.photos) ? mem.photos : []),
          highlightStory: mem.highlightStory || null,
          favoriteMoment: mem.favoriteMoment || null,
          moodEmoji: mem.moodEmoji || null,
          topDishOrExperience: mem.topDishOrExperience || null
        }
      });
    }

    return trip;
  });

  const completeTrip = await prisma.trip.findUnique({
    where: { id: saved.id },
    include: {
      user: {
        select: { id: true, name: true, avatarUrl: true, bio: true, homeCountry: true }
      },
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
  if (!userId) {
    res.status(401).json({ success: false, error: 'Unauthorized' });
    return;
  }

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
  const requesterId = req.user?.id;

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
      expenses: { orderBy: { createdAt: 'desc' } },
      memories: { orderBy: { dayNumber: 'asc' } }
    }
  });

  if (!trip) {
    res.status(404).json({ success: false, error: 'Shared trip not found' });
    return;
  }

  const isOwner = Boolean(requesterId && trip.userId && requesterId === trip.userId);
  if (!isOwner && !trip.isItineraryPublic && !trip.isMemoriesPublic) {
    res.status(403).json({ success: false, error: 'This trip is private' });
    return;
  }

  res.json({
    success: true,
    trip: formatTripOutput(trip, { isPublicNonOwner: !isOwner })
  });
}
