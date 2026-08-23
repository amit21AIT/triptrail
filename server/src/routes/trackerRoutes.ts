import { Router } from 'express';
import {
  getTrackedCountries,
  syncTrackedCountries,
  deleteTrackedCountry,
  getPublicAtlasProfile
} from '../controllers/trackerController.js';
import { requireAuth } from '../middleware/auth.js';

export const trackerRouter = Router();

// Public route for shared atlas profiles
trackerRouter.get('/public/:identifier', getPublicAtlasProfile);

trackerRouter.get('/countries', requireAuth, getTrackedCountries);
trackerRouter.post('/countries', requireAuth, syncTrackedCountries);
trackerRouter.delete('/countries/:countryCode', requireAuth, deleteTrackedCountry);
