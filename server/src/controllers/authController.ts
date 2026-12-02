import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createHash, randomInt, randomUUID } from 'node:crypto';
import { OAuth2Client } from 'google-auth-library';
import { z } from 'zod';
import { prisma } from '../db.js';
import { env } from '../config/env.js';
import { demoEmail } from '../middleware/auth.js';

import { sendOtpVerificationEmail } from '../services/emailService.js';

const googleOAuthClient = new OAuth2Client();

const sendOtpSchema = z.object({
  email: z.string().email('Invalid email address'),
  name: z.string().optional()
});

const verifyOtpSchema = z.object({
  email: z.string().email('Invalid email address'),
  otp: z.string().length(6, 'OTP must be exactly 6 digits')
});

const registerSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters long'),
  otp: z.string().min(6, '6-digit OTP code is required'),
  homeCountry: z.string().optional().default('IN'),
  phone: z.string().optional(),
  avatarUrl: z.string().optional(),
  bio: z.string().optional()
});

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required')
});

const googleAuthSchema = z.object({
  // The raw Google Identity Services credential (signed JWT) — NOT user-controlled data
  credential: z.string().min(10, 'Invalid Google credential token').optional(),
  accessToken: z.string().min(10, 'Invalid Google access token').optional(),
  homeCountry: z.string().optional()
}).refine(value => !!(value.credential || value.accessToken), 'Google credential is required');

const updateProfileSchema = z.object({
  name: z.string().trim().min(1, 'Name cannot be empty').max(100).optional(),
  avatarUrl: z.string().nullable().optional(),
  phone: z.string().max(40).nullable().optional(),
  bio: z.string().max(1000).nullable().optional(),
  homeCity: z.string().max(150).nullable().optional(),
  homeCountry: z.string().max(10).nullable().optional(),
  preferredCurrency: z.string().max(30).nullable().optional(),
  favoriteVibes: z.array(z.string()).nullable().optional(),
  isProfileCompleted: z.boolean().optional()
});

function getAuthCookieOptions() {
  const isProd = env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: (isProd ? 'none' : 'lax') as 'none' | 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000
  };
}

