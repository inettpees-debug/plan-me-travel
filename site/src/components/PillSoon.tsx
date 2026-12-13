import { useT } from '../i18n'

/**
 * „Bald“-Pill. Nie von Hand setzen – nur aus feature.status === 'soon'
 * (bzw. für Chip-Variante Bald: businessChipSoon nutzt dieselbe Optik).
 * Weinrot mit weißer Schrift; auf dunklen Kacheln (on-dark) invertiert.
 */
export default function PillSoon() {
  const { t } = useT()
  return <span className="pill-soon">{t('soon')}</span>
}

/** Chip: Pixelify 14px, Hintergrund soft (auf dunklen Kacheln weiß). */
export function Chip({ children }: { children: React.ReactNode }) {
  return <span className="chip">{children}</span>
}
