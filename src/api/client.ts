// B1 server API client. The access token lives only in this module (never in
// localStorage); the refresh token lives in localStorage and rotates on use.
// A 401 triggers one silent refresh + one retry before the error surfaces.
import type { Preferences, Trip } from '../types'

const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:8787'
const REFRESH_KEY = 'plan-me-travel-refresh-v1'

let accessToken: string | null = null
let refreshInFlight: Promise<boolean> | null = null

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string | null,
  ) {
    super(`api error ${status}${code ? ` (${code})` : ''}`)
  }
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_KEY)
}

export function setTokens(access: string | null, refresh: string | null): void {
  accessToken = access
  if (refresh !== null) localStorage.setItem(REFRESH_KEY, refresh)
}

export function clearTokens(): void {
  accessToken = null
  localStorage.removeItem(REFRESH_KEY)
}

/** Use the stored refresh token once (rotates server-side). False = logged out. */
export function refreshSession(): Promise<boolean> {
  return (refreshInFlight ??= doRefresh().finally(() => {
    refreshInFlight = null
  }))
}

async function doRefresh(): Promise<boolean> {
  const refresh = getRefreshToken()
  if (!refresh) return false
  const res = await fetch(`${BASE}/auth/refresh`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ refreshToken: refresh }),
  })
  if (!res.ok) {
    if (res.status === 401) clearTokens() // session invalid or expired
    return false
  }
  const data = (await res.json()) as { accessToken: string; refreshToken: string }
  setTokens(data.accessToken, data.refreshToken)
  return true
}

interface ApiInit {
  method?: string
  body?: string
}

async function api(path: string, init: ApiInit = {}, allowRetry = true): Promise<unknown> {
  const headers: Record<string, string> = {}
  if (accessToken) headers.authorization = `Bearer ${accessToken}`
  if (init.body) headers['content-type'] = 'application/json'
  let res: Response
  try {
    res = await fetch(`${BASE}${path}`, { method: init.method, headers, body: init.body })
  } catch {
    throw new ApiError(0, null) // offline or server down
  }
  if (res.status === 401 && allowRetry && (await refreshSession())) {
    return api(path, init, false)
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null
    throw new ApiError(res.status, body?.error ?? null)
  }
  return res.json()
}

export interface AuthResponse {
  userId: string
  email: string
  accessToken: string
  refreshToken: string
}

export const apiRegister = (email: string, password: string): Promise<AuthResponse> =>
  api('/auth/register', { method: 'POST', body: JSON.stringify({ email, password }) }) as Promise<AuthResponse>

export const apiLogin = (email: string, password: string): Promise<AuthResponse> =>
  api('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }) as Promise<AuthResponse>

export const apiLogout = (refreshToken: string): Promise<void> =>
  api('/auth/logout', { method: 'POST', body: JSON.stringify({ refreshToken }) }).then(() => undefined)

export const apiMe = (): Promise<{ userId: string; email: string }> =>
  api('/auth/me') as Promise<{ userId: string; email: string }>

export const apiGetPreferences = (): Promise<Preferences> =>
  api('/auth/me/preferences') as Promise<Preferences>

export const apiGetTrips = (): Promise<Trip[]> => api('/trips') as Promise<Trip[]>

export const apiPutTrip = (trip: Trip): Promise<void> =>
  api(`/trips/${encodeURIComponent(trip.id)}`, { method: 'PUT', body: JSON.stringify(trip) }).then(
    () => undefined,
  )

export const apiDeleteTrip = (id: string): Promise<void> =>
  api(`/trips/${encodeURIComponent(id)}`, { method: 'DELETE' }).then(() => undefined)
