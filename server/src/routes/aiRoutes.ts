import { Router } from 'express';
import { generateAIBlueprints, getAIBlueprintQuota } from '../controllers/aiController.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { aiLimiter } from '../middleware/rateLimiters.js';

export const aiRouter = Router();

aiRouter.get('/quota', requireAuth, asyncHandler(getAIBlueprintQuota));
aiRouter.post('/generate', aiLimiter, requireAuth, asyncHandler(generateAIBlueprints));
