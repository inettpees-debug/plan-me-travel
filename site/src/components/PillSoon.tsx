import { useT } from '../i18n'

/**
 * „Bald“-Pill. Nie von Hand setzen – nur aus feature.status === 'soon'.
 * Ton: weinrot (Standard, auch auf Ultramarin wie in der Referenz) oder
 * hell (weiß mit dunkler Schrift, z. B. Guides-Kachel).
 */
export default function PillSoon({ tone = 'wine' }: { tone?: 'wine' | 'light' }) {
  const { t } = useT()
  return (
    <span className={tone === 'light' ? 'pill-soon pill-soon-light' : 'pill-soon'}>
      {t('soon')}
    </span>
  )
}

/** Chip: Pixelify 14px, Hintergrund soft (auf dunklen Kacheln weiß). */
export function Chip({ children }: { children: React.ReactNode }) {
  return <span className="chip">{children}</span>
}
