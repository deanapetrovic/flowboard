import { useState } from 'react'
import type { CardInput, ColumnId, Member, Priority } from '../types'
import { COLUMNS, PRIORITIES } from '../types'
import closeA from '../assets/icons/close-a.svg'
import closeB from '../assets/icons/close-b.svg'

interface Props {
  /** The card being edited, or null when creating one. */
  initial: (CardInput & { column: ColumnId }) | null
  members: Member[]
  onSave: (input: CardInput, column: ColumnId | null) => void
  onDelete?: () => void
  onClose: () => void
}

export default function CardModal({ initial, members, onSave, onDelete, onClose }: Props) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [assignee, setAssignee] = useState(initial?.assignee ?? '')
  const [priority, setPriority] = useState<Priority>(initial?.priority ?? 'Medium')
  const [dueDate, setDueDate] = useState(initial?.dueDate ?? '')
  const [column, setColumn] = useState<ColumnId | null>(initial?.column ?? null)

  const valid = title.trim() !== ''
  const dirty =
    title !== (initial?.title ?? '') ||
    assignee !== (initial?.assignee ?? '') ||
    priority !== (initial?.priority ?? 'Medium') ||
    dueDate !== (initial?.dueDate ?? '') ||
    column !== (initial?.column ?? null)

  // Keep older free-text assignees selectable even if they aren't a board member.
  const assigneeOptions = members.map((m) => m.email)
  if (assignee && !assigneeOptions.includes(assignee)) assigneeOptions.unshift(assignee)

  return (
    // Clicking the backdrop only closes the dialog when nothing would be lost.
    <div className="overlay" onMouseDown={() => !dirty && onClose()}>
      <form
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={initial ? 'Edit card' : 'New card'}
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.key === 'Escape' && onClose()}
        onSubmit={(e) => {
          e.preventDefault()
          if (valid) onSave({ title: title.trim(), assignee, priority, dueDate }, column)
        }}
      >
        <div className="modal-header">
          <h2>{initial ? 'Edit card' : 'New card'}</h2>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close">
            <img src={closeA} alt="" />
            <img src={closeB} alt="" />
          </button>
        </div>

        <div className="form">
          <label className="field">
            <span>Name</span>
            <input
              autoFocus
              placeholder="Enter card name..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </label>

          <div className="field-row">
            <label className="field field-small">
              <span>Assignee</span>
              <select value={assignee} onChange={(e) => setAssignee(e.target.value)}>
                <option value="">Unassigned</option>
                {assigneeOptions.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </label>

            {initial && column && (
              <label className="field field-small">
                <span>Column</span>
                <select value={column} onChange={(e) => setColumn(e.target.value as ColumnId)}>
                  {COLUMNS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          <div className="field-row">
            <label className="field field-small">
              <span>Priority</span>
              <select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
                {PRIORITIES.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>

            <label className="field field-small">
              <span>
                Due date <span className="optional">(optional)</span>
              </span>
              <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </label>
          </div>

          <div className="modal-actions">
            {onDelete && (
              <button type="button" className="btn btn-danger" onClick={onDelete}>
                Delete card
              </button>
            )}
            <div className="modal-actions-right">
              <button type="button" className="btn" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={!valid}>
                Save
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  )
}
