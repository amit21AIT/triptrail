import { Router } from 'express';
import { generateAIBlueprints } from '../controllers/aiController.js';
import { optionalAuth } from '../middleware/auth.js';
import { aiLimiter } from '../middleware/rateLimiters.js';

export const aiRouter = Router();

aiRouter.post('/generate', aiLimiter, optionalAuth, generateAIBlueprints);