function generateAtlasShareHash(): string {
  const chars = '23456789abcdefghjkmnpqrstuvwxyz';
  let hash = 'at_';
  for (let i = 0; i < 10; i++) {
    hash += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return hash;
}

async function generateUniqueAtlasShareHash(): Promise<string> {
  for (let attempt = 0; attempt < 20; attempt++) {
    const candidate = generateAtlasShareHash();
    const existing = await prisma.user.findUnique({ where: { atlasShareHash: candidate } });
    if (!existing) return candidate;
  }
  return `at_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

function normalizeCurrencyCode(raw?: string | null): string {
  if (!raw) return 'INR';
  const clean = raw.trim().slice(0, 3).toUpperCase();
  return /^[A-Z]{3}$/.test(clean) ? clean : 'INR';
}

function generateCleanUsername(name: string, email?: string): string {
  const base = name || (email ? email.split('@')[0] : 'traveler');
  let clean = base.toLowerCase().trim().replace(/[^a-z0-9]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '');
  if (!clean || clean.length < 2) clean = 'traveler';
  return clean;
}

async function generateAvailableUsername(name: string, email: string, excludeUserId?: string): Promise<string> {
  const base = generateCleanUsername(name, email).slice(0, 40);
  const existingBase = await prisma.user.findUnique({ where: { username: base } });
  if (!existingBase || existingBase.id === excludeUserId) return base;

  // Email-derived suffixes are stable across retries but do not expose the
  // address itself. The loop also handles the extremely unlikely hash clash.
  const suffix = createHash('sha256').update(email.toLowerCase()).digest('hex').slice(0, 8);
  for (let attempt = 0; attempt < 100; attempt++) {
    const candidate = `${base}_${suffix}${attempt === 0 ? '' : `_${attempt}`}`;
    const existing = await prisma.user.findUnique({ where: { username: candidate } });
    if (!existing || existing.id === excludeUserId) return candidate;
  }

  throw new Error('Could not allocate a unique username');
}

function createToken(user: { id: string; email: string; name: string }): string {
  return jwt.sign(
    { id: user.id, email: user.email, name: user.name },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN as any }
  );
}

async function recordSignIn(userId: string, method: 'password' | 'google' | 'register' = 'password') {
  await prisma.user.update({
    where: { id: userId },
    data: { loginCount: { increment: 1 }, lastLoginAt: new Date() },
  });
  void prisma.productEvent.create({
    data: {
      id: randomUUID(),
      userId,
      feature: 'auth',
      kind: 'login',
      action: method,
    },
  }).catch(() => {});
}

function sanitizeUser(user: any) {
  const { passwordHash: _passwordHash, salt: _salt, loginCount: _loginCount, lastLoginAt: _lastLoginAt, ...safeUser } = user;
  let favoriteVibes: string[] = [];
  try {
    favoriteVibes = typeof safeUser.favoriteVibes === 'string' ? JSON.parse(safeUser.favoriteVibes) : (safeUser.favoriteVibes || []);
  } catch {
    favoriteVibes = [];
  }
  return {
    ...safeUser,
    avatarUrl: safeUser.avatarUrl ?? undefined,
    phone: safeUser.phone ?? undefined,
    bio: safeUser.bio ?? undefined,
    homeCity: safeUser.homeCity ?? undefined,
    homeCountry: safeUser.homeCountry || 'IN',
    preferredCurrency: normalizeCurrencyCode(safeUser.preferredCurrency),
    emailVerifiedAt: safeUser.emailVerifiedAt
      ? (typeof safeUser.emailVerifiedAt === 'string' ? safeUser.emailVerifiedAt : safeUser.emailVerifiedAt.toISOString())
      : undefined,
    createdAt: safeUser.createdAt
      ? (typeof safeUser.createdAt === 'string' ? safeUser.createdAt : safeUser.createdAt.toISOString())
      : new Date().toISOString(),
    updatedAt: safeUser.updatedAt
      ? (typeof safeUser.updatedAt === 'string' ? safeUser.updatedAt : safeUser.updatedAt.toISOString())
      : new Date().toISOString(),
    atlasShareHash: safeUser.atlasShareHash || (safeUser.id ? `at_${safeUser.id.replace(/[^a-z0-9]/gi, '').slice(-8)}` : undefined),
    username: safeUser.username || generateCleanUsername(safeUser.name, safeUser.email),
    favoriteVibes
  };
}

/**
 * Send OTP endpoint
 * 1. Checks if email is already registered (rejects duplicates).
 * 2. Generates 6-digit OTP code with 10-minute expiry.
 * 3. Sends OTP via transactional email service.
 */
export async function sendOtp(req: Request, res: Response): Promise<void> {
  const body = sendOtpSchema.parse(req.body);
  const cleanEmail = body.email.trim().toLowerCase();

  // Prevent duplicate accounts
  const existingUser = await prisma.user.findUnique({
    where: { email: cleanEmail }
  });

  if (existingUser) {
    res.status(400).json({
      success: false,
      error: 'An account with this email address already exists. Please sign in instead.'
    });
    return;
  }

  // Generate 6-digit OTP
  const otpCode = randomInt(100000, 1000000).toString();
  const salt = await bcrypt.genSalt(10);
  const otpHash = await bcrypt.hash(otpCode, salt);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

  await prisma.emailOtp.upsert({
    where: { email: cleanEmail },
    update: {
      otpHash,
      attempts: 0,
      expiresAt
    },
    create: {
      email: cleanEmail,
      otpHash,
      attempts: 0,
      expiresAt
    }
  });

  try {
    await sendOtpVerificationEmail({
      toEmail: cleanEmail,
      otpCode,
      recipientName: body.name
    });
  } catch (emailErr: any) {
    console.error(`[OTP SEND ERROR]`, emailErr?.message || emailErr);
    res.status(503).json({
      success: false,
      error: env.NODE_ENV === 'production'
        ? 'Could not send verification email right now. Please sign in with Google or try again shortly.'
        : (emailErr?.message || 'Failed to send verification email. Please check your email address.')
    });
    return;
  }

  res.status(200).json({
    success: true,
    message: `Verification code sent to ${cleanEmail}`
  });
}

/**
 * Verify OTP endpoint (standalone verification)
 */
export async function verifyOtp(req: Request, res: Response): Promise<void> {
  const body = verifyOtpSchema.parse(req.body);
  const cleanEmail = body.email.trim().toLowerCase();

  const record = await prisma.emailOtp.findUnique({
    where: { email: cleanEmail }
  });

  if (!record || record.expiresAt < new Date()) {
    res.status(400).json({
      success: false,
      error: 'Verification code has expired or is invalid. Please request a new one.'
    });
    return;
  }

  if (record.attempts >= 5) {
    res.status(400).json({
      success: false,
      error: 'Too many incorrect attempts. Please request a new verification code.'
    });
    return;
  }

  const isMatch = await bcrypt.compare(body.otp.trim(), record.otpHash);
  if (!isMatch) {
    await prisma.emailOtp.update({
      where: { email: cleanEmail },
      data: { attempts: { increment: 1 } }
    });
    res.status(400).json({
      success: false,
      error: 'Incorrect verification code. Please check your email and try again.'
    });
    return;
  }

  res.status(200).json({
    success: true,
    message: 'Email address successfully verified.'
  });
}

/**
 * Complete Registration with Verified OTP
 */
export async function register(req: Request, res: Response): Promise<void> {
  const body = registerSchema.parse(req.body);
  const cleanEmail = body.email.trim().toLowerCase();

  // 1. Check duplicate user
  const existing = await prisma.user.findUnique({
    where: { email: cleanEmail }
  });

  if (existing) {
    res.status(400).json({
      success: false,
      error: 'An account with this email address already exists. Please sign in instead.'
    });
    return;
  }

  // 2. Verify OTP
  const otpRecord = await prisma.emailOtp.findUnique({
    where: { email: cleanEmail }
  });

  if (!otpRecord || otpRecord.expiresAt < new Date()) {
    res.status(400).json({
      success: false,
      error: 'Verification code has expired or was not found. Please request a new code.'
    });
    return;
  }

  if (otpRecord.attempts >= 5) {
    res.status(400).json({
      success: false,
      error: 'Too many failed attempts. Please request a new verification code.'
    });
    return;
  }

  const isOtpValid = await bcrypt.compare(body.otp.trim(), otpRecord.otpHash);
  if (!isOtpValid) {
    await prisma.emailOtp.update({
      where: { email: cleanEmail },
      data: { attempts: { increment: 1 } }
    });
    res.status(400).json({
      success: false,
      error: 'Incorrect verification code. Please check your email and try again.'
    });
    return;
  }

  // 3. Create User Account
  const salt = await bcrypt.genSalt(12);
  const passwordHash = await bcrypt.hash(body.password, salt);
  const username = await generateAvailableUsername(body.name, cleanEmail);
  const atlasShareHash = await generateUniqueAtlasShareHash();

  const newUser = await prisma.user.create({
    data: {
      email: cleanEmail,
      name: body.name.trim(),
      username,
      atlasShareHash,
      loginCount: 1,
      lastLoginAt: new Date(),
      passwordHash,
      salt,
      homeCountry: body.homeCountry,
      phone: body.phone || null,
      avatarUrl: body.avatarUrl || null,
      bio: body.bio || null,
      isProfileCompleted: false,
      isEmailVerified: true,
      emailVerifiedAt: new Date()
    }
  });

  // 4. Clean up used OTP and log initial sign-in event
  await prisma.emailOtp.delete({
    where: { email: cleanEmail }
  }).catch(() => {});
  void prisma.productEvent.create({
    data: {
      id: randomUUID(),
      userId: newUser.id,
      feature: 'auth',
      kind: 'login',
      action: 'register',
    },
  }).catch(() => {});

  const token = createToken(newUser);

  res.cookie('token', token, getAuthCookieOptions());

  res.status(201).json({
    success: true,
    user: sanitizeUser(newUser),
    token
  });
}

export async function login(req: Request, res: Response): Promise<void> {
  const body = loginSchema.parse(req.body);
  const cleanEmail = body.email.trim().toLowerCase();

  if (cleanEmail === demoEmail) {
    res.status(401).json({ success: false, error: 'Invalid email or password' });
    return;
  }
  const user = await prisma.user.findUnique({
    where: { email: cleanEmail }
  });

  if (!user || !user.passwordHash) {
    res.status(401).json({
      success: false,
      error: user && !user.passwordHash
        ? 'This account uses Google Sign-In. Please click "Continue with Google" to sign in.'
        : 'Invalid email or password'
    });
    return;
  }

  const isMatch = await bcrypt.compare(body.password, user.passwordHash);
  if (!isMatch) {
    res.status(401).json({
      success: false,
      error: 'Invalid email or password'
    });
    return;
  }

  const token = createToken(user);
  await recordSignIn(user.id, 'password');

  res.cookie('token', token, getAuthCookieOptions());

  res.json({
    success: true,
    user: sanitizeUser(user),
    token
  });
}

export async function googleLogin(req: Request, res: Response): Promise<void> {
  const body = googleAuthSchema.parse(req.body);
  const allowedClientIds = (env.GOOGLE_CLIENT_ID || '')
    .split(',')
    .map(id => id.trim())
    .filter(Boolean);

  // Verify either a signed Google ID token or the OAuth access token used by
  // the popup flow. Never trust profile fields submitted by the browser.
  let payload: { email?: string; name?: string; picture?: string; email_verified?: boolean };
  try {
    let p: typeof payload | undefined;
    if (body.credential) {
      const ticket = await googleOAuthClient.verifyIdToken({
        idToken: body.credential,
        audience: allowedClientIds.length > 0 ? allowedClientIds : undefined
      });
      p = ticket.getPayload() || undefined;
    } else if (body.accessToken) {
      const info = await googleOAuthClient.getTokenInfo(body.accessToken);
      if (!info.aud || !allowedClientIds.includes(info.aud)) {
        throw new Error('Wrong Google OAuth client');
      }
      const response = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${body.accessToken}` },
        signal: AbortSignal.timeout(8000)
      });
      if (!response.ok) throw new Error('Google profile lookup failed');
      p = await response.json() as typeof payload;
    }
    if (!p || !p.email) {
      res.status(401).json({ success: false, error: 'Google token verification failed: no email in payload' });
      return;
    }
    if (p.email_verified !== true) {
      res.status(401).json({ success: false, error: 'Google account email is not verified' });
      return;
    }
    payload = p;
  } catch {
    console.warn('[Google Auth] Credential verification failed');
    res.status(401).json({
      success: false,
      error: 'Invalid Google credential. Please sign in again.'
    });
    return;
  }

  const cleanEmail = payload.email!.trim().toLowerCase();
  if (cleanEmail === demoEmail) {
    res.status(401).json({ success: false, error: 'Invalid Google credential.' });
    return;
  }

  let user = await prisma.user.findUnique({
    where: { email: cleanEmail }
  });

  if (!user) {
    const rawName = (payload.name || cleanEmail.split('@')[0]).trim();
    const username = await generateAvailableUsername(rawName, cleanEmail);
    const atlasShareHash = await generateUniqueAtlasShareHash();
    user = await prisma.user.create({
      data: {
        email: cleanEmail,
        name: rawName,
        username,
        atlasShareHash,
        avatarUrl: payload.picture || null,
        homeCountry: body.homeCountry || 'IN',
        isProfileCompleted: false,
        isEmailVerified: true,
        emailVerifiedAt: new Date()
      }
    });
  } else {
    const updates: any = {};
    if (payload.picture && !user.avatarUrl) updates.avatarUrl = payload.picture;
    if (!user.isEmailVerified) {
      updates.isEmailVerified = true;
      updates.emailVerifiedAt = new Date();
    }
    if (!user.atlasShareHash) updates.atlasShareHash = await generateUniqueAtlasShareHash();
    if (!user.username) updates.username = await generateAvailableUsername(user.name, user.email, user.id);

    if (Object.keys(updates).length > 0) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: updates
      });
    }
  }

  const token = createToken(user);
  await recordSignIn(user.id, 'google');

  res.cookie('token', token, getAuthCookieOptions());

  res.json({
    success: true,
    user: sanitizeUser(user),
    token
  });
}

