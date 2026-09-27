/**
 * Enterprise Google Identity Services (GIS) OAuth 2.0 Integration
 */

export const GOOGLE_CLIENT_ID: string =
  (import.meta as any).env?.VITE_GOOGLE_CLIENT_ID ||
  '474263862541-2bob3nl4c1873dlat8p71l2c5tr0uh9u.apps.googleusercontent.com';

export function getActiveGoogleClientId(): string {
  return GOOGLE_CLIENT_ID;
}
