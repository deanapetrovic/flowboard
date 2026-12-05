import { describe, expect, it } from 'vitest'
import { friendlyError } from './toastContext'

describe('friendlyError', () => {
  it.each([
    ['Invalid login credentials', 'Invalid email or password.'],
    ['Email not confirmed', 'Please confirm your email first. Check your inbox for the link.'],
    ['User already registered', 'An account with this email already exists. Try signing in.'],
    ['TypeError: Failed to fetch', 'Can’t reach the server. Check your connection and try again.'],
    ['duplicate key value violates unique constraint', 'That person is already on this board.'],
  ])('turns "%s" into plain language', (raw, friendly) => {
    expect(friendlyError(raw)).toBe(friendly)
  })

  it('passes unknown messages through unchanged', () => {
    expect(friendlyError('Too many invites in the last hour. Please try again later.')).toBe(
      'Too many invites in the last hour. Please try again later.',
    )
  })
})
