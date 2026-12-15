// Beta-Anmeldung: UI + Versand. Der Endpunkt ist konfigurierbar
// (VITE_BETA_ENDPOINT) – ohne Endpunkt gibt es einen ehrlichen Hinweis und
// KEINE vorgetäuschte Erfolgsmeldung. Die Gegenseite ist der eigene
// Express-Server (POST /beta/signup, server/src/routes/beta.ts).
export interface BetaSignup {
  name: string
  email: string
  tripFor: string
  whu: boolean
  updates: boolean
}

export type BetaResult =
  | { ok: true }
  | { ok: false; reason: 'no-endpoint' }
  | { ok: false; reason: 'error'; status?: number }

/**
 * Reine Sendefunktion (fetch injizierbar => testbar ohne Netz).
 * Gibt nie vor, dass etwas gespeichert wurde, wenn kein Endpunkt gesetzt ist.
 */
export async function submitBeta(
  signup: BetaSignup,
  endpoint: string | undefined,
  doFetch: typeof fetch = fetch,
): Promise<BetaResult> {
  if (!endpoint) return { ok: false, reason: 'no-endpoint' }
  try {
    const res = await doFetch(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(signup),
    })
    if (!res.ok) return { ok: false, reason: 'error', status: res.status }
    return { ok: true }
  } catch {
    return { ok: false, reason: 'error' }
  }
}

/** Endpunkt aus der Vite-Env (Undefined => ehrlicher Hinweis). */
export function betaEndpoint(): string | undefined {
  return import.meta.env.VITE_BETA_ENDPOINT
}
