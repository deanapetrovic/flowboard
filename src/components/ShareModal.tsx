import { useState } from 'react'
import type { FormEvent } from 'react'
import { supabase } from '../supabase'
import { useMembers } from '../useMembers'
import { friendlyError, useToast } from '../toastContext'
import closeA from '../assets/icons/close-a.svg'
import closeB from '../assets/icons/close-b.svg'

interface Props {
  boardId: string
  isOwner: boolean
  currentUserId: string
  onClose: () => void
  onDeleteBoard: () => void
  onLeaveBoard: () => void
}

export default function ShareModal({ boardId, isOwner, currentUserId, onClose, onDeleteBoard, onLeaveBoard }: Props) {
  const { members, error: loadError, reload: load } = useMembers(boardId)
  const toast = useToast()
  const [email, setEmail] = useState('')
  const [actionError, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const error = actionError ?? (loadError && friendlyError(loadError))

  const invite = async (e: FormEvent) => {
    e.preventDefault()
    if (!email.trim()) return
    setBusy(true)
    setError(null)
    const { error } = await supabase.rpc('add_board_member', { p_board_id: boardId, p_email: email.trim() })
    if (error) setError(friendlyError(error.message))
    else {
      toast.show({ message: `Invited ${email.trim()}`, tone: 'success' })
      setEmail('')
      await load()
    }
    setBusy(false)
  }

  const remove = async (userId: string, memberEmail: string) => {
    if (!window.confirm(`Remove ${memberEmail} from this board? They will lose access right away.`)) return
    setError(null)
    const { error } = await supabase.from('board_members').delete().eq('board_id', boardId).eq('user_id', userId)
    if (error) setError(friendlyError(error.message))
    else {
      toast.show({ message: `Removed ${memberEmail}`, tone: 'success' })
      await load()
    }
  }

  return (
    <div className="overlay" onMouseDown={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label="Share board"
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.key === 'Escape' && onClose()}
      >
        <div className="modal-header">
          <h2>Share board</h2>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close">
            <img src={closeA} alt="" />
            <img src={closeB} alt="" />
          </button>
        </div>

        {isOwner && (
          <form className="invite-row" onSubmit={(e) => void invite(e)}>
            <label className="field invite-field">
              <span>Invite by email</span>
              <input
                type="email"
                placeholder="teammate@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              Invite
            </button>
          </form>
        )}

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <ul className="member-list">
          {members.map((m) => (
            <li key={m.userId} className="member">
              <span className="member-email">
                {m.email}
                {m.userId === currentUserId && ' (you)'}
              </span>
              <span className="member-role">{m.role === 'owner' ? 'Owner' : 'Member'}</span>
              {isOwner && m.role !== 'owner' && (
                <button type="button" className="link-button danger-link" onClick={() => void remove(m.userId, m.email)}>
                  Remove
                </button>
              )}
            </li>
          ))}
        </ul>

        <div className="modal-actions">
          {isOwner ? (
            <button type="button" className="btn btn-danger" onClick={onDeleteBoard}>
              Delete board
            </button>
          ) : (
            <button type="button" className="btn btn-danger" onClick={onLeaveBoard}>
              Leave board
            </button>
          )}
          <div className="modal-actions-right">
            <button type="button" className="btn" onClick={onClose}>
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
