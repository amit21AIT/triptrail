import { Router } from 'express';
import {
  getTrackedCountries,
  syncTrackedCountries,
  deleteTrackedCountry,
  getPublicAtlasProfile
} from '../controllers/trackerController.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export const trackerRouter = Router();

// Public route for shared atlas profiles
trackerRouter.get('/public/:identifier', asyncHandler(getPublicAtlasProfile));

trackerRouter.get('/countries', requireAuth, asyncHandler(getTrackedCountries));
trackerRouter.post('/countries', requireAuth, asyncHandler(syncTrackedCountries));
trackerRouter.delete('/countries/:countryCode', requireAuth, asyncHandler(deleteTrackedCountry));
