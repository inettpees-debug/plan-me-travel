import { useState, type FormEvent } from 'react'
import Tile from '../components/Tile'
import PixelImage from '../components/PixelImage'
import Button from '../components/Button'
import { useT } from '../i18n'
import { assetById } from '../data'
import { betaEndpoint, submitBeta, type BetaResult } from '../api/beta'
import type { ColorToken } from '../data/types'

type State = 'idle' | 'sending' | 'ok' | 'no-endpoint' | 'error'

/** Beta-Formular (5 Spalten, weiß): Vorname, E-Mail, Anlass, WHU-Haken,
 *  Einwilligung – Versand an VITE_BETA_ENDPOINT. Ohne Endpunkt: ehrlicher
 *  Hinweis, kein Fake-Erfolg (Auftrag; server/ bleibt unangetastet).
 *  Nach erfolgreichem Versand ersetzt der Erfolg das Formular (Referenz). */
export default function BetaForm({
  color,
  assets,
}: {
  color: ColorToken | null
  assets?: string[]
}) {
  const { t } = useT()
  const ticket = assetById(assets?.[0])
  const tripOptions = [t('betaOpt1'), t('betaOpt2'), t('betaOpt3'), t('betaOpt4')]
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [tripIdx, setTripIdx] = useState(0)
  const [whu, setWhu] = useState(false)
  const [consent, setConsent] = useState(false)
  const [state, setState] = useState<State>('idle')

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!consent || !name || !email) return
    setState('sending')
    const result: BetaResult = await submitBeta(
      { name, email, tripFor: tripOptions[tripIdx], whu, updates: false },
      betaEndpoint(),
    )
    setState(result.ok ? 'ok' : result.reason === 'no-endpoint' ? 'no-endpoint' : 'error')
  }

  if (state === 'ok') {
    return (
      <Tile span={5} color={color} style={{ padding: 36, gap: 12 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'flex-start' }}>
          {ticket && <PixelImage asset={ticket} width={72} height={72} />}
          <h2 style={{ fontSize: 36, lineHeight: 1.03 }}>{t('betaSuccess')}</h2>
          <p className="muted" style={{ margin: 0, fontSize: 15, lineHeight: 1.5 }}>
            {t('betaSuccessText')}
          </p>
          <Button
            as="a"
            href="#/"
            variant="wine"
            style={{
              alignSelf: 'flex-start',
              height: 48,
              padding: '0 22px',
              fontSize: 15,
              fontWeight: 700,
            }}
          >
            {t('betaBackHome')}
          </Button>
        </div>
      </Tile>
    )
  }

  return (
    <Tile span={5} color={color} style={{ padding: 36, gap: 12 }}>
      <form className="beta-form" onSubmit={onSubmit}>
        <h2 style={{ fontSize: 32, lineHeight: 1.03 }}>{t('betaFormTitle')}</h2>
        <label htmlFor="beta-name">{t('betaFieldName')}</label>
        <input
          id="beta-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <label htmlFor="beta-mail">{t('betaFieldMail')}</label>
        <input
          id="beta-mail"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <label htmlFor="beta-trip">{t('betaFieldTrip')}</label>
        <select
          id="beta-trip"
          value={tripIdx}
          onChange={(e) => setTripIdx(Number(e.target.value))}
        >
          {tripOptions.map((opt, i) => (
            <option key={i} value={i}>
              {opt}
            </option>
          ))}
        </select>
        <label className="beta-check">
          <input type="checkbox" checked={whu} onChange={(e) => setWhu(e.target.checked)} />
          {/* TODO Inett prüfen (früherer Zugang für WHU-Studierende) */}
          <span>{t('betaOptWhu')}</span>
        </label>
        <label className="beta-check muted">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            required
          />
          {/* TODO Inett prüfen (DSGVO-Fassung, weicht von der Referenz ab) */}
          <span>{t('betaConsentText')}</span>
        </label>
        <Button
          variant="accent"
          size="lg"
          type="submit"
          disabled={state === 'sending'}
          style={{ width: '100%' }}
        >
          {t('betaSubmit')}
        </Button>
        {state === 'no-endpoint' && <p className="beta-msg">{t('betaNoEndpoint')}</p>}
        {state === 'error' && <p className="beta-msg err">{t('betaError')}</p>}
      </form>
    </Tile>
  )
}
