import { useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../authContext'
import { friendlyError } from '../toastContext'
import { usePageTitle } from '../usePageTitle'
import logo from '../assets/icons/logo-lg.svg'

type Mode = 'signin' | 'signup'

export default function LoginPage() {
  const { session, loading, signIn, signUp, resetPassword } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/boards'

  // The landing page links to /login?mode=signup for "Get started".
  const [mode, setMode] = useState<Mode>(() =>
    new URLSearchParams(location.search).get('mode') === 'signup' ? 'signup' : 'signin',
  )
  usePageTitle(mode === 'signin' ? 'Sign in' : 'Create account')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (!loading && session) return <Navigate to={from} replace />

  const switchMode = (next: Mode) => {
    setMode(next)
    setError(null)
    setNotice(null)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setNotice(null)
    if (mode === 'signin') {
      const err = await signIn(email.trim(), password)
      if (err) setError(friendlyError(err))
      else navigate(from, { replace: true })
    } else {
      const { error: err, needsConfirmation } = await signUp(email.trim(), password)
      if (err) setError(friendlyError(err))
      else if (needsConfirmation) {
        // Move to Sign in with the email kept, so they can log in right after confirming.
        setMode('signin')
        setPassword('')
        setNotice(`We sent a confirmation link to ${email.trim()}. Click it, then sign in here.`)
      }
      else navigate(from, { replace: true })
    }
    setBusy(false)
  }

  const forgotPassword = async () => {
    setError(null)
    setNotice(null)
    if (!email.trim()) return setError('Enter your email above, then click “Forgot password?” again.')
    setBusy(true)
    const err = await resetPassword(email.trim())
    setBusy(false)
    if (err) setError(friendlyError(err))
    else setNotice(`If ${email.trim()} has an account, a reset link is on its way.`)
  }

  return (
    <main className="auth-page">
      <div className="auth-brand">
        <span className="auth-logo">
          <img src={logo} alt="" width={24} height={24} />
        </span>
        <h1>FlowBoard</h1>
        <p>{mode === 'signin' ? 'Sign in to manage your boards' : 'Create an account to start organizing your work'}</p>
      </div>

      <div className="auth-card">
        <div className="tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signin'}
            className={`tab${mode === 'signin' ? ' tab-active' : ''}`}
            onClick={() => switchMode('signin')}
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signup'}
            className={`tab${mode === 'signup' ? ' tab-active' : ''}`}
            onClick={() => switchMode('signup')}
          >
            Sign up
          </button>
        </div>

        <form className="form" onSubmit={(e) => void submit(e)}>
          <label className="field">
            <span>Email Address</span>
            <input
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          <label className="field">
            <span>Password</span>
            <input
              type="password"
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              placeholder="••••••••"
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>

          {mode === 'signin' && (
            <button type="button" className="link-button forgot-link" onClick={() => void forgotPassword()} disabled={busy}>
              Forgot password?
            </button>
          )}

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          {notice && <p className="form-notice">{notice}</p>}

          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create account'}
          </button>
        </form>
      </div>
    </main>
  )
}
