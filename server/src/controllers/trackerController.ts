import { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';

const syncCountrySchema = z.object({
  countryCode: z.string().min(2).max(2).toUpperCase(),
  countryName: z.string().min(1),
  status: z.enum(['visited', 'bucketlist', 'transit']).default('visited'),
  visitedYear: z.number().int().optional(),
  notes: z.string().optional(),
  flagEmoji: z.string().optional()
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
  const userId = req.user?.id;
  if (!userId) {
    res.status(401).json({ success: false, error: 'Unauthorized' });
    return;
  }

  const body = bulkSyncSchema.parse(req.body);

  // Upsert all countries in transaction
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
