import LegalPage, { type LegalSection } from './LegalPage'
import type { TKey } from '../i18n/de'

/** Impressum (§ 5 DDG) – Entwurf mit Platzhaltern, TODO Inett prüfen. */
const SECTIONS: LegalSection[] = [
  { headingKey: 'impProviderH', paragraphKeys: ['impProviderName', 'impProviderAddress'] },
  { headingKey: 'impContactH', paragraphKeys: ['impContactEmail'] },
  { headingKey: 'impResponsibleH', paragraphKeys: ['impResponsibleP'] },
  { headingKey: 'impOdrH', paragraphKeys: ['impOdrP1', 'impOdrP2'] },
]

export default function Impressum() {
  return (
    <LegalPage titleKey={'imprint' as TKey} introKey="impIntro" sections={SECTIONS} />
  )
}