export async function demoLogin(_req: Request, res: Response): Promise<void> {
  let demoUser = await prisma.user.findUnique({
    where: { email: demoEmail }
  });

  if (!demoUser) {
    const username = await generateAvailableUsername('elena', demoEmail);
    const existingDemoHash = await prisma.user.findUnique({ where: { atlasShareHash: 'at_elena_voyage' } });
    const atlasShareHash = existingDemoHash ? await generateUniqueAtlasShareHash() : 'at_elena_voyage';

    demoUser = await prisma.user.create({
      data: {
        email: demoEmail,
        name: 'Elena Rostova',
        username,
        atlasShareHash,
        avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
        bio: 'Travel photographer & slow-travel enthusiast exploring offbeat alleys, mountain sunrises & local food.',
        homeCity: 'Zurich, Switzerland',
        homeCountry: 'CH',
        phone: '+41 44 668 1800',
        isProfileCompleted: true,
        isEmailVerified: true,
        emailVerifiedAt: new Date(),
        preferredCurrency: 'EUR',
        favoriteVibes: JSON.stringify(['Beach & Coastal', 'Food & Culinary', 'Connect with Nature', 'History & Culture'])
      }
    });
  }

  const token = createToken(demoUser);

  res.cookie('token', token, getAuthCookieOptions());

  res.json({
    success: true,
    user: sanitizeUser(demoUser),
    token
  });
}

