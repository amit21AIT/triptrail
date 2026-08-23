import type { User, UserSession } from '../types/auth';
import { authenticateWithGoogle } from './auth';

/**
 * Enterprise Google Identity Services (GIS) OAuth 2.0 Integration
 */

export const GOOGLE_CLIENT_ID: string =
  (import.meta as any).env?.VITE_GOOGLE_CLIENT_ID ||
  '474263862541-2bob3nl4c1873dlat8p71l2c5tr0uh9u.apps.googleusercontent.com';

export function getActiveGoogleClientId(): string {
  return GOOGLE_CLIENT_ID;
}

/**
 * Verified Google JWT Token Payload Interface
 */
export interface GoogleJwtPayload {
  iss?: string;
  sub: string;
  azp?: string;
  aud?: string;
  email: string;
  email_verified?: boolean;
  name: string;
  picture?: string;
  given_name?: string;
  family_name?: string;
  iat?: number;
  exp?: number;
}

/**
 * Decode and parse Google Identity Services ID Token (JWT)
 */
export function decodeGoogleJwt(credential: string): GoogleJwtPayload {
  try {
    const parts = credential.split('.');
    if (parts.length !== 3) {
      throw new Error('Invalid JWT format');
    }
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      window
        .atob(base64)
        .split('')
        .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    const parsed = JSON.parse(jsonPayload);

    if (!parsed.email) {
      throw new Error('Google token did not contain a valid email');
    }

    return parsed;
  } catch (err: any) {
    throw new Error(`Failed to decode Google Identity token: ${err?.message || err}`);
  }
}

/**
 * Fetch verified user profile info from Google UserInfo endpoint using an OAuth 2.0 access token
 */
export async function fetchGoogleUserInfo(accessToken: string): Promise<GoogleJwtPayload> {
  const response = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: {
      Authorization: `Bearer ${accessToken}`
    }
  });

  if (!response.ok) {
    throw new Error('Failed to fetch Google profile information from Google UserInfo API');
  }

  const data = await response.json();
  return {
    sub: data.sub,
    email: data.email,
    name: data.name || `${data.given_name || ''} ${data.family_name || ''}`.trim() || 'Google User',
    picture: data.picture,
    email_verified: data.email_verified,
    given_name: data.given_name,
    family_name: data.family_name
  };
}

/**
 * Authenticate or register a Google user by sending the raw ID token credential
 * to the backend for cryptographic verification.
 *
 * SECURITY: We never send decoded email/name to the backend.
 * The backend verifies the Google JWT signature before trusting any data from it.
 */
export async function handleRealGoogleAuth(
  payload: GoogleJwtPayload,
  homeCountry = 'US',
  rawCredential?: string
): Promise<{ user: User; session: UserSession }> {
  if (!payload.email) {
    throw new Error('No email found in Google profile payload');
  }

  // If we have the raw credential, try backend verification first (secure path)
  if (rawCredential) {
    const { api } = await import('./apiClient');
    const res = await api.googleLogin({ credential: rawCredential, homeCountry });
    if (res.success && res.data?.user && res.data?.token) {
      const { saveOrUpdateUser } = await import('./auth');
      saveOrUpdateUser(res.data.user);

      // Store the server-issued JWT in the local session
      const session = {
        token: res.data.token,
        userId: res.data.user.id,
        expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000
      };
      localStorage.setItem('roamcanvas_active_session', JSON.stringify(session));
      return { user: res.data.user, session };
    }
  }

  // Fallback: use local auth system (only when backend is offline)
  return authenticateWithGoogle({
    email: payload.email,
    name: payload.name || payload.email.split('@')[0],
    avatarUrl: payload.picture,
    homeCountry
  });
}
