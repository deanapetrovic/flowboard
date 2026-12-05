import type { Card, ColumnId } from './types'
import { COLUMNS } from './types'

/** Card ids per column, in display order. */
export type Lanes = Record<ColumnId, string[]>

export const isColumn = (id: string): id is ColumnId => COLUMNS.some((c) => c.id === id)

/** Groups cards into columns, each sorted by position (lowest first). */
export const lanesFrom = (cards: Card[]): Lanes => {
  const lanes = Object.fromEntries(COLUMNS.map((c) => [c.id, [] as string[]])) as Lanes
  for (const c of [...cards].sort((a, b) => a.position - b.position)) lanes[c.column].push(c.id)
  return lanes
}

/** The column an id belongs to: the column itself, or the column holding that card. */
export const laneOf = (id: string, lanes: Lanes): ColumnId | null =>
  isColumn(id) ? id : (COLUMNS.find((c) => lanes[c.id].includes(id))?.id ?? null)

/** A sort key that lands between two neighbours (either may be missing). */
export const positionBetween = (before?: number, after?: number, now = () => Date.now() / 1000) => {
  if (before != null && after != null) return (before + after) / 2
  if (before != null) return before + 1
  if (after != null) return after - 1
  return now()
}

/**
 * While dragging over another column: moves the card into that column of the working copy,
 * just before the card it's over (or at the end when it's over the column itself).
 * Returns the same object when nothing changes.
 */
export const moveAcross = (lanes: Lanes, activeId: string, overId: string): Lanes => {
  const from = laneOf(activeId, lanes)
  const to = laneOf(overId, lanes)
  if (!from || !to || from === to) return lanes
  const target = lanes[to].filter((id) => id !== activeId)
  const at = isColumn(overId) ? target.length : target.indexOf(overId)
  target.splice(at < 0 ? target.length : at, 0, activeId)
  return { ...lanes, [from]: lanes[from].filter((id) => id !== activeId), [to]: target }
}

/**
 * Where a dropped card should be saved: its column and a position between its new neighbours.
 * `working` is the order shown during the drag; `cards` are the cards as saved before it.
 * Returns null when the card ends up exactly where it started.
 */
export const dropResult = (
  cards: Card[],
  working: Lanes,
  activeId: string,
  overId: string,
): { column: ColumnId; position: number } | null => {
  const byId = new Map(cards.map((c) => [c.id, c]))
  const card = byId.get(activeId)
  const lane = laneOf(activeId, working)
  if (!card || !lane) return null

  let ids = working[lane]
  if (!isColumn(overId) && ids.includes(overId)) {
    const from = ids.indexOf(activeId)
    const to = ids.indexOf(overId)
    ids = [...ids]
    ids.splice(to, 0, ids.splice(from, 1)[0])
  }
  const index = ids.indexOf(activeId)

  if (lane === card.column && lanesFrom(cards)[lane].indexOf(activeId) === index) return null

  const before = byId.get(ids[index - 1])?.position
  const after = byId.get(ids[index + 1])?.position
  return { column: lane, position: positionBetween(before, after) }
}
