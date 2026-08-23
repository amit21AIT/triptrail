import { Router } from 'express';
import { generateAIBlueprints, getAICredits } from '../controllers/aiController.js';
import { optionalAuth } from '../middleware/auth.js';
import { aiLimiter } from '../middleware/rateLimiters.js';

export const aiRouter = Router();

aiRouter.get('/credits', optionalAuth, getAICredits);
aiRouter.post('/generate', aiLimiter, optionalAuth, generateAIBlueprints);
