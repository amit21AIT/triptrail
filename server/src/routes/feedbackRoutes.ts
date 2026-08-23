import { Router } from 'express';
import { submitFeedback } from '../controllers/feedbackController.js';
import { optionalAuth } from '../middleware/auth.js';

export const feedbackRouter = Router();

feedbackRouter.post('/', optionalAuth, submitFeedback);
