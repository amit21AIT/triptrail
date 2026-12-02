import { Router } from 'express';
import {
  getUserTrips,
  getTripById,
  saveTrip,
  deleteTrip,
  getPublicTrip
} from '../controllers/tripController.js';
import { requireAuth, requireWritableAccount } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export const tripRouter = Router();

// Public sharing returns only the explicitly shared view.
tripRouter.get('/public/:shareSlug', asyncHandler(getPublicTrip));

// Save and retrieve trip routes
tripRouter.get('/', requireAuth, asyncHandler(getUserTrips));
tripRouter.get('/:id', requireAuth, asyncHandler(getTripById));
tripRouter.post('/', requireAuth, requireWritableAccount, asyncHandler(saveTrip));
tripRouter.put('/:id', requireAuth, requireWritableAccount, asyncHandler(saveTrip));
tripRouter.delete('/:id', requireAuth, requireWritableAccount, asyncHandler(deleteTrip));
