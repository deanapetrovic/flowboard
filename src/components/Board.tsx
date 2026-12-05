import { useEffect, useRef, useState } from 'react'
import type { Card, CardInput, ColumnId } from '../types'
import { COLUMNS } from '../types'
import { useCards } from '../useCards'
import { useMembers } from '../useMembers'
import { friendlyError, useToast } from '../toastContext'
import Column from './Column'
import CardModal from './CardModal'

type ModalState = { mode: 'edit'; card: Card } | null

const UNDO_WINDOW_MS = 6000

export default function Board({ boardId }: { boardId: string }) {
  const { cards, loading, error, addCard, updateCard, moveCard, deleteCard } = useCards(boardId)
  const { members } = useMembers(boardId)
  const toast = useToast()
  const [modal, setModal] = useState<ModalState>(null)
  const draggingId = useRef<string | null>(null)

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

  const handleSave = (input: CardInput, column: ColumnId | null) => {
    if (!modal) return
    const { card } = modal
    void updateCard(card.id, input)
    if (column && column !== card.column) void moveCard(card.id, column)
    setModal(null)
  }

  const handleQuickAdd = (title: string, column: ColumnId) => {
    void addCard({ title, assignee: '', priority: 'Medium', dueDate: '' }, column)
  }

  const handleDrop = (column: ColumnId) => {
    const id = draggingId.current
    draggingId.current = null
    if (!id) return
    const card = cards.find((c) => c.id === id)
    if (card && card.column !== column) void moveCard(id, column)
  }

  const visible = cards.filter((c) => !pendingDeletes.has(c.id))

  return (
    <>
      {loading ? (
        <p className="loading">Loading board…</p>
      ) : (
        <div className="board">
          {COLUMNS.map((col) => (
            <Column
              key={col.id}
              id={col.id}
              label={col.label}
              cards={visible.filter((c) => c.column === col.id)}
              onQuickAdd={handleQuickAdd}
              onEdit={(card) => setModal({ mode: 'edit', card })}
              onDragStart={(id) => (draggingId.current = id)}
              onDragEnd={() => (draggingId.current = null)}
              onDropCard={handleDrop}
            />
          ))}
        </div>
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
