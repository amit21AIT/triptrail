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

// Protected routes (require auth token)
tripRouter.get('/', requireAuth, getUserTrips);
tripRouter.get('/:id', optionalAuth, getTripById);
tripRouter.post('/', requireAuth, saveTrip);
tripRouter.put('/:id', requireAuth, saveTrip);
tripRouter.delete('/:id', requireAuth, deleteTrip);
