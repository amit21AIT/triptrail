import { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';

const syncCountrySchema = z.object({
  countryCode: z.string().min(2).max(2).toUpperCase(),
  countryName: z.string().min(1),
  status: z.string().default('visited'),
  visitedYear: z.number().int().optional().nullable(),
  notes: z.string().optional().nullable(),
  flagEmoji: z.string().optional().nullable()
});

const bulkSyncSchema = z.object({
  countries: z.array(syncCountrySchema)
});

export async function getTrackedCountries(req: Request, res: Response): Promise<void> {
  const userId = req.user?.id;
  if (!userId) {
    res.status(401).json({ success: false, error: 'Unauthorized' });
    return;
  }

  const countries = await prisma.visitedCountry.findMany({
    where: { userId },
    orderBy: { updatedAt: 'desc' }
  });

  res.json({
    success: true,
    countries
  });
}

export async function syncTrackedCountries(req: Request, res: Response): Promise<void> {
  const userId = req.user?.id || (req.body as any).userId;
  if (!userId) {
    res.status(400).json({ success: false, error: 'User identifier is required' });
    return;
  }

  const body = bulkSyncSchema.parse(req.body);
  const userName = (req.body as any).userName || (req.body as any).name || 'Traveler';
  const userEmail = (req.body as any).email || `${userId}@triptrail.local`;
  const homeCountry = (req.body as any).homeCountry || 'IN';
  const clientAtlasShareHash = (req.body as any).atlasShareHash;
  const clientUsername = (req.body as any).username;

  // Ensure user exists in database to prevent foreign key errors
  let dbUser = await prisma.user.findUnique({ where: { id: userId } });
  if (!dbUser && !userId.startsWith('usr_demo_')) {
    try {
      const chars = '23456789abcdefghjkmnpqrstuvwxyz';
      let atlasShareHash = clientAtlasShareHash || 'at_';
      if (!clientAtlasShareHash) {
        for (let i = 0; i < 10; i++) {
          atlasShareHash += chars.charAt(Math.floor(Math.random() * chars.length));
        }
      }
      const username = clientUsername || userName.toLowerCase().trim().replace(/[^a-z0-9]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '') || `traveler_${userId.slice(-6)}`;

      dbUser = await prisma.user.create({
        data: {
          id: userId,
          name: userName,
          email: userEmail,
          username,
          atlasShareHash,
          homeCountry,
          avatarUrl: (req.body as any).avatarUrl || null,
          bio: (req.body as any).bio || null,
          isProfileCompleted: true
        }
      });
    } catch {
      // User may already exist with this email or concurrent insert
    }
  } else if (dbUser && clientAtlasShareHash && dbUser.atlasShareHash !== clientAtlasShareHash) {
    try {
      await prisma.user.update({
        where: { id: userId },
        data: {
          atlasShareHash: clientAtlasShareHash,
          username: clientUsername || undefined
        }
      });
    } catch {
      // Ignore
    }
  }

  if (body.countries.length > 0) {
    await prisma.$transaction(
      body.countries.map(c =>
        prisma.visitedCountry.upsert({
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
            notes: c.notes || null,
            flagEmoji: c.flagEmoji || null
          },
          update: {
            countryName: c.countryName,
            status: c.status,
            visitedYear: c.visitedYear || null,
            notes: c.notes || null,
            flagEmoji: c.flagEmoji || null,
            updatedAt: new Date()
          }
        })
      )
    );
  }

  const updated = await prisma.visitedCountry.findMany({
    where: { userId }
  });

  res.json({
    success: true,
    countries: updated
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

  const clean = decodeURIComponent(identifier).toLowerCase().trim().replace(/^@/, '');
  const cleanAlphanumeric = clean.replace(/[^a-z0-9]/g, '');

  // 1. Direct indexed query by atlasShareHash, username, or ID
  let user = await prisma.user.findFirst({
    where: {
      OR: [
        { atlasShareHash: clean },
        { atlasShareHash: identifier },
        { username: clean },
        { username: cleanAlphanumeric },
        { id: identifier },
        { id: clean }
      ]
    },
    select: {
      id: true,
      name: true,
      username: true,
      atlasShareHash: true,
      email: true,
      avatarUrl: true,
      bio: true,
      homeCity: true,
      homeCountry: true
    }
  });

  // 2. Fallback fuzzy search by nameSlug or email prefix
  if (!user) {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        username: true,
        atlasShareHash: true,
        email: true,
        avatarUrl: true,
        bio: true,
        homeCity: true,
        homeCountry: true
      }
    });

    user = users.find(u => {
      if (u.id.toLowerCase() === clean) return true;
      if (u.atlasShareHash && u.atlasShareHash.toLowerCase() === clean) return true;
      if (u.username && u.username.toLowerCase() === clean) return true;
      const nameSlug = u.name.toLowerCase().replace(/[^a-z0-9]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '');
      if (nameSlug === clean) return true;
      if (nameSlug.replace(/[^a-z0-9]/g, '') === cleanAlphanumeric) return true;
      const emailPrefix = u.email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '_');
      if (emailPrefix === clean) return true;
      if (emailPrefix.replace(/[^a-z0-9]/g, '') === cleanAlphanumeric) return true;
      return false;
    }) || null;
  }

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
            { countryCode: 'IT', countryName: 'Italy', flag: '🇮🇹', continent: 'Europe', status: 'visited', yearVisited: 2025 },
            { countryCode: 'FR', countryName: 'France', flag: '🇫🇷', continent: 'Europe', status: 'visited', yearVisited: 2024 },
            { countryCode: 'CH', countryName: 'Switzerland', flag: '🇨🇭', continent: 'Europe', status: 'visited', yearVisited: 2023 }
          ],
          trackedStates: [],
          stats: {
            visitedCount: 3,
            bucketListCount: 0,
            worldPercentage: 1.5,
            continentsExplored: 1,
            totalContinents: 7,
            explorerRank: 'Global Explorer',
            rankEmoji: '✈️',
            nextRankThreshold: 10
          },
          updatedAt: new Date().toISOString()
        }
      });
      return;
    }

    res.status(404).json({ success: false, error: 'Atlas profile not found' });
    return;
  }

  // Ensure user has an atlasShareHash
  let atlasShareHash = user.atlasShareHash;
  if (!atlasShareHash) {
    const chars = '23456789abcdefghjkmnpqrstuvwxyz';
    atlasShareHash = 'at_';
    for (let i = 0; i < 10; i++) {
      atlasShareHash += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    try {
      await prisma.user.update({
        where: { id: user.id },
        data: { atlasShareHash }
      });
    } catch {
      // Ignore
    }
  }

  const countries = await prisma.visitedCountry.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: 'desc' }
  });

  const nameSlug = user.username || user.name.toLowerCase().replace(/[^a-z0-9]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '') || user.id;

  res.json({
    success: true,
    profile: {
      userId: user.id,
      username: nameSlug,
      atlasShareHash,
      name: user.name,
      avatarUrl: user.avatarUrl || undefined,
      bio: user.bio || undefined,
      homeCountry: user.homeCountry || 'IN',
      homeCity: user.homeCity || undefined,
      isAtlasPublic: true,
      trackedCountries: countries.map(c => ({
        countryCode: c.countryCode,
        countryName: c.countryName,
        flag: c.flagEmoji || '🏳️',
        continent: 'Global',
        status: c.status === 'bucketlist' ? 'bucket_list' : c.status,
        yearVisited: c.visitedYear || undefined,
        notes: c.notes || undefined,
        updatedAt: c.updatedAt.toISOString()
      })),
      trackedStates: [],
      stats: {
        visitedCount: countries.filter(c => c.status === 'visited').length,
        bucketListCount: countries.filter(c => c.status === 'bucketlist').length,
        worldPercentage: Number(((countries.filter(c => c.status === 'visited').length / 195) * 100).toFixed(1)),
        continentsExplored: 1,
        totalContinents: 7,
        explorerRank: countries.filter(c => c.status === 'visited').length >= 10 ? 'World Voyager' : 'Global Explorer',
        rankEmoji: '✈️',
        nextRankThreshold: 10
      },
      updatedAt: new Date().toISOString()
    }
  });
}
