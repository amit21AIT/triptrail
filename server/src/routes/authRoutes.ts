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
import { requireAuth } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimiters.js';

export const authRouter = Router();

authRouter.post('/send-otp', authLimiter, sendOtp);
authRouter.post('/verify-otp', authLimiter, verifyOtp);
authRouter.post('/register', authLimiter, register);
authRouter.post('/login', authLimiter, login);
authRouter.post('/google', authLimiter, googleLogin);
authRouter.post('/demo', authLimiter, demoLogin);
authRouter.get('/me', requireAuth, getMe);
authRouter.put('/profile', requireAuth, updateProfile);
authRouter.post('/logout', logout);

