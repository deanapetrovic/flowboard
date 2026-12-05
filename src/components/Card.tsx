import type { Card as CardType } from '../types'
import { describeDue, displayName } from '../dates'

interface Props {
  card: CardType
  onEdit: (card: CardType) => void
  onDragStart: (id: string) => void
  onDragEnd: () => void
}

export default function Card({ card, onEdit, onDragStart, onDragEnd }: Props) {
  const due = describeDue(card.dueDate)
  // Finished cards are never "late".
  const dueState = card.column === 'done' ? 'later' : due?.state

  return (
    <div
      className={`card card-${card.column}`}
      draggable
      role="button"
      tabIndex={0}
      data-testid="card"
      onClick={() => onEdit(card)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onEdit(card)
        }
      }}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = 'move'
        e.dataTransfer.setData('text/plain', card.id)
        onDragStart(card.id)
      }}
      onDragEnd={onDragEnd}
    >
      <div className="card-title">{card.title}</div>
      <div className="card-meta">
        <span className={`badge badge-${card.priority.toLowerCase()}`}>{card.priority}</span>
        {card.assignee && <span title={card.assignee}>{displayName(card.assignee)}</span>}
        {due && (
          <span className={`due due-${dueState}`} title={card.dueDate}>
            {dueState === 'overdue' ? `Overdue · ${due.label}` : `Due ${due.label}`}
          </span>
        )}
      </div>
    </div>
  )
}
