// Place descriptions and images from Wikipedia/Wikimedia Commons (all free,
// no keys). The Wikidata Q-ID resolves to the article title in the user's
// language — precise, no name-guessing; places without a Q-ID are looked up
// by name and the top hit wins. Everything is cached and fails soft: a place
// without a description just shows the map preview instead.

const WIKIDATA_API = 'https://www.wikidata.org/w/api.php'

export interface PlaceInfo {
  /** article title in the resolved language */
  title: string
  /** short description ("Museum in Berlin") — Wikidata's, if present */
  description?: string
  /** first sentences of the Wikipedia article */
  extract?: string
  /** Commons thumbnail URL, when the article carries an image */
  image?: string
  /** link to the Wikipedia article */
  url: string
}

interface WikidataEntity {
  sitelinks?: Record<string, { title?: string }>
  descriptions?: Record<string, { language: string; value: string }>
  missing?: string
}

/** Pure: which Wikipedia article (lang + title) fits this entity best. */
export function resolveArticle(
  entity: WikidataEntity | undefined,
  lang: string,
): { wikiLang: string; title: string } | null {
  if (!entity || entity.missing !== undefined) return null
  const prefer = entity.sitelinks?.[`${lang}wiki`]
  const fallback = entity.sitelinks?.['enwiki']
  const link = prefer?.title ? { wikiLang: lang, title: prefer.title } : null
  if (link) return link
  if (fallback?.title) return { wikiLang: 'en', title: fallback.title }
  return null
}

interface SummaryJson {
  title?: string
  description?: string
  extract?: string
  thumbnail?: { source?: string }
  content_urls?: { desktop?: { page?: string } }
  type?: string
}

/** Pure: map a REST summary response to what the UI shows. */
export function parseSummary(json: SummaryJson, wikiLang: string): PlaceInfo | null {
  if (!json || !json.title || json.type === 'disambiguation') return null
  return {
    title: json.title,
    ...(json.description ? { description: json.description } : {}),
    ...(json.extract ? { extract: json.extract } : {}),
    ...(json.thumbnail?.source ? { image: json.thumbnail.source } : {}),
    url:
      json.content_urls?.desktop?.page ??
      `https://${wikiLang}.wikipedia.org/wiki/${encodeURIComponent(json.title)}`,
  }
}

interface SearchJson {
  pages?: Array<{
    key?: string
    title?: string
    type?: string
  }>
}

/** Pure: the best article candidate from a full-text search. */
export function parseSearch(json: SearchJson): { title: string } | null {
  const best = (json.pages ?? []).find(
    (p) => p.key && p.type !== 'disambiguation' && p.title,
  )
  return best && best.key && best.title ? { title: best.title } : null
}

async function fetchJson<T>(url: string, timeoutMs = 8000): Promise<T | null> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(url, { signal: ctrl.signal })
    if (!res.ok) return null
    return (await res.json()) as T
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

const infoCache = new Map<string, PlaceInfo | null>()

/** Resolve the article title for a Q-ID via its sitelinks (cached). */
async function articleForQid(qid: string, lang: string): Promise<{ wikiLang: string; title: string } | null> {
  const json = await fetchJson<{ entities: Record<string, WikidataEntity> }>(
    `${WIKIDATA_API}?action=wbgetentities&ids=${encodeURIComponent(qid)}&props=sitelinks&format=json&origin=*`,
  )
  return resolveArticle(json?.entities?.[qid], lang)
}

/** Resolve via name: top full-text search hit (cached). */
async function articleForName(name: string, lang: string): Promise<{ wikiLang: string; title: string } | null> {
  const json = await fetchJson<SearchJson>(
    `https://${lang}.wikipedia.org/w/rest.php/v1/search/page?q=${encodeURIComponent(name)}&limit=3`,
  )
  const hit = parseSearch(json ?? {})
  return hit ? { wikiLang: lang, title: hit.title } : null
}

async function loadSummary(wikiLang: string, title: string): Promise<PlaceInfo | null> {
  const json = await fetchJson<SummaryJson>(
    `https://${wikiLang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`,
  )
  return parseSummary(json ?? {}, wikiLang)
}

/**
 * Fetch description, extract and image for a place. With a Wikidata Q-ID the
 * article is resolved precisely; without one the top search hit for the name
 * wins. Returns null when nothing certain was found — never a wrong guess.
 */
export async function fetchPlaceInfo(
  place: { qid?: string; name: string },
  lang: string,
): Promise<PlaceInfo | null> {
  const key = `${place.qid ?? ''}|${place.name}|${lang}`
  if (infoCache.has(key)) return infoCache.get(key) ?? null
  let info: PlaceInfo | null = null
  const article = place.qid
    ? await articleForQid(place.qid, lang)
    : await articleForName(place.name, lang)
  if (article) info = await loadSummary(article.wikiLang, article.title)
  infoCache.set(key, info)
  return info
}
