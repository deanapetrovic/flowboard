import { useState } from 'react'
import type { Card as CardType, ColumnId } from '../types'
import Card from './Card'
import plusIcon from '../assets/icons/plus.svg'
import uploadIcon from '../assets/icons/upload.svg'

interface Props {
  id: ColumnId
  label: string
  cards: CardType[]
  onQuickAdd: (title: string, column: ColumnId) => void
  onEdit: (card: CardType) => void
  onDragStart: (id: string) => void
  onDragEnd: () => void
  onDropCard: (column: ColumnId) => void
}

export default function Column({ id, label, cards, onQuickAdd, onEdit, onDragStart, onDragEnd, onDropCard }: Props) {
  const [over, setOver] = useState(false)
  const [adding, setAdding] = useState(false)
  const [draft, setDraft] = useState('')

  const closeQuickAdd = () => {
    setAdding(false)
    setDraft('')
  }

  return (
    <section
      className={`column${over ? ' column-over' : ''}`}
      data-testid={`column-${id}`}
      onDragOver={(e) => {
        e.preventDefault()
        e.dataTransfer.dropEffect = 'move'
        setOver(true)
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false)
      }}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        onDropCard(id)
      }}
    >
      <header className="column-header">
        <h2>{label}</h2>
        <span className="count">{cards.length}</span>
      </header>

      <div className="column-body">
        {cards.length === 0 && !adding ? (
          <div className="empty">
            <img src={uploadIcon} alt="" width={24} height={24} />
            <span>Drop a card here or add one below</span>
          </div>
        ) : (
          cards.map((card) => (
            <Card key={card.id} card={card} onEdit={onEdit} onDragStart={onDragStart} onDragEnd={onDragEnd} />
          ))
        )}
      </div>

      {adding ? (
        <form
          className="quick-add"
          onSubmit={(e) => {
            e.preventDefault()
            const title = draft.trim()
            if (!title) return
            onQuickAdd(title, id)
            setDraft('') // stay open so several cards can be added in a row
          }}
        >
          <input
            autoFocus
            className="quick-add-input"
            placeholder="Card name, then Enter"
            aria-label={`New card in ${label}`}
            maxLength={200}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && closeQuickAdd()}
            onBlur={() => !draft.trim() && closeQuickAdd()}
          />
          <div className="quick-add-actions">
            <button type="submit" className="btn btn-primary btn-sm" disabled={!draft.trim()}>
              Add
            </button>
            <button type="button" className="link-button" onMouseDown={(e) => e.preventDefault()} onClick={closeQuickAdd}>
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <button type="button" className="add-card" onClick={() => setAdding(true)} aria-label={`Add card to ${label}`}>
          <img src={plusIcon} alt="" width={16} height={16} />
          Add card
        </button>
      )}
    </section>
  )
}
