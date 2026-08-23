import { Router } from 'express';
import {
  getTrackedCountries,
  syncTrackedCountries,
  deleteTrackedCountry,
  getPublicAtlasProfile
} from '../controllers/trackerController.js';
import { requireAuth, optionalAuth } from '../middleware/auth.js';

export const trackerRouter = Router();

// Public route for shared atlas profiles
trackerRouter.get('/public/:identifier', getPublicAtlasProfile);

trackerRouter.get('/countries', optionalAuth, getTrackedCountries);
trackerRouter.post('/countries', optionalAuth, syncTrackedCountries);
trackerRouter.delete('/countries/:countryCode', requireAuth, deleteTrackedCountry);
