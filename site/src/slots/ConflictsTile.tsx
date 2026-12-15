import Tile from '../components/Tile'
import Button from '../components/Button'
import { useT } from '../i18n'
import type { ColorToken } from '../data/types'

/** Konflikt-Kachel (Planen, weinrot): Label, Titel, Text + weißes
 *  Beispiel-Kärtchen mit Grund-Pill und Lösungs-Button – wie der
 *  Konflikt-Dialog der App, nie still. */
export default function ConflictsTile({ color }: { color: ColorToken | null }) {
  const { t } = useT()
  return (
    <Tile span={7} color={color} style={{ padding: 40, gap: 12, minHeight: 380 }}>
      <span className="label" style={{ color: '#fff' }}>
        {t('conflictLabel')}
      </span>
      <h2 style={{ fontSize: 40 }}>{t('feat_conflicts_title')}</h2>
      <p className="muted" style={{ margin: 0, fontSize: 15, maxWidth: 460 }}>
        {t('feat_conflicts_text')}
      </p>
      <div className="example-card">
        <div className="example-head">
          <strong style={{ fontSize: 15 }}>{t('conflictExampleTitle')}</strong>
          <span className="chip" style={{ background: 'var(--gelb)' }}>
            {t('conflictTag')}
          </span>
        </div>
        <Button variant="primary" className="btn-sm" style={{ alignSelf: 'flex-start' }}>
          {t('conflictFix')}
        </Button>
      </div>
    </Tile>
  )
}
