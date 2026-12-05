import { createContext, useContext } from 'react'
import type { Session, User } from '@supabase/supabase-js'

export interface AuthValue {
  session: Session | null
  user: User | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<string | null>
  signUp: (email: string, password: string) => Promise<{ error: string | null; needsConfirmation: boolean }>
  signOut: () => Promise<void>
  /** Emails a password reset link that opens /reset-password. Returns an error message or null. */
  resetPassword: (email: string) => Promise<string | null>
  /** Sets a new password for the signed-in (or recovering) user. Returns an error message or null. */
  updatePassword: (password: string) => Promise<string | null>
}

export const AuthContext = createContext<AuthValue | null>(null)

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
