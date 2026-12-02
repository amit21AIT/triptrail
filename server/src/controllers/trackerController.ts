import { randomBytes } from 'node:crypto';
import { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';

const syncCountrySchema = z.object({
  countryCode: z.string().min(2).max(3).toUpperCase(),
  countryName: z.string().min(1).max(150),
  status: z.string().default('visited'),
  visitedYear: z.number().int().optional().nullable(),
  notes: z.string().optional().nullable(),
  flagEmoji: z.string().optional().nullable(),
  color: z.string().max(20).optional().nullable(),
  continent: z.string().max(40).optional().nullable()
});

const bulkSyncSchema = z.object({
  countries: z.array(syncCountrySchema)
});

function encodeTrackerNotes(notes?: string | null, color?: string | null, continent?: string | null): string | null {
  if (!color && !continent) {
    return notes || null;
  }
  return JSON.stringify({
    __tt: 1,
    notes: notes || '',
    color: color || undefined,
    continent: continent || undefined
  });
}

function decodeTrackerNotes(raw?: string | null): { notes?: string; color?: string; continent?: string } {
  if (!raw) return {};
  if (raw.startsWith('{"__tt":')) {
    try {
      const parsed = JSON.parse(raw);
      return {
        notes: parsed.notes || undefined,
        color: parsed.color || undefined,
        continent: parsed.continent || undefined
      };
    } catch {
      return { notes: raw };
    }
  }
  return { notes: raw };
}

function computeStatsFromCountries(countries: Array<{ status: string; continent?: string }>) {
  const visited = countries.filter(c => c.status === 'visited' || c.status === 'lived');
  const bucketList = countries.filter(c => c.status === 'bucket_list' || c.status === 'bucketlist');
  const continents = new Set(visited.map(c => c.continent).filter(c => c && c !== 'Global'));
  const worldPercentage = Math.round((visited.length / 195) * 1000) / 10;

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
    continentsExplored: Math.max(visited.length > 0 ? 1 : 0, continents.size),
    totalContinents: 7,
    explorerRank,
    rankEmoji,
    nextRankThreshold
  };
}

export async function getTrackedCountries(req: Request, res: Response): Promise<void> {
  const userId = req.user?.id;
  if (!userId) {
    res.status(401).json({ success: false, error: 'Unauthorized' });
    return;
  }

  const rows = await prisma.visitedCountry.findMany({
    where: { userId },
    orderBy: { updatedAt: 'desc' }
  });

  const countries = rows.map(row => {
    const decoded = decodeTrackerNotes(row.notes);
    return {
      ...row,
      notes: decoded.notes || null,
      color: decoded.color || null,
      continent: decoded.continent || null
    };
  });

  res.json({
    success: true,
    countries
  });
}

export async function syncTrackedCountries(req: Request, res: Response): Promise<void> {
  const userId = req.user?.id;
  if (!userId) {
    res.status(401).json({ success: false, error: 'Unauthorized' });
    return;
  }

  const dbUser = await prisma.user.findUnique({ where: { id: userId } });
  if (!dbUser) {
    res.status(404).json({ success: false, error: 'User account not found' });
    return;
  }

  const body = bulkSyncSchema.parse(req.body);
  const incomingCodes = body.countries.map(c => c.countryCode);

  await prisma.$transaction(async (tx) => {
    // Delete any countries the user unmarked
    await tx.visitedCountry.deleteMany({
      where: {
        userId,
        ...(incomingCodes.length > 0 ? { countryCode: { notIn: incomingCodes } } : {})
      }
    });

    for (const c of body.countries) {
      const encodedNotes = encodeTrackerNotes(c.notes, c.color, c.continent);
      await tx.visitedCountry.upsert({
        where: {
          userId_countryCode: {
            userId,
            countryCode: c.countryCode
          }
        },
        create: {
          userId,
          countryCode: c.countryCode,
          countryName: c.countryName,
          status: c.status,
          visitedYear: c.visitedYear || null,
          notes: encodedNotes,
          flagEmoji: c.flagEmoji || null
        },
        update: {
          countryName: c.countryName,
          status: c.status,
          visitedYear: c.visitedYear || null,
          notes: encodedNotes,
          flagEmoji: c.flagEmoji || null,
          updatedAt: new Date()
        }
      });
    }
  });

  const updated = await prisma.visitedCountry.findMany({
    where: { userId },
    orderBy: { updatedAt: 'desc' }
  });

  res.json({
    success: true,
    countries: updated.map(row => {
      const decoded = decodeTrackerNotes(row.notes);
      return {
        ...row,
        notes: decoded.notes || null,
        color: decoded.color || null,
        continent: decoded.continent || null
      };
    })
  });
}

export async function deleteTrackedCountry(req: Request, res: Response): Promise<void> {
  const userId = req.user?.id;
  const { countryCode } = req.params;

  if (!userId) {
    res.status(401).json({ success: false, error: 'Unauthorized' });
    return;
  }

  await prisma.visitedCountry.deleteMany({
    where: {
      userId,
      countryCode: countryCode.toUpperCase()
    }
  });

  res.json({
    success: true,
    message: 'Country tracking removed'
  });
}

