import { Router } from 'express';
import {
  sendOtp,
  verifyOtp,
  register,
  login,
  googleLogin,
  demoLogin,
  getMe,
  updateProfile,
  logout
} from '../controllers/authController.js';
import { requireAuth, requireWritableAccount } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authLimiter } from '../middleware/rateLimiters.js';

export const authRouter = Router();

authRouter.post('/send-otp', authLimiter, asyncHandler(sendOtp));
authRouter.post('/verify-otp', authLimiter, asyncHandler(verifyOtp));
authRouter.post('/register', authLimiter, asyncHandler(register));
authRouter.post('/login', authLimiter, asyncHandler(login));
authRouter.post('/google', authLimiter, asyncHandler(googleLogin));
authRouter.post('/demo', authLimiter, asyncHandler(demoLogin));
authRouter.get('/me', requireAuth, asyncHandler(getMe));
authRouter.put('/profile', requireAuth, requireWritableAccount, asyncHandler(updateProfile));
authRouter.post('/logout', asyncHandler(logout));
