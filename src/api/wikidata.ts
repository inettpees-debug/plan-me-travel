// Fame via Wikipedia: the number of language editions an article has is a
// neutral, hard-to-game measure of how well known a place is (the Brandenburg
// Gate has ~86, a local café has 0). No commercial ranking involved.

const API = 'https://www.wikidata.org/w/api.php'
const CHUNK = 50

interface WikidataEntities {
  entities: Record<
    string,
    { sitelinks?: Record<string, unknown>; missing?: string } | undefined
  >
}

/** Pure: extract sitelink counts per Q-ID from a wbgetentities response. */
export function parseFame(json: WikidataEntities): Record<string, number> {
  const out: Record<string, number> = {}
  for (const [qid, ent] of Object.entries(json.entities ?? {})) {
    if (!ent || ent.missing !== undefined) continue
    out[qid] = Object.keys(ent.sitelinks ?? {}).length
  }
  return out
}

/**
 * Look up Wikipedia language-edition counts for a set of Wikidata Q-IDs
 * (batched, one request per 50 ids). Unknown ids stay absent → fame 0.
 */
export async function fetchFame(qids: string[]): Promise<Record<string, number>> {
  const unique = [...new Set(qids.filter((q) => /^Q\d+$/.test(q)))]
  const fame: Record<string, number> = {}
  for (let i = 0; i < unique.length; i += CHUNK) {
    const ids = unique.slice(i, i + CHUNK).join('|')
    const url = `${API}?action=wbgetentities&ids=${encodeURIComponent(ids)}&props=sitelinks&format=json&origin=*`
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 12000)
    try {
      const res = await fetch(url, { signal: ctrl.signal })
      if (!res.ok) continue // degrade: missing ids read as fame 0
      const json = (await res.json()) as WikidataEntities
      Object.assign(fame, parseFame(json))
    } catch {
      // network down: keep what we have, fame 0 elsewhere
    } finally {
      clearTimeout(timer)
    }
  }
  return fame
}
