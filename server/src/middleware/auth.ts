import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export interface AuthUserPayload {
  id: string;
  email: string;
  name: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUserPayload;
    }
  }
}

/**
 * Require valid JWT Bearer token in Authorization header or httpOnly cookie
 */
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  try {
    let token: string | undefined;

    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (!token) {
      res.status(401).json({
        success: false,
        error: 'Unauthorized: Authentication token is missing'
      });
      return;
    }

    const decoded = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] }) as AuthUserPayload;
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({
      success: false,
      error: 'Unauthorized: Token is invalid or has expired'
    });
  }
}

/**
 * Optional authentication: decodes token if present, but allows guest access
 */
export function optionalAuth(req: Request, res: Response, next: NextFunction): void {
  try {
    let token: string | undefined;

    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (token) {
      const decoded = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] }) as AuthUserPayload;
      req.user = decoded;
    }
  } catch {
    // Ignore invalid optional token
  }
  next();
}

export const demoEmail = 'demo@roamcanvas.app';
export function requireWritableAccount(req: Request, res: Response, next: NextFunction): void {
  if (req.user?.email.toLowerCase() === demoEmail) {
    res.status(403).json({ success: false, error: 'Demo edits are saved on this device.' });
    return;
  }
  next();
}
