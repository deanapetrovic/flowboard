import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../authContext'
import { friendlyError, useToast } from '../toastContext'
import { usePageTitle } from '../usePageTitle'
import logo from '../assets/icons/logo-lg.svg'

/** Landing page for the password reset email. Supabase signs the user in from the link, then they pick a new password. */
export default function ResetPasswordPage() {
  const { session, loading, updatePassword } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  usePageTitle('Reset password')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (password !== confirm) return setError('Passwords don’t match.')
    setBusy(true)
    setError(null)
    const err = await updatePassword(password)
    setBusy(false)
    if (err) return setError(friendlyError(err))
    toast.show({ message: 'Password updated. You’re signed in.', tone: 'success' })
    navigate('/boards', { replace: true })
  }

  return (
    <main className="auth-page">
      <div className="auth-brand">
        <span className="auth-logo">
          <img src={logo} alt="" width={24} height={24} />
        </span>
        <h1>FlowBoard</h1>
        <p>Choose a new password</p>
      </div>

      <div className="auth-card">
        {loading ? (
          <p className="loading">Checking your reset link…</p>
        ) : !session ? (
          <p className="form-error">
            This reset link is invalid or has expired. <Link to="/login">Request a new one</Link>.
          </p>
        ) : (
          <form className="form" onSubmit={(e) => void submit(e)}>
            <label className="field">
              <span>New password</span>
              <input
                type="password"
                autoComplete="new-password"
                minLength={6}
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </label>
            <label className="field">
              <span>Confirm new password</span>
              <input
                type="password"
                autoComplete="new-password"
                minLength={6}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                required
              />
            </label>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
              {busy ? 'Saving…' : 'Save password'}
            </button>
          </form>
        )}
      </div>
    </main>
  )
}
