import { useEffect, useRef, useState } from 'react'
import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import type { DragEndEvent, DragOverEvent, DragStartEvent } from '@dnd-kit/core'
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import type { Card, CardInput, ColumnId } from '../types'
import { COLUMNS } from '../types'
import { useCards } from '../useCards'
import { useMembers } from '../useMembers'
import { friendlyError, useToast } from '../toastContext'
import Column from './Column'
import CardModal from './CardModal'
import { CardView } from './Card'

type ModalState = { mode: 'edit'; card: Card } | null

/** Card ids per column, in display order. */
type Lanes = Record<ColumnId, string[]>

const UNDO_WINDOW_MS = 6000

const isColumn = (id: string): id is ColumnId => COLUMNS.some((c) => c.id === id)

const lanesFrom = (cards: Card[]): Lanes => {
  const lanes = Object.fromEntries(COLUMNS.map((c) => [c.id, [] as string[]])) as Lanes
  for (const c of [...cards].sort((a, b) => a.position - b.position)) lanes[c.column].push(c.id)
  return lanes
}

const laneOf = (id: string, lanes: Lanes): ColumnId | null =>
  isColumn(id) ? id : (COLUMNS.find((c) => lanes[c.id].includes(id))?.id ?? null)

/** A sort key that lands between two neighbours (either may be missing). */
const positionBetween = (before?: number, after?: number) => {
  if (before != null && after != null) return (before + after) / 2
  if (before != null) return before + 1
  if (after != null) return after - 1
  return Date.now() / 1000
}

export default function Board({ boardId }: { boardId: string }) {
  const { cards, loading, error, addCard, updateCard, moveCard, deleteCard } = useCards(boardId)
  const { members } = useMembers(boardId)
  const toast = useToast()
  const [modal, setModal] = useState<ModalState>(null)

  // While dragging, the board shows this working copy of the order; it's saved on drop.
  const [dragLanes, setDragLanes] = useState<Lanes | null>(null)
  const [activeId, setActiveId] = useState<string | null>(null)

  // Mouse: drag after moving 6px (a plain click still opens the card).
  // Touch: press and hold briefly, so swiping still scrolls the board.
  // Keyboard: Space to pick up, arrows to move, Space to drop, Escape to cancel.
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space'] },
    }),
  )

  // Cards waiting for their undo window to pass before they are really deleted.
  const [pendingDeletes, setPendingDeletes] = useState<Set<string>>(new Set())
  const pendingToasts = useRef(new Map<string, number>())

  useEffect(() => {
    if (error) toast.show({ message: friendlyError(error), tone: 'error' })
  }, [error, toast])

  // Leaving the board commits any deletes that are still waiting on their undo window.
  const deleteRef = useRef(deleteCard)
  useEffect(() => {
    deleteRef.current = deleteCard
  })
  useEffect(() => {
    const pending = pendingToasts.current
    return () => {
      pending.forEach((toastId, cardId) => {
        toast.dismiss(toastId)
        void deleteRef.current(cardId)
      })
      pending.clear()
    }
  }, [toast])

  const unhide = (id: string) =>
    setPendingDeletes((prev) => {
      const next = new Set(prev)
      next.delete(id)
      return next
    })

  const deleteWithUndo = (card: Card) => {
    setPendingDeletes((prev) => new Set(prev).add(card.id))
    const toastId = toast.show({
      message: `Deleted “${card.title}”`,
      duration: UNDO_WINDOW_MS,
      action: {
        label: 'Undo',
        onClick: () => {
          pendingToasts.current.delete(card.id)
          unhide(card.id)
        },
      },
      onExpire: () => {
        if (!pendingToasts.current.delete(card.id)) return
        void deleteCard(card.id).then(() => unhide(card.id))
      },
    })
    pendingToasts.current.set(card.id, toastId)
  }

  const visible = cards.filter((c) => !pendingDeletes.has(c.id))
  const byId = new Map(visible.map((c) => [c.id, c]))
  const lanes = dragLanes ?? lanesFrom(visible)
  const activeCard = activeId ? byId.get(activeId) : undefined
  const activeLane = activeId ? laneOf(activeId, lanes) : null

  const handleSave = (input: CardInput, column: ColumnId | null) => {
    if (!modal) return
    const { card } = modal
    void updateCard(card.id, input)
    if (column && column !== card.column) {
      // Moved with the Column picker: put it at the bottom of the new column.
      const last = lanes[column].at(-1)
      void moveCard(card.id, column, positionBetween(last ? byId.get(last)?.position : undefined))
    }
    setModal(null)
  }

  const handleQuickAdd = (title: string, column: ColumnId) => {
    void addCard({ title, assignee: '', priority: 'Medium', dueDate: '' }, column)
  }

  const handleDragStart = ({ active }: DragStartEvent) => {
    setActiveId(String(active.id))
    setDragLanes(lanesFrom(visible))
  }

  // Crossing into another column: move the card there in the working copy right away,
  // so the other column opens a gap where it will land.
  const handleDragOver = ({ active, over }: DragOverEvent) => {
    if (!over) return
    const a = String(active.id)
    const o = String(over.id)
    setDragLanes((prev) => {
      if (!prev) return prev
      const from = laneOf(a, prev)
      const to = laneOf(o, prev)
      if (!from || !to || from === to) return prev
      const target = prev[to].filter((id) => id !== a)
      const at = isColumn(o) ? target.length : target.indexOf(o)
      target.splice(at < 0 ? target.length : at, 0, a)
      return { ...prev, [from]: prev[from].filter((id) => id !== a), [to]: target }
    })
  }

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    const working = dragLanes
    setActiveId(null)
    setDragLanes(null)
    if (!over || !working) return

    const a = String(active.id)
    const o = String(over.id)
    const card = byId.get(a)
    const lane = laneOf(a, working)
    if (!card || !lane) return

    let ids = working[lane]
    if (!isColumn(o) && ids.includes(o)) ids = arrayMove(ids, ids.indexOf(a), ids.indexOf(o))
    const index = ids.indexOf(a)

    // Dropped where it started: nothing to save.
    if (lane === card.column && lanesFrom(visible)[lane].indexOf(a) === index) return

    const before = byId.get(ids[index - 1])?.position
    const after = byId.get(ids[index + 1])?.position
    void moveCard(a, lane, positionBetween(before, after))
  }

  const handleDragCancel = () => {
    setActiveId(null)
    setDragLanes(null)
  }

  return (
    <>
      {loading ? (
        <p className="loading">Loading board…</p>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
          onDragCancel={handleDragCancel}
        >
          <div className="board">
            {COLUMNS.map((col) => (
              <Column
                key={col.id}
                id={col.id}
                label={col.label}
                cards={lanes[col.id].map((id) => byId.get(id)).filter((c): c is Card => !!c)}
                highlighted={activeLane === col.id}
                onQuickAdd={handleQuickAdd}
                onEdit={(card) => setModal({ mode: 'edit', card })}
              />
            ))}
          </div>
          <DragOverlay>{activeCard ? <CardView card={activeCard} overlay /> : null}</DragOverlay>
        </DndContext>
      )}

      {modal && (
        <CardModal
          initial={modal.card}
          members={members}
          onSave={handleSave}
          onDelete={() => {
            deleteWithUndo(modal.card)
            setModal(null)
          }}
          onClose={() => setModal(null)}
        />
      )}
    </>
  )
}
