import type {
  AppConfig,
  AuthStatus,
  CatalogMugWithOwnership,
  CreateMugInput,
  GeocodeCandidate,
  ImportMode,
  ImportResult,
  NearMeResponse,
  StatsResponse,
  UpdateMugInput,
  UserMug,
} from '@starbucks-mug-tracker/shared';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'same-origin',
    ...init,
    headers: {
      ...(init?.body && typeof init.body === 'string'
        ? { 'Content-Type': 'application/json' }
        : {}),
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = (await res.json()) as { error?: string };
      if (data?.error) message = data.error;
    } catch {
      // Ignore non-JSON errors
    }
    throw new ApiError(res.status, message);
  }

  return (await res.json()) as T;
}

export const api = {
  getConfig: () => requestJson<AppConfig>('/api/config'),
  getAuthStatus: () => requestJson<AuthStatus>('/api/auth/status'),
  login: (password: string) =>
    requestJson<{ ok: boolean; authenticated: boolean; canEdit: boolean }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),
  logout: () =>
    requestJson<{ ok: boolean }>('/api/auth/logout', {
      method: 'POST',
    }),
  getMugs: (params?: { q?: string; level?: string; series?: string; size?: string }) => {
    const qs = new URLSearchParams();
    if (params?.q) qs.set('q', params.q);
    if (params?.level) qs.set('level', params.level);
    if (params?.series) qs.set('series', params.series);
    if (params?.size) qs.set('size', params.size);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return requestJson<{ items: UserMug[]; total: number }>(`/api/mugs${suffix}`);
  },
  createMug: (input: CreateMugInput) =>
    requestJson<UserMug>('/api/mugs', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  updateMug: (id: string, input: UpdateMugInput) =>
    requestJson<UserMug>(`/api/mugs/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    }),
  deleteMug: (id: string) =>
    requestJson<{ deleted: boolean; id: string }>(`/api/mugs/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  getCatalog: (params?: { q?: string; level?: string; series?: string }) => {
    const qs = new URLSearchParams();
    if (params?.q) qs.set('q', params.q);
    if (params?.level) qs.set('level', params.level);
    if (params?.series) qs.set('series', params.series);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return requestJson<{ items: CatalogMugWithOwnership[]; total: number }>(
      `/api/catalog${suffix}`,
    );
  },
  nearMe: (lat: number, lng: number, radiusKm = 80) =>
    requestJson<NearMeResponse>(
      `/api/near-me?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}&radiusKm=${encodeURIComponent(radiusKm)}`,
    ),
  searchPlaces: (q: string) =>
    requestJson<{ items: GeocodeCandidate[] }>(`/api/geocode/search?q=${encodeURIComponent(q)}`),
  getStats: () => requestJson<StatsResponse>('/api/stats'),
  importData: async (format: 'json' | 'csv', rawText: string, mode: ImportMode) => {
    return requestJson<ImportResult>(`/api/import/${format}?mode=${encodeURIComponent(mode)}`, {
      method: 'POST',
      headers: {
        'Content-Type': format === 'json' ? 'application/json' : 'text/csv',
      },
      body: rawText,
    });
  },
};
