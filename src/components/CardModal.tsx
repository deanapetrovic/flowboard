import { useState } from 'react'
import type { CardInput, Priority } from '../types'
import { PRIORITIES } from '../types'
import closeA from '../assets/icons/close-a.svg'
import closeB from '../assets/icons/close-b.svg'

interface Props {
  initial: CardInput | null
  onSave: (input: CardInput) => void
  onDelete?: () => void
  onClose: () => void
}

const today = () => new Date().toISOString().slice(0, 10)

export default function CardModal({ initial, onSave, onDelete, onClose }: Props) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [assignee, setAssignee] = useState(initial?.assignee ?? '')
  const [priority, setPriority] = useState<Priority>(initial?.priority ?? 'Medium')
  const [dueDate, setDueDate] = useState(initial?.dueDate ?? today())

  const valid = title.trim() !== '' && assignee.trim() !== '' && dueDate !== ''

  return (
    <div className="overlay" onMouseDown={onClose}>
      <form
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={initial ? 'Edit card' : 'New card'}
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.key === 'Escape' && onClose()}
        onSubmit={(e) => {
          e.preventDefault()
          if (valid) onSave({ title: title.trim(), assignee: assignee.trim(), priority, dueDate })
        }}
      >
        <div className="modal-header">
          <h3>{initial ? 'Edit card' : 'New card'}</h3>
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

          <label className="field field-small">
            <span>Assignee</span>
            <input
              placeholder="Who is working on this?"
              value={assignee}
              onChange={(e) => setAssignee(e.target.value)}
              required
            />
          </label>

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
              <span>Due date</span>
              <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} required />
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
