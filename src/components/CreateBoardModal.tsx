import { useState } from 'react'

interface Props {
  onCreate: (name: string) => Promise<void>
  onClose: () => void
}

export default function CreateBoardModal({ onCreate, onClose }: Props) {
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)

  const valid = name.trim() !== ''

  return (
    <div className="overlay" onMouseDown={onClose}>
      <form
        className="modal modal-sm"
        role="dialog"
        aria-modal="true"
        aria-label="Create board"
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.key === 'Escape' && onClose()}
        onSubmit={(e) => {
          e.preventDefault()
          if (!valid || busy) return
          setBusy(true)
          void onCreate(name.trim()).finally(() => setBusy(false))
        }}
      >
        <h2>Create board</h2>
        <label className="field">
          <span>Board name</span>
          <input
            autoFocus
            placeholder="e.g. Product Roadmap"
            maxLength={100}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </label>
        <div className="modal-actions modal-actions-plain">
          <div className="modal-actions-right">
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={!valid || busy}>
              Create
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
