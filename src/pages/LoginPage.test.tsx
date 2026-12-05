import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import LoginPage from './LoginPage'
import { AuthContext } from '../authContext'
import type { AuthValue } from '../authContext'

const auth: AuthValue = {
  session: null,
  user: null,
  loading: false,
  signIn: vi.fn(async () => null),
  signUp: vi.fn(async () => ({ error: null, needsConfirmation: true })),
  signOut: vi.fn(async () => {}),
  resetPassword: vi.fn(async () => null),
  updatePassword: vi.fn(async () => null),
}

const renderAt = (url: string) =>
  render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter initialEntries={[url]}>
        <LoginPage />
      </MemoryRouter>
    </AuthContext.Provider>,
  )

describe('LoginPage', () => {
  it('opens on Sign in by default', () => {
    renderAt('/login')
    expect(screen.getByRole('tab', { name: 'Sign in' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeInTheDocument()
    expect(document.title).toBe('Sign in · FlowBoard')
  })

  it('opens on Sign up from the landing page link (?mode=signup)', () => {
    renderAt('/login?mode=signup')
    expect(screen.getByRole('tab', { name: 'Sign up' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('button', { name: 'Create account' })).toBeInTheDocument()
    expect(document.title).toBe('Create account · FlowBoard')
  })
})
