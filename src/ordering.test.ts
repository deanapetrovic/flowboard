import { describe, expect, it } from 'vitest'
import type { Card, ColumnId } from './types'
import { dropResult, laneOf, lanesFrom, moveAcross, positionBetween } from './ordering'

const card = (id: string, column: ColumnId, position: number): Card => ({
  id,
  title: id,
  assignee: '',
  priority: 'Medium',
  dueDate: '',
  column,
  position,
})

// Backlog: a(1), b(2), c(3) · In Progress: x(10) · In Review and Done empty.
const cards = [card('c', 'backlog', 3), card('a', 'backlog', 1), card('x', 'in-progress', 10), card('b', 'backlog', 2)]

describe('lanesFrom', () => {
  it('groups cards by column, sorted by position', () => {
    expect(lanesFrom(cards)).toEqual({ backlog: ['a', 'b', 'c'], 'in-progress': ['x'], 'in-review': [], done: [] })
  })
})

describe('laneOf', () => {
  const lanes = lanesFrom(cards)
  it('finds the column holding a card', () => expect(laneOf('x', lanes)).toBe('in-progress'))
  it('treats a column id as that column', () => expect(laneOf('done', lanes)).toBe('done'))
  it('returns null for an unknown id', () => expect(laneOf('nope', lanes)).toBeNull())
})

describe('positionBetween', () => {
  it('takes the midpoint between two neighbours', () => expect(positionBetween(2, 3)).toBe(2.5))
  it('goes after the last card', () => expect(positionBetween(5)).toBe(6))
  it('goes before the first card', () => expect(positionBetween(undefined, 5)).toBe(4))
  it('uses the current time in an empty column', () => expect(positionBetween(undefined, undefined, () => 42)).toBe(42))
})

describe('moveAcross', () => {
  const lanes = lanesFrom(cards)
  it('moves a card into another column before the card it is over', () => {
    expect(moveAcross(lanes, 'b', 'x')).toMatchObject({ backlog: ['a', 'c'], 'in-progress': ['b', 'x'] })
  })
  it('moves a card to the end when it is over an empty column', () => {
    expect(moveAcross(lanes, 'a', 'done')).toMatchObject({ backlog: ['b', 'c'], done: ['a'] })
  })
  it('leaves the lanes untouched within the same column', () => {
    expect(moveAcross(lanes, 'a', 'c')).toBe(lanes)
  })
})

describe('dropResult', () => {
  const lanes = lanesFrom(cards)

  it('reorders within a column: dropping a on c puts it between c and nothing', () => {
    // a moves to c's spot (last) → after c(3)
    expect(dropResult(cards, lanes, 'a', 'c')).toEqual({ column: 'backlog', position: 4 })
  })

  it('reorders within a column: dropping c on a puts it before a', () => {
    expect(dropResult(cards, lanes, 'c', 'a')).toEqual({ column: 'backlog', position: 0 })
  })

  it('reorders into the middle: dropping a on b puts it between b and c', () => {
    expect(dropResult(cards, lanes, 'a', 'b')).toEqual({ column: 'backlog', position: 2.5 })
  })

  it('moves to another column, landing where the gap is shown', () => {
    // Entering In Progress over x puts b before x; dropping on x then takes x's slot (as the
    // sortable list shows it), so b is saved just after x.
    const working = moveAcross(lanes, 'b', 'x')
    expect(dropResult(cards, working, 'b', 'x')).toEqual({ column: 'in-progress', position: 11 })
  })

  it('moves to the top of another column when dropped on itself right after entering', () => {
    const working = moveAcross(lanes, 'b', 'x') // In Progress: b, x
    expect(dropResult(cards, working, 'b', 'b')).toEqual({ column: 'in-progress', position: 9 })
  })

  it('moves into an empty column', () => {
    const working = moveAcross(lanes, 'c', 'done')
    const result = dropResult(cards, working, 'c', 'done')
    expect(result?.column).toBe('done')
    expect(typeof result?.position).toBe('number')
  })

  it('returns null when the card is dropped where it started', () => {
    expect(dropResult(cards, lanes, 'b', 'b')).toBeNull()
    expect(dropResult(cards, lanes, 'b', 'backlog')).toBeNull()
  })

  it('returns null for an unknown card', () => {
    expect(dropResult(cards, lanes, 'nope', 'a')).toBeNull()
  })
})
