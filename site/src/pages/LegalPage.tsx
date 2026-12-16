import { useT } from '../i18n'
import type { TKey } from '../i18n/de'

/** Ein Abschnitt der Rechts-Seiten: Überschrift + Absätze (alles i18n-Keys). */
export interface LegalSection {
  headingKey: TKey
  paragraphKeys: TKey[]
}

/**
 * Einheitlicher Rahmen für Impressum und Datenschutz: weiße Karte im
 * Site-Design, Titel, optionaler Intro-Absatz, Abschnitte aus i18n-Keys.
 * Texte sind Entwürfe mit `// TODO Inett prüfen`-Markern (kein Rechtsrat).
 */
export default function LegalPage({
  titleKey,
  introKey,
  sections,
}: {
  titleKey: TKey
  introKey?: TKey
  sections: LegalSection[]
}) {
  const { t } = useT()
  return (
    <article className="tile tile-white legal-card">
      <h1 className="legal-title">{t(titleKey)}</h1>
      {introKey && <p className="legal-intro">{t(introKey)}</p>}
      {sections.map((s) => (
        <section className="legal-section" key={s.headingKey}>
          <h2>{t(s.headingKey)}</h2>
          {s.paragraphKeys.map((k) => (
            <p key={k}>{t(k)}</p>
          ))}
        </section>
      ))}
    </article>
  )
}
