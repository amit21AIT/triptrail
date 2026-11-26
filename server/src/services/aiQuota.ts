import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import type { Request, Response } from 'express';
import { prisma } from '../db.js';
import { env } from '../config/env.js';

const DAILY_LIMIT = 5;
const DEVICE_COOKIE = 'tt_ai_device';
const COOKIE_AGE_MS = 365 * 24 * 60 * 60 * 1000;

export class AIQuotaExceeded extends Error {
  constructor() {
    super('You have used all 5 AI trip generations for today. Your limit resets at 00:00 UTC.');
  }
}

function sign(value: string): string {
  return createHmac('sha256', env.JWT_SECRET).update(value).digest('hex');
}

function readDeviceId(req: Request, res: Response): string {
  const raw = req.cookies?.[DEVICE_COOKIE];
  if (typeof raw === 'string') {
    const [id, signature] = raw.split('.');
    if (id && /^[a-f0-9-]{36}$/.test(id) && signature && /^[a-f0-9]{64}$/.test(signature)) {
      const expected = Buffer.from(sign(id), 'hex');
      if (timingSafeEqual(expected, Buffer.from(signature, 'hex'))) return id;
    }
  }

  const id = randomUUID();
  const value = `${id}.${sign(id)}`;
  req.cookies ??= {};
  req.cookies[DEVICE_COOKIE] = value;
  res.cookie(DEVICE_COOKIE, value, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: COOKIE_AGE_MS,
    path: '/api'
  });
  return id;
}

function scopesFor(req: Request, res: Response): string[] {
  const accountId = req.user!.id;
  const cookieDevice = readDeviceId(req, res);
  const fingerprint = req.header('x-device-fingerprint')?.trim() || '';
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const scopes = [
    `account:${sign(accountId)}`,
    `email:${sign(req.user!.email.trim().toLowerCase())}`,
    `device:${sign(cookieDevice)}`,
    `ip:${sign(ip)}`
  ];
  if (/^[a-zA-Z0-9_-]{8,160}$/.test(fingerprint) && fingerprint !== 'fallback_device_token') {
    scopes.push(`fingerprint:${sign(fingerprint)}`);
  }
  return scopes.sort();
}

function todayUTC(): { day: string; resetAt: string } {
  const day = new Date().toISOString().slice(0, 10);
  const resetAt = new Date(Date.parse(`${day}T00:00:00.000Z`) + 86_400_000).toISOString();
  return { day, resetAt };
}

export async function getAIQuota(req: Request, res: Response) {
  const scopes = scopesFor(req, res);
  const { day, resetAt } = todayUTC();
  const counters = await prisma.aIDailyUsage.findMany({ where: { day, scopeKey: { in: scopes } } });
  const used = Math.max(0, ...counters.map(counter => counter.count));
  return { limit: DAILY_LIMIT, used, remaining: Math.max(0, DAILY_LIMIT - used), resetAt };
}

export async function reserveAIGeneration(req: Request, res: Response) {
  const scopes = scopesFor(req, res);
  const { day, resetAt } = todayUTC();
  await prisma.$transaction(async tx => {
    // PostgreSQL locks each matching row while updating it. Sorted scopes
    // prevent deadlocks, and the transaction rolls every counter back if any
    // account/device/network scope has already reached the limit.
    for (const scopeKey of scopes) {
      const updated = await tx.$queryRaw<{ count: number }[]>`
        INSERT INTO "AIDailyUsage" ("id", "scopeKey", "day", "count", "createdAt", "updatedAt")
        VALUES (${randomUUID()}, ${scopeKey}, ${day}, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        ON CONFLICT ("scopeKey", "day") DO UPDATE
        SET "count" = "AIDailyUsage"."count" + 1, "updatedAt" = CURRENT_TIMESTAMP
        WHERE "AIDailyUsage"."count" < ${DAILY_LIMIT}
        RETURNING "count"
      `;
      if (updated.length !== 1) throw new AIQuotaExceeded();
    }
  });
  return { remaining: (await getAIQuota(req, res)).remaining, resetAt };
}

export async function releaseAIGeneration(req: Request, res: Response): Promise<void> {
  const scopes = scopesFor(req, res);
  const { day } = todayUTC();
  await prisma.$transaction(
    scopes.map(scopeKey =>
      prisma.aIDailyUsage.updateMany({
        where: { scopeKey, day, count: { gt: 0 } },
        data: { count: { decrement: 1 } }
      })
    )
  ).catch(() => {});
}
