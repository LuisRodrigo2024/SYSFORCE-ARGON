import { apiRequest } from './api-client.ts';
import { IS_HTTP_BACKEND_ENABLED } from '../config/env.ts';
import type {
  AuthTokenResponse,
  AuthUser,
  ForecastRunPublishResponse,
  ForecastRunSummary,
  Itinerary,
} from '../types/domain.ts';

function mockUserForEmail(email: string): AuthUser | null {
  const normalized = email.trim().toLowerCase();
  if (normalized === 'admin@argon.pe') {
    return {
      id: 1,
      email: 'admin@argon.pe',
      fullName: 'Administrador ARGON (Offline)',
      role: 'admin',
      isActive: true,
      createdAt: new Date().toISOString(),
    };
  }
  if (normalized === 'operador@argon.pe') {
    return {
      id: 2,
      email: 'operador@argon.pe',
      fullName: 'Operador Cordillera Blanca (Offline)',
      role: 'operator',
      isActive: true,
      createdAt: new Date().toISOString(),
    };
  }
  return null;
}

export const authService = {
  async login(email: string, password: string): Promise<AuthTokenResponse> {
    if (!IS_HTTP_BACKEND_ENABLED) {
      const user = mockUserForEmail(email);
      if (
        !user ||
        (user.role === 'admin' && password !== 'ArgonAdmin#2026') ||
        (user.role === 'operator' && password !== 'ArgonOperador#2026')
      ) {
        throw new Error('Credenciales incorrectas para modo offline.');
      }
      return {
        accessToken: `offline-demo.${user.role}`,
        tokenType: 'bearer',
        expiresIn: 3600,
        user,
      };
    }
    return apiRequest<AuthTokenResponse>('/api/auth/login', {
      method: 'POST',
      body: { email, password },
      skipAuth: true,
    });
  },

  async register(email: string, fullName: string, password: string): Promise<AuthTokenResponse> {
    if (!IS_HTTP_BACKEND_ENABLED) {
      return {
        accessToken: 'offline-demo.operator',
        tokenType: 'bearer',
        expiresIn: 3600,
        user: {
          id: 99,
          email: email.trim().toLowerCase(),
          fullName: fullName.trim(),
          role: 'operator',
          isActive: true,
          createdAt: new Date().toISOString(),
        },
      };
    }
    return apiRequest<AuthTokenResponse>('/api/auth/register', {
      method: 'POST',
      body: { email, fullName, password },
      skipAuth: true,
    });
  },

  async getMe(): Promise<AuthUser> {
    return apiRequest<AuthUser>('/api/auth/me');
  },

  async listUsers(): Promise<AuthUser[]> {
    return apiRequest<AuthUser[]>('/api/admin/usuarios');
  },

  async listRuns(limit = 15): Promise<ForecastRunSummary[]> {
    return apiRequest<ForecastRunSummary[]>(`/api/admin/corridas?limit=${limit}`);
  },

  async publishForecastRun(): Promise<ForecastRunPublishResponse> {
    return apiRequest<ForecastRunPublishResponse>('/api/admin/corridas', {
      method: 'POST',
      timeoutMs: 120_000,
    });
  },

  async setItineraryVerification(itineraryId: string, verified: boolean): Promise<Itinerary> {
    return apiRequest<Itinerary>(
      `/api/itinerarios/${encodeURIComponent(itineraryId)}/verificacion`,
      {
        method: 'PATCH',
        body: { verified },
      },
    );
  },
};