export async function getPublicAtlasProfile(req: Request, res: Response): Promise<void> {
  const { identifier } = req.params;

  if (!identifier) {
    res.status(400).json({ success: false, error: 'User identifier is required' });
    return;
  }

  const clean = identifier.toLowerCase().trim();
  const cleanAlphanumeric = clean.replace(/[^a-z0-9]/g, '');
  res.setHeader('Cache-Control', 'no-store');
  const user = await prisma.user.findFirst({
    where: { atlasShareHash: clean, isAtlasPublic: true },
    select: { id: true, name: true, username: true, atlasShareHash: true, avatarUrl: true, bio: true, homeCountry: true },
  });

  // 3. Demo user fallback
  if (!user) {
    if (cleanAlphanumeric === 'elena' || cleanAlphanumeric === 'elenarostova' || clean === 'usr_demo_elena_rostova' || clean === 'at_elena_voyage') {
      res.json({
        success: true,
        profile: {
          userId: 'usr_demo_elena_rostova',
          username: 'elena',
          atlasShareHash: 'at_elena_voyage',
          name: 'Elena Rostova',
          avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
          bio: 'Landscape photographer & slow-travel enthusiast exploring alpine peaks, coastal paths & European historic alleys.',
          homeCountry: 'CH',
          homeCity: 'Zurich, Switzerland',
          isAtlasPublic: true,
          trackedCountries: [
            { countryCode: 'IT', countryName: 'Italy', flag: '🇮🇹', continent: 'Europe', color: '#ff6b4a', coordinates: [41.8719, 12.5674], status: 'visited', yearVisited: 2025, updatedAt: new Date().toISOString() },
            { countryCode: 'FR', countryName: 'France', flag: '🇫🇷', continent: 'Europe', color: '#8b5cf6', coordinates: [46.2276, 2.2137], status: 'visited', yearVisited: 2024, updatedAt: new Date().toISOString() },
            { countryCode: 'CH', countryName: 'Switzerland', flag: '🇨🇭', continent: 'Europe', color: '#10b981', coordinates: [46.8182, 8.2275], status: 'visited', yearVisited: 2023, updatedAt: new Date().toISOString() }
          ],
          trackedStates: [],
          stats: {
            visitedCount: 3,
            bucketListCount: 0,
            worldPercentage: 1.5,
            continentsExplored: 1,
            totalContinents: 7,
            explorerRank: 'Wanderer',
            rankEmoji: '🎒',
            nextRankThreshold: 5
          },
          updatedAt: new Date().toISOString()
        }
      });
      return;
    }

    res.status(404).json({ success: false, error: 'Atlas profile not found' });
    return;
  }

  const countries = await prisma.visitedCountry.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: 'desc' }
  });

  const nameSlug = user.username || user.name.toLowerCase().replace(/[^a-z0-9]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '') || user.id;

  const trackedCountries = countries.map(c => {
    const decoded = decodeTrackerNotes(c.notes);
    const isBucket = c.status === 'bucketlist' || c.status === 'bucket_list';
    return {
      countryCode: c.countryCode,
      countryName: c.countryName,
      flag: c.flagEmoji || '🏳️',
      continent: decoded.continent || 'Global',
      color: decoded.color || (isBucket ? '#38bdf8' : '#ff6b4a'),
      coordinates: [20, 0] as [number, number],
      status: isBucket ? 'bucket_list' : c.status,
      yearVisited: !isBucket ? (c.visitedYear || undefined) : undefined,
      targetYear: isBucket ? (c.visitedYear || undefined) : undefined,

      updatedAt: c.updatedAt.toISOString()
    };
  });

  const stats = computeStatsFromCountries(trackedCountries);

  res.json({
    success: true,
    profile: {
      userId: user.id,
      username: nameSlug,
      atlasShareHash: user.atlasShareHash,
      name: user.name,
      avatarUrl: user.avatarUrl || undefined,
      bio: user.bio || undefined,
      homeCountry: user.homeCountry || 'IN',

      isAtlasPublic: true,
      trackedCountries,
      trackedStates: [],
      stats,
      updatedAt: new Date().toISOString()
    }
  });
}

export async function getAtlasSharing(req: Request, res: Response): Promise<void> {
  res.setHeader('Cache-Control', 'no-store');
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
    select: { isAtlasPublic: true, atlasShareHash: true },
  });
  if (!user) { res.sendStatus(404); return; }
  res.json(user);
}

export async function updateAtlasSharing(req: Request, res: Response): Promise<void> {
  res.setHeader('Cache-Control', 'no-store');
  const { isAtlasPublic } = z.object({ isAtlasPublic: z.boolean() }).strict().parse(req.body);
  const user = await prisma.user.update({
    where: { id: req.user!.id },
    data: { isAtlasPublic, atlasShareHash: isAtlasPublic ? 'at_' + randomBytes(16).toString('hex') : null },
    select: { isAtlasPublic: true, atlasShareHash: true },
  });
  res.json(user);
}
