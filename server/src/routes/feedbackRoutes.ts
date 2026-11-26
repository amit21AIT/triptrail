import { Router } from 'express';
import { submitFeedback } from '../controllers/feedbackController.js';
import { optionalAuth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export const feedbackRouter = Router();

feedbackRouter.post('/', optionalAuth, asyncHandler(submitFeedback));
