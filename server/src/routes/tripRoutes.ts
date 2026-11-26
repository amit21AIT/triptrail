import { Router } from 'express';
import {
  getUserTrips,
  getTripById,
  saveTrip,
  deleteTrip,
  getPublicTrip
} from '../controllers/tripController.js';
import { requireAuth, optionalAuth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export const tripRouter = Router();

// Public share route (optional auth allows owners to preview their own private link)
tripRouter.get('/public/:shareSlug', optionalAuth, asyncHandler(getPublicTrip));

// Save and retrieve trip routes
tripRouter.get('/', requireAuth, asyncHandler(getUserTrips));
tripRouter.get('/:id', optionalAuth, asyncHandler(getTripById));
tripRouter.post('/', requireAuth, asyncHandler(saveTrip));
tripRouter.put('/:id', requireAuth, asyncHandler(saveTrip));
tripRouter.delete('/:id', requireAuth, asyncHandler(deleteTrip));
