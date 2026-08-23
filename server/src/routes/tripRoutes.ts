import { Router } from 'express';
import {
  getUserTrips,
  getTripById,
  saveTrip,
  deleteTrip,
  getPublicTrip
} from '../controllers/tripController.js';
import { requireAuth, optionalAuth } from '../middleware/auth.js';

export const tripRouter = Router();

// Public share route (no auth required)
tripRouter.get('/public/:shareSlug', getPublicTrip);

// Save and retrieve trip routes
tripRouter.get('/', requireAuth, getUserTrips);
tripRouter.get('/:id', optionalAuth, getTripById);
tripRouter.post('/', optionalAuth, saveTrip);
tripRouter.put('/:id', optionalAuth, saveTrip);
tripRouter.delete('/:id', requireAuth, deleteTrip);
