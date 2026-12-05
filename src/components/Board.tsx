import { useEffect, useRef, useState } from 'react'
import { closestCorners, DndContext, DragOverlay } from '@dnd-kit/core'
import type { DragEndEvent, DragOverEvent, DragStartEvent } from '@dnd-kit/core'
import type { Card, CardInput, ColumnId } from '../types'
import { COLUMNS } from '../types'
import { useCards } from '../useCards'
import { useMembers } from '../useMembers'
import { friendlyError, useToast } from '../toastContext'
import Column from './Column'
import CardModal from './CardModal'
import { CardView } from './Card'
import { dropResult, laneOf, lanesFrom, moveAcross, positionBetween } from '../ordering'
import type { Lanes } from '../ordering'
import { useBoardSensors } from '../useBoardSensors'

type ModalState = { mode: 'edit'; card: Card } | null

const UNDO_WINDOW_MS = 6000

export default function Board({ boardId }: { boardId: string }) {
  const { cards, loading, error, addCard, updateCard, moveCard, deleteCard } = useCards(boardId)
  const { members } = useMembers(boardId)
  const toast = useToast()
  const [modal, setModal] = useState<ModalState>(null)

  // While dragging, the board shows this working copy of the order; it's saved on drop.
  const [dragLanes, setDragLanes] = useState<Lanes | null>(null)
  const [activeId, setActiveId] = useState<string | null>(null)

  const sensors = useBoardSensors()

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
    setDragLanes((prev) => (prev ? moveAcross(prev, a, o) : prev))
  }

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    const working = dragLanes
    setActiveId(null)
    setDragLanes(null)
    if (!over || !working) return

    const result = dropResult(visible, working, String(active.id), String(over.id))
    if (result) void moveCard(String(active.id), result.column, result.position)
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
