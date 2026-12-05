import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { describeDue, displayName } from './dates'

describe('describeDue', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 5, 15, 0)) // Dec 5, 2026, 3 pm local time
  })
  afterEach(() => vi.useRealTimers())

  it('returns null when there is no due date', () => expect(describeDue('')).toBeNull())
  it('marks a past date as overdue', () => expect(describeDue('2026-12-03')).toEqual({ label: 'Dec 3', state: 'overdue' }))
  it('says Yesterday for one day late', () => expect(describeDue('2026-12-04')).toEqual({ label: 'Yesterday', state: 'overdue' }))
  it('says Today', () => expect(describeDue('2026-12-05')).toEqual({ label: 'Today', state: 'soon' }))
  it('says Tomorrow', () => expect(describeDue('2026-12-06')).toEqual({ label: 'Tomorrow', state: 'soon' }))
  it('treats two days out as soon', () => expect(describeDue('2026-12-07')).toEqual({ label: 'Dec 7', state: 'soon' }))
  it('treats later dates as not urgent', () => expect(describeDue('2026-12-20')).toEqual({ label: 'Dec 20', state: 'later' }))
  it('adds the year for dates in another year', () => expect(describeDue('2027-01-15')?.label).toBe('Jan 15, 2027'))
})

describe('displayName', () => {
  it('shows the name part of an email', () => expect(displayName('ana.test@example.com')).toBe('ana.test'))
  it('leaves other names unchanged', () => expect(displayName('Ana')).toBe('Ana'))
})
