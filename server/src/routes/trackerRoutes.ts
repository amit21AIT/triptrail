import { Router } from 'express';
import {
  getTrackedCountries,
  syncTrackedCountries,
  deleteTrackedCountry
} from '../controllers/trackerController.js';
import { requireAuth } from '../middleware/auth.js';

export const trackerRouter = Router();

trackerRouter.get('/countries', requireAuth, getTrackedCountries);
trackerRouter.post('/countries', requireAuth, syncTrackedCountries);
trackerRouter.delete('/countries/:countryCode', requireAuth, deleteTrackedCountry);