export async function getMe(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, error: 'Not authenticated' });
    return;
  }

  const user = await prisma.user.findUnique({
    where: { id: req.user.id }
  });

  if (!user) {
    res.status(404).json({ success: false, error: 'User not found' });
    return;
  }

  res.json({
    success: true,
    user: sanitizeUser(user)
  });
}

export async function updateProfile(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, error: 'Not authenticated' });
    return;
  }

  const body = updateProfileSchema.parse(req.body);
  const updateData: Record<string, any> = {};

  if (body.name !== undefined) updateData.name = body.name.trim();
  if (body.avatarUrl !== undefined) updateData.avatarUrl = body.avatarUrl || null;
  if (body.phone !== undefined) updateData.phone = body.phone?.trim() || null;
  if (body.bio !== undefined) updateData.bio = body.bio?.trim() ?? null;
  if (body.homeCity !== undefined) updateData.homeCity = body.homeCity?.trim() || null;
  if (body.homeCountry !== undefined && body.homeCountry) updateData.homeCountry = body.homeCountry.trim().toUpperCase();
  if (body.preferredCurrency !== undefined && body.preferredCurrency) {
    updateData.preferredCurrency = normalizeCurrencyCode(body.preferredCurrency);
  }
  if (body.favoriteVibes !== undefined && body.favoriteVibes !== null) {
    updateData.favoriteVibes = JSON.stringify(body.favoriteVibes);
  }
  if (body.isProfileCompleted !== undefined) {
    updateData.isProfileCompleted = body.isProfileCompleted;
  }

  const updated = await prisma.user.update({
    where: { id: req.user.id },
    data: updateData
  });

  res.json({
    success: true,
    user: sanitizeUser(updated)
  });
}

export async function logout(_req: Request, res: Response): Promise<void> {
  const { maxAge: _maxAge, ...clearOpts } = getAuthCookieOptions();
  res.clearCookie('token', clearOpts);
  res.json({ success: true, message: 'Logged out successfully' });
}
