import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useT } from '../i18n'
import type { TKey } from '../i18n/de'

/** Nav-Einträge als Daten: Route + i18n-Key, keine Texte im JSX. */
const NAV_ITEMS: Array<{ href: string; key: TKey }> = [
  { href: '/inspiration', key: 'navInspiration' },
  { href: '/planen', key: 'navPlanen' },
  { href: '/buchen', key: 'navBuchen' },
  { href: '/geschaeftsreisen', key: 'navBusiness' },
]

/** Navigation: Wortmarke, Links (aktive = weiße Pill), „Zur Beta“ (Weinrot).
 *  Unter 900px: Burger öffnet das Mobile-Menü (in der Referenz noch offen). */
export default function Nav() {
  const { t } = useT()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)

  const close = () => setOpen(false)

  return (
    <>
      <nav className="site-nav">
        <a href="#/" className="wordmark" onClick={close}>
          Voyiant
        </a>
        <div className="nav-links">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={`#${item.href}`}
              className={pathname === item.href ? 'active' : ''}
            >
              {t(item.key)}
            </a>
          ))}
        </div>
        {/* Nav-CTA: Weinrot-Pill (theme.components.navCta) */}
        <a href="#/beta" className="btn btn-wine" style={{ height: 46, padding: '0 24px', fontSize: 15, fontWeight: 600 }}>
          {t('navBeta')}
        </a>
        <button
          className="nav-burger"
          aria-expanded={open}
          aria-label="Menü"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? (
            <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
              <path d="M4 4l12 12M16 4L4 16" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
              <path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
          )}
        </button>
      </nav>
      <div className={open ? 'nav-mobile-open' : ''}>
        <div className="nav-mobile">
          {NAV_ITEMS.map((item) => (
            <a key={item.href} href={`#${item.href}`} className={pathname === item.href ? 'active' : ''} onClick={close}>
              {t(item.key)}
            </a>
          ))}
          <a href="#/beta" onClick={close} className="btn btn-wine" style={{ alignSelf: 'flex-start', marginTop: 8 }}>
            {t('navBeta')}
          </a>
        </div>
      </div>
    </>
  )
}
