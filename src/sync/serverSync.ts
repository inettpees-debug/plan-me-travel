// B1 client sync: while you are logged in, the server mirrors trips;
// localStorage stays the substrate, so offline nothing changes
// (Ehrlichkeitsprinzip).
// - login/register: hydrate from the server, merge by updatedAt,
//   push trips the server does not have (Bestandsschutz for pre-B1 data)
// - while logged in: every trip mutation is pushed after a short debounce
// - sync failures are swallowed silently: the server is a mirror, not a dependency
import { useStore } from '../store'
import type { Trip } from '../types'
import {
  apiDeleteTrip,
  apiGetPreferences,
  apiGetTrips,
  apiLogin,
  apiLogout,
  apiMe,
  apiPutTrip,
  apiRegister,
  clearTokens,
  getRefreshToken,
  refreshSession,
  setTokens,
} from '../api/client'

let hydrating = false
let flushTimer: ReturnType<typeof setTimeout> | null = null
const dirty = new Set<string>()

/** Boot: restore a stored session and start mirroring mutations. */
export function initSync(): void {
  subscribeToTrips()
  void restoreSession()
}

async function restoreSession(): Promise<void> {
  if (!getRefreshToken()) return
  try {
    if (!(await refreshSession())) return
    const me = await apiMe()
    useStore.getState().setAuth({ userId: me.userId, email: me.email })
    await hydrateFromServer()
    void refreshPrefs()
  } catch {
    // offline or server down → stay local, token stays for the next boot
  }
}

export async function login(email: string, password: string): Promise<void> {
  const res = await apiLogin(email, password)
  setTokens(res.accessToken, res.refreshToken)
  useStore.getState().setAuth({ userId: res.userId, email: res.email })
  await hydrateFromServer()
  void refreshPrefs()
}

export async function register(email: string, password: string): Promise<void> {
  const res = await apiRegister(email, password)
  setTokens(res.accessToken, res.refreshToken)
  useStore.getState().setAuth({ userId: res.userId, email: res.email })
  await hydrateFromServer() // fresh account is empty → all local trips get pushed
  void refreshPrefs()
}

export async function logout(): Promise<void> {
  const token = getRefreshToken()
  try {
    if (token) await apiLogout(token)
  } catch {
    // server unreachable → the session dies at the latest with its expiry
  }
  clearTokens()
  useStore.getState().setAuth(null)
  useStore.getState().setPrefs(null)
}

/** B2 profile — derived data: failing to fetch it just means no badges. */
async function refreshPrefs(): Promise<void> {
  try {
    useStore.getState().setPrefs(await apiGetPreferences())
  } catch {
    // offline → preferences stay absent, explorer shows the neutral list
  }
}

/** Server → local: merge by updatedAt (the server only wins when newer),
 *  then push what the server is missing. */
async function hydrateFromServer(): Promise<void> {
  const serverTrips = await apiGetTrips()
  const local = useStore.getState().trips
  const byId = new Map<string, Trip>(local.map((t) => [t.id, t] as const))
  for (const server of serverTrips) {
    const mine = byId.get(server.id)
    if (!mine || (server.updatedAt ?? 0) >= (mine.updatedAt ?? 0)) byId.set(server.id, server)
  }
  const order = new Map(local.map((t, i) => [t.id, i] as const))
  const merged = [...byId.values()].sort(
    (a, b) => (order.get(a.id) ?? Infinity) - (order.get(b.id) ?? Infinity),
  )
  hydrating = true
  try {
    useStore.getState().replaceAllTrips(merged)
  } finally {
    hydrating = false
  }
  const serverIds = new Set(serverTrips.map((t) => t.id))
  await Promise.all(
    local.filter((t) => !serverIds.has(t.id)).map((t) => apiPutTrip(t).catch(() => undefined)),
  )
}

function subscribeToTrips(): void {
  let prev = new Map(useStore.getState().trips.map((t) => [t.id, JSON.stringify(t)] as const))

  useStore.subscribe((state, prevState) => {
    if (state.trips === prevState.trips) return
    const next = new Map(state.trips.map((t) => [t.id, JSON.stringify(t)] as const))
    if (hydrating) {
      prev = next // server hydration is not a local edit → nothing to push
      return
    }
    for (const [id, json] of next) if (prev.get(id) !== json) dirty.add(id)
    for (const id of prev.keys()) if (!next.has(id)) dirty.add(id)
    prev = next
    if (!useStore.getState().auth.userId || dirty.size === 0) return
    if (flushTimer) clearTimeout(flushTimer)
    flushTimer = setTimeout(flush, 800)
  })

  async function flush(): Promise<void> {
    flushTimer = null
    if (!useStore.getState().auth.userId) return
    const ids = [...dirty]
    dirty.clear()
    const trips = useStore.getState().trips
    await Promise.all(
      ids.map((id) => {
        const trip = trips.find((t) => t.id === id)
        return trip
          ? apiPutTrip(trip).catch(() => undefined)
          : apiDeleteTrip(id).catch(() => undefined)
      }),
    )
  }
}
