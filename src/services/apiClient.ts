/**
 * Production API Client for TripTrail
 * Handles token authorization, request intercepting, timeouts, and error normalization.
 */

import type { ProductEvent } from '../../server/src/analytics';
import { getDeviceFingerprint } from './deviceFingerprint';

function getNormalizedApiBaseUrl(): string {
  const isLocal = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
  const defaultUrl = isLocal ? 'http://localhost:5000/api' : 'https://triptrail-api-oige.onrender.com/api';
  let raw = (import.meta.env.VITE_API_URL || defaultUrl).trim();
  raw = raw.replace(/\/+$/, '');
  if (!raw.endsWith('/api')) {
    raw = `${raw}/api`;
  }
  return raw;
}

class ApiClient {
  private getAuthToken(): string | null {
    try {
      const raw =
        sessionStorage.getItem('roamcanvas_active_session') ||
        localStorage.getItem('roamcanvas_active_session');
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed.expiresAt && typeof parsed.expiresAt === 'number' && parsed.expiresAt < Date.now()) {
        return null;
      }
      return parsed.token || null;
    } catch {
      return null;
    }
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {},
    timeoutMs = 25000
  ): Promise<{ success: boolean; data?: T; error?: string; limitReached?: boolean; status?: number }> {
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    const url = `${getNormalizedApiBaseUrl()}${cleanEndpoint}`;
    const token = this.getAuthToken();
    const deviceFingerprint = getDeviceFingerprint();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'x-device-fingerprint': deviceFingerprint,
      ...((options.headers as Record<string, string>) || {})
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    if (options.signal) {
      options.signal.addEventListener('abort', () => controller.abort());
    }

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
        credentials: 'include',
        headers
      });
      clearTimeout(timer);

      const json = await response.json().catch(() => ({}));

      if (!response.ok) {
        const isGatewayWakeup = response.status === 502 || response.status === 503 || response.status === 504;
        const fallbackMsg = isGatewayWakeup
          ? 'The server is waking up or temporarily busy. Please try again in a few seconds.'
          : `Request failed (HTTP ${response.status})`;
        return {
          success: false,
          error: json.error || fallbackMsg,
          limitReached: Boolean(json.limitReached || response.status === 429),
          status: response.status
        };
      }

      return {
        success: true,
        data: json as T,
        status: response.status
      };
    } catch (err: any) {
      clearTimeout(timer);
      if (err?.name === 'AbortError') {
        return {
          success: false,
          error: 'The server took too long to respond (it may be waking up). Please try again.'
        };
      }
      return {
        success: false,
        error: 'Unable to reach the TripTrail server. Please check your internet connection and try again.'
      };
    }
  }

  async recordAnalytics(events: ProductEvent[]) {
    const token = this.getAuthToken();
    if (!token) return;
    await fetch(getNormalizedApiBaseUrl() + '/analytics', {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ events }),
    }).catch(() => { /* Analytics never blocks travel planning. */ });
  }

  // Health check
  async checkHealth(): Promise<boolean> {
    try {
      const res = await fetch(`${getNormalizedApiBaseUrl()}/health`, { signal: AbortSignal.timeout(4000) });
      return res.ok;
    } catch {
      return false;
    }
  }

  // Auth endpoints
  async sendOtp(data: { email: string; name?: string }) {
    return this.request<{ message: string }>('/auth/send-otp', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  async verifyOtp(data: { email: string; otp: string }) {
    return this.request<{ message: string }>('/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  async register(data: any) {
    return this.request<{ user: any; token: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  async login(data: any) {
    return this.request<{ user: any; token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  async googleLogin(data: any) {
    return this.request<{ user: any; token: string }>('/auth/google', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  async demoLogin() {
    return this.request<{ user: any; token: string }>('/auth/demo', {
      method: 'POST'
    });
  }

  async logout() {
    return this.request<{ message: string }>('/auth/logout', { method: 'POST' });
  }

  async getMe() {
    return this.request<{ user: any }>('/auth/me');
  }

  async updateProfile(updates: any) {
    return this.request<{ user: any }>('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(updates)
    });
  }

  // Trips endpoints
  async getTrips() {
    return this.request<{ trips: any[] }>('/trips');
  }

  async getTrip(id: string) {
    return this.request<{ trip: any }>(`/trips/${encodeURIComponent(id)}`);
  }

  async saveTrip(trip: any) {
    return this.request<{ trip: any }>('/trips', {
      method: 'POST',
      body: JSON.stringify(trip)
    }, 35000);
  }

  async deleteTrip(id: string) {
    return this.request<{ message: string }>(`/trips/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    });
  }

  async getPublicTrip(shareSlug: string, view: 'itinerary' | 'memories') {
    return this.request<{ trip: any }>(`/trips/public/${encodeURIComponent(shareSlug)}?view=${view}`);
  }

  // AI Generation
  async generateAIBlueprints(params: any) {
    return this.request<{ blueprints: any[]; calibrationNote?: string; meta?: any }>('/ai/generate', {
      method: 'POST',
      body: JSON.stringify(params)
    }, 60000);
  }

  async getAIQuota() {
    return this.request<{ quota: { limit: number; used: number; remaining: number; resetAt: string } }>('/ai/quota');
  }

  // Visited countries tracking
  async getTrackedCountries() {
    return this.request<{ countries: any[] }>('/tracker/countries');
  }

  async syncTrackedCountries(countries: any[], userId?: string, extraUserData: Record<string, any> = {}) {
    return this.request<{ countries: any[] }>('/tracker/countries', {
      method: 'POST',
      body: JSON.stringify({ countries, userId, ...extraUserData })
    });
  }

  // Feedback
  async submitFeedback(feedback: any) {
    return this.request<{ feedback: any }>('/feedback', {
      method: 'POST',
      body: JSON.stringify(feedback)
    });
  }

  async getAtlasSharing() {
    return this.request<{ isAtlasPublic: boolean; atlasShareHash: string | null }>('/tracker/sharing');
  }

  async setAtlasSharing(isAtlasPublic: boolean) {
    return this.request<{ isAtlasPublic: boolean; atlasShareHash: string | null }>('/tracker/sharing', {
      method: 'PUT', body: JSON.stringify({ isAtlasPublic })
    });
  }

  // Public Atlas
  async getPublicAtlasProfile(identifier: string) {
    return this.request<{ profile: any }>(`/tracker/public/${encodeURIComponent(identifier)}`);
  }
}

export const api = new ApiClient();
