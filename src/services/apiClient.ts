/**
 * Production API Client for TripTrail
 * Handles token authorization, request intercepting, and error normalization.
 */

function getNormalizedApiBaseUrl(): string {
  let raw = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').trim();
  raw = raw.replace(/\/+$/, '');
  if (!raw.endsWith('/api')) {
    raw = `${raw}/api`;
  }
  return raw;
}

class ApiClient {
  private getAuthToken(): string | null {
    try {
      const sessionRaw = localStorage.getItem('roamcanvas_active_session');
      if (sessionRaw) {
        const session = JSON.parse(sessionRaw);
        return session.token || null;
      }
    } catch {
      // Ignore
    }
    return null;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<{ success: boolean; data?: T; error?: string }> {
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    const url = `${getNormalizedApiBaseUrl()}${cleanEndpoint}`;
    const token = this.getAuthToken();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string> || {})
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers
      });

      const json = await response.json().catch(() => ({}));

      if (!response.ok) {
        return {
          success: false,
          error: json.error || `HTTP ${response.status}: Request failed`
        };
      }

      return {
        success: true,
        data: json as T
      };
    } catch (err: any) {
      return {
        success: false,
        error: err?.message || 'Network error: Failed to connect to server'
      };
    }
  }

  // Health check
  async checkHealth(): Promise<boolean> {
    try {
      const res = await fetch(`${getNormalizedApiBaseUrl()}/health`, { signal: AbortSignal.timeout(3000) });
      return res.ok;
    } catch {
      return false;
    }
  }

  // Auth endpoints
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
    return this.request<{ trip: any }>(`/trips/${id}`);
  }

  async saveTrip(trip: any) {
    return this.request<{ trip: any }>('/trips', {
      method: 'POST',
      body: JSON.stringify(trip)
    });
  }

  async deleteTrip(id: string) {
    return this.request<{ message: string }>(`/trips/${id}`, {
      method: 'DELETE'
    });
  }

  async getPublicTrip(shareSlug: string) {
    return this.request<{ trip: any }>(`/trips/public/${shareSlug}`);
  }

  // AI Generation proxy
  async generateAIBlueprints(params: any, clientApiKey?: string) {
    const headers: Record<string, string> = {};
    if (clientApiKey) {
      headers['x-gemini-api-key'] = clientApiKey;
    }

    return this.request<{ blueprints: any[]; meta?: any }>('/ai/generate', {
      method: 'POST',
      headers,
      body: JSON.stringify(params)
    });
  }

  // Visited countries tracking
  async getTrackedCountries() {
    return this.request<{ countries: any[] }>('/tracker/countries');
  }

  async syncTrackedCountries(countries: any[], userId?: string) {
    return this.request<{ countries: any[] }>('/tracker/countries', {
      method: 'POST',
      body: JSON.stringify({ countries, userId })
    });
  }

  // Feedback
  async submitFeedback(feedback: any) {
    return this.request<{ feedback: any }>('/feedback', {
      method: 'POST',
      body: JSON.stringify(feedback)
    });
  }

  // Public Atlas
  async getPublicAtlasProfile(identifier: string) {
    return this.request<{ profile: any }>(`/tracker/public/${identifier}`);
  }
}

export const api = new ApiClient();
