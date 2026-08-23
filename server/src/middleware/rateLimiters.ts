import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

// General API Rate Limiter
export const apiLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX_REQUESTS,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Too many requests from this IP, please try again after 15 minutes.'
  }
});

// Strict Auth Rate Limiter (Brute-force protection on Login/Register)
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25, // 25 attempts per 15 min
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Too many authentication attempts. Please try again in 15 minutes.'
  }
});

// AI Generation Rate Limiter (Quota & Cost protection)
export const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.AI_RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'AI generation rate limit reached. Please wait a few minutes before generating more blueprints.'
  }
});
