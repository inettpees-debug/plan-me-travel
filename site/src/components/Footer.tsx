import { useT } from '../i18n'

/**
 * Footer: Wortmarke, Claim, Impressum/Datenschutz (echte Routen –
 * Rechts-Seiten, Entwürfe mit TODO-Markern) und der DE/EN-Umschalter.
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
        <a href="#/impressum">{t('imprint')}</a>
        <a href="#/datenschutz">{t('privacy')}</a>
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
