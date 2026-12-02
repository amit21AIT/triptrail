import { Router } from 'express';
import {
  getTrackedCountries,
  syncTrackedCountries,
  deleteTrackedCountry,
  getAtlasSharing, updateAtlasSharing, getPublicAtlasProfile
} from '../controllers/trackerController.js';
import { requireAuth, requireWritableAccount } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export const trackerRouter = Router();

// Public route for shared atlas profiles
trackerRouter.get('/public/:identifier', asyncHandler(getPublicAtlasProfile));

trackerRouter.get('/sharing', requireAuth, asyncHandler(getAtlasSharing));
trackerRouter.put('/sharing', requireAuth, requireWritableAccount, asyncHandler(updateAtlasSharing));

trackerRouter.get('/countries', requireAuth, asyncHandler(getTrackedCountries));
trackerRouter.post('/countries', requireAuth, requireWritableAccount, asyncHandler(syncTrackedCountries));
trackerRouter.delete('/countries/:countryCode', requireAuth, requireWritableAccount, asyncHandler(deleteTrackedCountry));
