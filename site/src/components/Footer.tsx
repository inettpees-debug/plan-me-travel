import { useT } from '../i18n'

/**
 * Footer: Wortmarke, Claim, Impressum/Datenschutz (Platzhalter-Links, # –
 * Pflicht vor Livegang) und der DE/EN-Umschalter (Nutzerwunsch).
 */
export default function Footer() {
  const { t, lang, setLang } = useT()
  return (
    <footer className="site-footer">
      <span className="wordmark" style={{ fontSize: 28 }}>
        Voyiant
      </span>
      <span className="footer-claim">{t('footerClaim')}</span>
      <div className="footer-links">
        {/* Platzhalter: echte Ziele vor Livegang setzen (Impressum/Datenschutz) */}
        <a href="#">{t('imprint')}</a>
        <a href="#">{t('privacy')}</a>
        <span
          className="lang-switch"
          role="group"
          aria-label={t('language')}
        >
          <button className={lang === 'de' ? 'active' : ''} onClick={() => setLang('de')} disabled={lang === 'de'}>
            DE
          </button>
          <button className={lang === 'en' ? 'active' : ''} onClick={() => setLang('en')} disabled={lang === 'en'}>
            EN
          </button>
        </span>
      </div>
    </footer>
  )
}
