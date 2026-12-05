import { useRef, useState } from 'react'
import type { Card, CardInput, ColumnId } from '../types'
import { COLUMNS } from '../types'
import { useCards } from '../useCards'
import Column from './Column'
import CardModal from './CardModal'

type ModalState = { mode: 'create'; column: ColumnId } | { mode: 'edit'; card: Card } | null

export default function Board({ boardId }: { boardId: string }) {
  const { cards, loading, error, addCard, updateCard, moveCard, deleteCard } = useCards(boardId)
  const [modal, setModal] = useState<ModalState>(null)
  const draggingId = useRef<string | null>(null)

  const handleSave = (input: CardInput) => {
    if (!modal) return
    if (modal.mode === 'create') void addCard(input, modal.column)
    else void updateCard(modal.card.id, input)
    setModal(null)
  }

  const handleDeleteFromModal = () => {
    if (modal?.mode !== 'edit') return
    void deleteCard(modal.card.id)
    setModal(null)
  }

  const handleDrop = (column: ColumnId) => {
    const id = draggingId.current
    draggingId.current = null
    if (!id) return
    const card = cards.find((c) => c.id === id)
    if (card && card.column !== column) void moveCard(id, column)
  }

  return (
    <>
      {error && (
        <div className="error-banner" role="alert">
          {error}
        </div>
      )}
      {loading ? (
        <p className="loading">Loading board…</p>
      ) : (
        <div className="board">
          {COLUMNS.map((col) => (
            <Column
              key={col.id}
              id={col.id}
              label={col.label}
              cards={cards.filter((c) => c.column === col.id)}
              onAdd={(column) => setModal({ mode: 'create', column })}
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
          initial={modal.mode === 'edit' ? modal.card : null}
          onSave={handleSave}
          onDelete={modal.mode === 'edit' ? handleDeleteFromModal : undefined}
          onClose={() => setModal(null)}
        />
      )}
    </>
  )
}
