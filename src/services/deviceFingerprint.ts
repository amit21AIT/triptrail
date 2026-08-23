/**
 * Multi-factor Device & Browser Fingerprinting Service
 * Generates and maintains a persistent, resilient device token across
 * LocalStorage and long-lived cookies to prevent rate limit circumvention.
 */

const STORAGE_KEY = 'triptrail_device_fingerprint';
const COOKIE_NAME = 'tt_dfp';

function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const matches = document.cookie.match(new RegExp('(?:^|; )' + name.replace(/([.$?*|{}()[\]\\/+^])/g, '\\$1') + '=([^;]*)'));
  return matches ? decodeURIComponent(matches[1]) : null;
}

function setCookie(name: string, value: string, days = 730): void {
  if (typeof document === 'undefined') return;
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
}

function generateSimpleHash(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return Math.abs(hash).toString(36);
}

export function getDeviceFingerprint(): string {
  if (typeof window === 'undefined') return 'server_render_device';

  try {
    // 1. Check LocalStorage
    const local = localStorage.getItem(STORAGE_KEY);
    if (local && local.trim()) {
      // Refresh cookie just in case
      setCookie(COOKIE_NAME, local.trim());
      return local.trim();
    }

    // 2. Check persistent cookie (survives localStorage clear)
    const fromCookie = getCookie(COOKIE_NAME);
    if (fromCookie && fromCookie.trim()) {
      localStorage.setItem(STORAGE_KEY, fromCookie.trim());
      return fromCookie.trim();
    }

    // 3. Generate new device signature
    const screenInfo = `${window.screen.width}x${window.screen.height}x${window.screen.colorDepth}`;
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    const language = navigator.language || 'en';
    const concurrency = navigator.hardwareConcurrency || 4;
    const platform = navigator.platform || 'unknown';
    const ua = navigator.userAgent || '';

    const entropy = `${screenInfo}_${timezone}_${language}_${concurrency}_${platform}_${ua}`;
    const hash = generateSimpleHash(entropy);
    const randomPart = Math.random().toString(36).substring(2, 10);
    const timestamp = Date.now().toString(36);

    const newFingerprint = `dfp_${hash}_${randomPart}_${timestamp}`;

    localStorage.setItem(STORAGE_KEY, newFingerprint);
    setCookie(COOKIE_NAME, newFingerprint);

    return newFingerprint;
  } catch {
    return 'fallback_device_token';
  }
}
