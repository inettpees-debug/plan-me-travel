import { describe, expect, it } from 'vitest'
import { parseSearch, parseSummary, resolveArticle } from './wikipedia'

describe('resolveArticle — pick the best Wikipedia edition via sitelinks', () => {
  const entity = {
    sitelinks: {
      dewiki: { title: 'Brandenburger Tor' },
      enwiki: { title: 'Brandenburg Gate' },
    },
  }

  it('prefers the user language', () => {
    expect(resolveArticle(entity, 'de')).toEqual({ wikiLang: 'de', title: 'Brandenburger Tor' })
  })

  it('falls back to English when the language has no article', () => {
    expect(resolveArticle(entity, 'fr')).toEqual({ wikiLang: 'en', title: 'Brandenburg Gate' })
  })

  it('returns null for a missing entity', () => {
    expect(resolveArticle({ missing: '' }, 'de')).toBeNull()
    expect(resolveArticle(undefined, 'de')).toBeNull()
  })

  it('returns null when there are no sitelinks at all', () => {
    expect(resolveArticle({ sitelinks: {} }, 'de')).toBeNull()
  })
})

describe('parseSummary', () => {
  it('extracts title, description, text, image and link', () => {
    const info = parseSummary(
      {
        title: 'Brandenburg Gate',
        description: 'Monument in Berlin',
        extract: 'The Brandenburg Gate is an 18th-century neoclassical monument in Berlin.',
        thumbnail: { source: 'https://upload.wikimedia.org/example.jpg' },
        content_urls: { desktop: { page: 'https://en.wikipedia.org/wiki/Brandenburg_Gate' } },
      },
      'en',
    )
    expect(info).not.toBeNull()
    expect(info!.title).toBe('Brandenburg Gate')
    expect(info!.description).toBe('Monument in Berlin')
    expect(info!.extract).toContain('neoclassical')
    expect(info!.image).toContain('upload.wikimedia.org')
    expect(info!.url).toBe('https://en.wikipedia.org/wiki/Brandenburg_Gate')
  })

  it('builds a link from the title when content_urls is absent', () => {
    const info = parseSummary({ title: 'Museumsinsel' }, 'de')
    expect(info!.url).toBe('https://de.wikipedia.org/wiki/Museumsinsel')
  })

  it('rejects disambiguation pages', () => {
    expect(parseSummary({ title: 'Oper', type: 'disambiguation' }, 'de')).toBeNull()
  })

  it('returns null for empty responses', () => {
    expect(parseSummary({}, 'de')).toBeNull()
  })
})

describe('parseSearch', () => {
  it('takes the first non-disambiguation hit', () => {
    const hit = parseSearch({
      pages: [
        { key: 'Oper', title: 'Oper', type: 'disambiguation' },
        { key: 'Oper_Berlin', title: 'Komische Oper Berlin' },
      ],
    })
    expect(hit).toEqual({ title: 'Komische Oper Berlin' })
  })

  it('returns null when there is nothing usable', () => {
    expect(parseSearch({ pages: [] })).toBeNull()
    expect(parseSearch({})).toBeNull()
  })
})
