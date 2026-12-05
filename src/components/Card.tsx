import type { CSSProperties, HTMLAttributes, Ref } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { Card as CardType } from '../types'
import { describeDue, displayName } from '../dates'

interface ViewProps {
  card: CardType
  onEdit?: (card: CardType) => void
  nodeRef?: Ref<HTMLDivElement>
  style?: CSSProperties
  dragProps?: HTMLAttributes<HTMLDivElement>
  /** The placeholder left in the list while this card is being dragged. */
  placeholder?: boolean
  /** The copy that follows the pointer while dragging. */
  overlay?: boolean
}

/** How a card looks. Used in the list and as the floating copy while dragging. */
export function CardView({ card, onEdit, nodeRef, style, dragProps, placeholder, overlay }: ViewProps) {
  const due = describeDue(card.dueDate)
  // Finished cards are never "late".
  const dueState = card.column === 'done' ? 'later' : due?.state
  const { onKeyDown: dragKeyDown, ...restDragProps } = dragProps ?? {}

  return (
    <div
      ref={nodeRef}
      style={style}
      className={`card card-${card.column}${placeholder ? ' card-placeholder' : ''}${overlay ? ' card-overlay' : ''}`}
      role="button"
      tabIndex={0}
      data-testid="card"
      {...restDragProps}
      onClick={() => onEdit?.(card)}
      onKeyDown={(e) => {
        // Enter opens the card; Space picks it up to move with the arrow keys.
        if (e.key === 'Enter') {
          e.preventDefault()
          onEdit?.(card)
          return
        }
        dragKeyDown?.(e)
      }}
    >
      <h3 className="card-title">{card.title}</h3>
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

/** A card in a column that can be dragged to a new spot or another column. */
export default function Card({ card, onEdit }: { card: CardType; onEdit: (card: CardType) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: card.id })
  return (
    <CardView
      card={card}
      onEdit={onEdit}
      nodeRef={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      dragProps={{ ...attributes, ...listeners } as HTMLAttributes<HTMLDivElement>}
      placeholder={isDragging}
    />
  )
}
