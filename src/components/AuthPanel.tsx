import { useState, type FormEvent } from 'react'
import { useStore } from '../store'
import { useT } from '../i18n'
import { ApiError } from '../api/client'
import { login, register, logout } from '../sync/serverSync'

/** B1 account panel in the sidebar: login/register while logged out,
 *  email + logout while logged in. Sync runs silently in serverSync. */
export default function AuthPanel() {
  const { t } = useT()
  const auth = useStore((s) => s.auth)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [registerMode, setRegisterMode] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (auth.userId) {
    return (
      <div className="auth-panel">
        <p className="small muted">
          {t('authLoggedIn')} {auth.email}
        </p>
        <button className="link" onClick={() => void logout()}>
          {t('authLogout')}
        </button>
      </div>
    )
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      if (registerMode) await register(email.trim(), password)
      else await login(email.trim(), password)
    } catch (err) {
      const code = err instanceof ApiError ? err.code : null
      if (code === 'email-taken') setError(t('authEmailTaken'))
      else if (code === 'invalid-credentials') setError(t('authInvalidCredentials'))
      else if (code === 'weak-password') setError(t('authWeakPassword'))
      else setError(t('authErrorGeneric'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="auth-panel" onSubmit={submit}>
      <input
        type="email"
        required
        aria-label={t('authEmail')}
        placeholder={t('authEmail')}
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        autoComplete="email"
      />
      <input
        type="password"
        required
        minLength={registerMode ? 8 : undefined}
        aria-label={t('authPassword')}
        placeholder={t('authPassword')}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        autoComplete={registerMode ? 'new-password' : 'current-password'}
      />
      <button className="btn btn-primary btn-block" disabled={busy}>
        {registerMode ? t('authRegister') : t('authLogin')}
      </button>
      <button
        type="button"
        className="link"
        onClick={() => {
          setRegisterMode((v) => !v)
          setError(null)
        }}
      >
        {registerMode ? t('authToLogin') : t('authToRegister')}
      </button>
      {error && <p className="small muted">{error}</p>}
    </form>
  )
}
