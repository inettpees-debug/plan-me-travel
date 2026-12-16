import LegalPage, { type LegalSection } from './LegalPage'

/** Datenschutz – ehrlicher Entwurf über die belegten Datenflüsse
 *  (keine Cookies/Analytics; localStorage, Server-Daten, offene APIs),
 *  TODO Inett prüfen (kein Rechtsrat). */
const SECTIONS: LegalSection[] = [
  { headingKey: 'privControllerH', paragraphKeys: ['privControllerP'] },
  { headingKey: 'privAccountH', paragraphKeys: ['privAccountP1', 'privAccountP2'] },
  { headingKey: 'privBetaH', paragraphKeys: ['privBetaP'] },
  { headingKey: 'privLocalH', paragraphKeys: ['privLocalP'] },
  { headingKey: 'privThirdPartyH', paragraphKeys: ['privThirdPartyP1', 'privThirdPartyP2', 'privThirdPartyP3'] },
  { headingKey: 'privRightsH', paragraphKeys: ['privRightsP1', 'privRightsP2'] },
  { headingKey: 'privComplaintH', paragraphKeys: ['privComplaintP'] },
  { headingKey: 'privRetentionH', paragraphKeys: ['privRetentionP'] },
]

export default function Datenschutz() {
  return <LegalPage titleKey="privacy" introKey="privIntro" sections={SECTIONS} />
}
