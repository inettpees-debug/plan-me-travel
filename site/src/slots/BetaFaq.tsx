import Tile from '../components/Tile'
import { useT } from '../i18n'
import type { ColorToken } from '../data/types'

/** FAQ-Kachel (Beta, weiß): Label, Titel, vier Frage-Antwort-Zeilen. */
const QUESTIONS: Array<{ q: 1 | 2 | 3 | 4 }> = [{ q: 1 }, { q: 2 }, { q: 3 }, { q: 4 }]

export default function BetaFaq({ color }: { color: ColorToken | null }) {
  const { t } = useT()
  return (
    <Tile span={8} color={color} style={{ padding: 36, gap: 12 }}>
      <span className="label">{t('betaFaqLabel')}</span>
      <h2 style={{ fontSize: 36 }}>{t('betaFaqTitle')}</h2>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        {QUESTIONS.map(({ q }) => (
          <div className="faq-row" key={q}>
            <strong style={{ fontSize: 16 }}>{t(`faqQ${q}` as 'faqQ1')}</strong>
            <span className="muted" style={{ fontSize: 14, lineHeight: 1.5 }}>
              {t(`faqA${q}` as 'faqA1')}
            </span>
          </div>
        ))}
      </div>
    </Tile>
  )
}
