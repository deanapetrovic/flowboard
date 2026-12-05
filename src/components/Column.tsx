import { useState } from 'react'
import type { Card as CardType, ColumnId } from '../types'
import Card from './Card'
import plusIcon from '../assets/icons/plus.svg'
import uploadIcon from '../assets/icons/upload.svg'

interface Props {
  id: ColumnId
  label: string
  cards: CardType[]
  onAdd: (column: ColumnId) => void
  onEdit: (card: CardType) => void
  onDragStart: (id: string) => void
  onDragEnd: () => void
  onDropCard: (column: ColumnId) => void
}

export default function Column({ id, label, cards, onAdd, onEdit, onDragStart, onDragEnd, onDropCard }: Props) {
  const [over, setOver] = useState(false)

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
        {cards.length === 0 ? (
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

      <button type="button" className="add-card" onClick={() => onAdd(id)} aria-label={`Add card to ${label}`}>
        <img src={plusIcon} alt="" width={16} height={16} />
        Add card
      </button>
    </section>
  )
}
