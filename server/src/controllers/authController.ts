import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import { z } from 'zod';
import { prisma } from '../db.js';
import { env } from '../config/env.js';

const googleOAuthClient = new OAuth2Client();

const registerSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters long'),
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
  credential: z.string().min(10, 'Invalid Google credential token'),
  homeCountry: z.string().optional()
});

const updateProfileSchema = z.object({
  name: z.string().min(1).optional(),
  avatarUrl: z.string().optional(),
  phone: z.string().optional(),
  bio: z.string().optional(),
  homeCity: z.string().optional(),
  homeCountry: z.string().optional(),
  preferredCurrency: z.string().optional(),
  favoriteVibes: z.array(z.string()).optional(),
  isProfileCompleted: z.boolean().optional()
});

function generateAtlasShareHash(): string {
  const chars = '23456789abcdefghjkmnpqrstuvwxyz';
  let hash = 'at_';
  for (let i = 0; i < 10; i++) {
    hash += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return hash;
}

function generateCleanUsername(name: string, email?: string): string {
  const base = name || (email ? email.split('@')[0] : 'traveler');
  let clean = base.toLowerCase().trim().replace(/[^a-z0-9]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '');
  if (!clean || clean.length < 2) clean = 'traveler';
  return clean;
}

function createToken(user: { id: string; email: string; name: string }): string {
  return jwt.sign(
    { id: user.id, email: user.email, name: user.name },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN as any }
  );
}

function sanitizeUser(user: any) {
  const { passwordHash, salt, ...safeUser } = user;
  let favoriteVibes = [];
  try {
    favoriteVibes = typeof safeUser.favoriteVibes === 'string' ? JSON.parse(safeUser.favoriteVibes) : (safeUser.favoriteVibes || []);
  } catch {
    favoriteVibes = [];
  }
  return {
    ...safeUser,
    atlasShareHash: safeUser.atlasShareHash || (safeUser.id ? `at_${safeUser.id.replace(/[^a-z0-9]/gi, '').slice(-8)}` : undefined),
    username: safeUser.username || generateCleanUsername(safeUser.name, safeUser.email),
    favoriteVibes
  };
}

export async function register(req: Request, res: Response): Promise<void> {
  const body = registerSchema.parse(req.body);
  const cleanEmail = body.email.trim().toLowerCase();

  const existing = await prisma.user.findUnique({
    where: { email: cleanEmail }
  });

  if (existing) {
    res.status(400).json({
      success: false,
      error: 'An account with this email already exists'
    });
    return;
  }

  const salt = await bcrypt.genSalt(12);
  const passwordHash = await bcrypt.hash(body.password, salt);
  const username = generateCleanUsername(body.name, cleanEmail);
  const atlasShareHash = generateAtlasShareHash();

  const newUser = await prisma.user.create({
    data: {
      email: cleanEmail,
      name: body.name.trim(),
      username,
      atlasShareHash,
      passwordHash,
      salt,
      homeCountry: body.homeCountry,
      phone: body.phone,
      avatarUrl: body.avatarUrl,
      bio: body.bio,
      isProfileCompleted: false
    }
  });

  const token = createToken(newUser);

  res.cookie('token', token, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000
  });

  res.status(201).json({
    success: true,
    user: sanitizeUser(newUser),
    token
  });
}

export async function login(req: Request, res: Response): Promise<void> {
  const body = loginSchema.parse(req.body);
  const cleanEmail = body.email.trim().toLowerCase();

  const user = await prisma.user.findUnique({
    where: { email: cleanEmail }
  });

  if (!user || !user.passwordHash) {
    res.status(401).json({
      success: false,
      error: 'Invalid email or password'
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

  res.cookie('token', token, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000
  });

  res.json({
    success: true,
    user: sanitizeUser(user),
    token
  });
}

export async function googleLogin(req: Request, res: Response): Promise<void> {
  const body = googleAuthSchema.parse(req.body);

  // --- SECURITY: Cryptographically verify the Google ID token ---
  // This prevents anyone from sending a fake email/name to this endpoint.
  let payload: { email?: string; name?: string; picture?: string; email_verified?: boolean };
  try {
    const ticket = await googleOAuthClient.verifyIdToken({
      idToken: body.credential,
      // If GOOGLE_CLIENT_ID is configured, enforce audience check for extra security
      audience: env.GOOGLE_CLIENT_ID || undefined
    });
    const p = ticket.getPayload();
    if (!p || !p.email) {
      res.status(401).json({ success: false, error: 'Google token verification failed: no email in payload' });
      return;
    }
    if (p.email_verified === false) {
      res.status(401).json({ success: false, error: 'Google account email is not verified' });
      return;
    }
    payload = p;
  } catch (verifyErr: any) {
    res.status(401).json({
      success: false,
      error: 'Invalid Google credential. Please sign in again.'
    });
    return;
  }

  const cleanEmail = payload.email!.trim().toLowerCase();

  let user = await prisma.user.findUnique({
    where: { email: cleanEmail }
  });

  if (!user) {
    const rawName = (payload.name || cleanEmail.split('@')[0]).trim();
    user = await prisma.user.create({
      data: {
        email: cleanEmail,
        name: rawName,
        username: generateCleanUsername(rawName, cleanEmail),
        atlasShareHash: generateAtlasShareHash(),
        avatarUrl: payload.picture || null,
        homeCountry: body.homeCountry || 'IN',
        isProfileCompleted: false
      }
    });
  } else {
    const updates: any = {};
    if (payload.picture && !user.avatarUrl) updates.avatarUrl = payload.picture;
    if (!user.atlasShareHash) updates.atlasShareHash = generateAtlasShareHash();
    if (!user.username) updates.username = generateCleanUsername(user.name, user.email);

    if (Object.keys(updates).length > 0) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: updates
      });
    }
  }

  const token = createToken(user);

  res.cookie('token', token, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000
  });

  res.json({
    success: true,
    user: sanitizeUser(user),
    token
  });
}

export async function demoLogin(_req: Request, res: Response): Promise<void> {
  const demoEmail = 'demo@roamcanvas.app';

  let demoUser = await prisma.user.findUnique({
    where: { email: demoEmail }
  });

  if (!demoUser) {
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash('RoamCanvas2026!', salt);

    demoUser = await prisma.user.create({
      data: {
        email: demoEmail,
        name: 'Elena Rostova',
        username: 'elena',
        atlasShareHash: 'at_elena_voyage',
        avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
        bio: 'Travel photographer & slow-travel enthusiast exploring offbeat alleys, mountain sunrises & local food.',
        homeCity: 'Zurich, Switzerland',
        homeCountry: 'CH',
        phone: '+41 44 668 1800',
        isProfileCompleted: true,
        preferredCurrency: 'EUR (€)',
        favoriteVibes: JSON.stringify(['Beach & Coastal', 'Food & Culinary', 'Connect with Nature', 'History & Culture']),
        passwordHash,
        salt
      }
    });
  }

  const token = createToken(demoUser);

  res.cookie('token', token, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000
  });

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

  const updated = await prisma.user.update({
    where: { id: req.user.id },
    data: {
      ...body,
      favoriteVibes: body.favoriteVibes ? JSON.stringify(body.favoriteVibes) : undefined
    }
  });

  res.json({
    success: true,
    user: sanitizeUser(updated)
  });
}

export async function logout(_req: Request, res: Response): Promise<void> {
  res.clearCookie('token');
  res.json({ success: true, message: 'Logged out successfully' });
}
