import { Router } from 'express';
import { generateAIBlueprints, getAIBlueprintQuota } from '../controllers/aiController.js';
import { requireAuth } from '../middleware/auth.js';
import { aiLimiter } from '../middleware/rateLimiters.js';

export const aiRouter = Router();

aiRouter.get('/quota', requireAuth, getAIBlueprintQuota);
aiRouter.post('/generate', aiLimiter, requireAuth, generateAIBlueprints);
