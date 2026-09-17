import { Router, type Request, type Response, type NextFunction } from 'express';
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
const safe = (handler: (req: Request, res: Response) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) => { void handler(req, res).catch(next); };

authRouter.post('/send-otp', authLimiter, safe(sendOtp));
authRouter.post('/verify-otp', authLimiter, safe(verifyOtp));
authRouter.post('/register', authLimiter, safe(register));
authRouter.post('/login', authLimiter, safe(login));
authRouter.post('/google', authLimiter, safe(googleLogin));
authRouter.post('/demo', authLimiter, safe(demoLogin));
authRouter.get('/me', requireAuth, safe(getMe));
authRouter.put('/profile', requireAuth, safe(updateProfile));
authRouter.post('/logout', safe(logout));
