import { createContext, useContext } from 'react'

export type ToastTone = 'info' | 'success' | 'error'

export interface ToastOptions {
  message: string
  tone?: ToastTone
  /** Optional button inside the toast, e.g. "Undo". Clicking it dismisses the toast without calling onExpire. */
  action?: { label: string; onClick: () => void }
  /** How long the toast stays up, in ms. */
  duration?: number
  /** Called when the toast times out or is closed (not when its action is clicked or it is dismissed in code). */
  onExpire?: () => void
}

export interface ToastValue {
  show: (options: ToastOptions) => number
  /** Removes a toast without calling its onExpire. */
  dismiss: (id: number) => void
}

export const ToastContext = createContext<ToastValue | null>(null)

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used inside ToastProvider')
  return ctx
}

/** Turns raw Supabase / network errors into plain language. Falls back to the original message. */
export function friendlyError(message: string): string {
  const m = message.toLowerCase()
  if (m.includes('invalid login credentials')) return 'Invalid email or password.'
  if (m.includes('email not confirmed')) return 'Please confirm your email first. Check your inbox for the link.'
  if (m.includes('user already registered')) return 'An account with this email already exists. Try signing in.'
  if (m.includes('password should be at least')) return 'Password must be at least 6 characters.'
  if (m.includes('rate limit')) return 'Too many attempts. Please wait a minute and try again.'
  if (m.includes('no user') || m.includes('user not found')) return 'No FlowBoard account uses that email. Ask them to sign up first.'
  if (m.includes('already a member') || m.includes('duplicate key')) return 'That person is already on this board.'
  if (m.includes('failed to fetch') || m.includes('network')) return 'Can’t reach the server. Check your connection and try again.'
  return message
}
