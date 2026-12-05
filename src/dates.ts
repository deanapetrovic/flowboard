/** Helpers for the card due date, stored as 'YYYY-MM-DD' ('' means no due date). */

const parseLocal = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

const startOfToday = () => {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate())
}

export type DueState = 'overdue' | 'soon' | 'later'

export interface DueInfo {
  label: string
  state: DueState
}

/** Friendly label ("Today", "Tomorrow", "Dec 5") and urgency for a due date, or null when there is none. */
export function describeDue(iso: string): DueInfo | null {
  if (!iso) return null
  const date = parseLocal(iso)
  if (Number.isNaN(date.getTime())) return { label: iso, state: 'later' }

  const today = startOfToday()
  const days = Math.round((date.getTime() - today.getTime()) / 86_400_000)
  const short = date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(date.getFullYear() !== today.getFullYear() ? { year: 'numeric' } : {}),
  })

  if (days < 0) return { label: days === -1 ? 'Yesterday' : short, state: 'overdue' }
  if (days === 0) return { label: 'Today', state: 'soon' }
  if (days === 1) return { label: 'Tomorrow', state: 'soon' }
  if (days === 2) return { label: short, state: 'soon' }
  return { label: short, state: 'later' }
}

/** Shows the name part of an email ("ana" for "ana@example.com"); other values are returned unchanged. */
export const displayName = (value: string) => (value.includes('@') ? value.split('@')[0] : value)
