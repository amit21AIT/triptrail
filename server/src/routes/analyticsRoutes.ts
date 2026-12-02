import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { trackedActions, trackedFeatures, type TrackedAction } from '../analytics.js';
import { prisma } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const event = z.object({
  id: z.string().uuid(),
  feature: z.enum(trackedFeatures),
  kind: z.enum(['view', 'click', 'heartbeat']),
  action: z.string().max(32).optional(),
}).strict().refine(item => item.kind === 'click'
  ? !!item.action && Object.hasOwn(trackedActions, item.action) &&
    trackedActions[item.action as TrackedAction] === item.feature
  : item.action === undefined);
const payload = z.object({ events: z.array(event).min(1).max(20) }).strict();

export const analyticsRouter = Router();
analyticsRouter.post('/', requireAuth, rateLimit({
  windowMs: 60_000,
  limit: 20,
  keyGenerator: req => req.user?.id ?? req.ip ?? 'unidentified',
}), asyncHandler(async (req, res) => {
  const user = req.user!;
  if (user.email.toLowerCase() === 'demo@roamcanvas.app') {
    res.sendStatus(204);
    return;
  }
  const { events } = payload.parse(req.body);
  await prisma.productEvent.createMany({
    data: events.map(item => ({ ...item, userId: user.id })),
    skipDuplicates: true,
  });
  res.sendStatus(204);
}));
