import { useState } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import type { Card as CardType, ColumnId } from '../types'
import Card from './Card'
import plusIcon from '../assets/icons/plus.svg'
import uploadIcon from '../assets/icons/upload.svg'

interface Props {
  id: ColumnId
  label: string
  /** Cards in display order. */
  cards: CardType[]
  /** True while a card is being dragged over this column. */
  highlighted: boolean
  onQuickAdd: (title: string, column: ColumnId) => void
  onEdit: (card: CardType) => void
}

export default function Column({ id, label, cards, highlighted, onQuickAdd, onEdit }: Props) {
  // The whole column is a drop target, so cards can be dropped on empty columns too.
  const { setNodeRef } = useDroppable({ id })
  const [adding, setAdding] = useState(false)
  const [draft, setDraft] = useState('')

  const closeQuickAdd = () => {
    setAdding(false)
    setDraft('')
  }

  return (
    <section ref={setNodeRef} className={`column${highlighted ? ' column-over' : ''}`} data-testid={`column-${id}`}>
      <header className="column-header">
        <h2>{label}</h2>
        <span className="count">{cards.length}</span>
      </header>

      <SortableContext items={cards.map((c) => c.id)} strategy={verticalListSortingStrategy}>
        <div className="column-body">
          {cards.length === 0 && !adding ? (
            <div className="empty">
              <img src={uploadIcon} alt="" width={24} height={24} />
              <span>Drop a card here or add one below</span>
            </div>
          ) : (
            cards.map((card) => <Card key={card.id} card={card} onEdit={onEdit} />)
          )}
        </div>
      </SortableContext>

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
