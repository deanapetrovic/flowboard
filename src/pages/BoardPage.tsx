import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../supabase'
import { useAuth } from '../authContext'
import Board from '../components/Board'
import ShareModal from '../components/ShareModal'
import { COLUMNS } from '../types'
import { friendlyError, useToast } from '../toastContext'
import { usePageTitle } from '../usePageTitle'

interface BoardInfo {
  id: string
  name: string
  ownerId: string
}

export default function BoardPage() {
  const { boardId = '' } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const [board, setBoard] = useState<BoardInfo | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing'>('loading')
  const [sharing, setSharing] = useState(false)
  usePageTitle(board?.name ?? (status === 'missing' ? 'Board not found' : null))

  useEffect(() => {
    let cancelled = false
    void supabase
      .from('boards')
      .select('id, name, owner_id')
      .eq('id', boardId)
      .maybeSingle()
      .then(({ data }) => {
        if (cancelled) return
        if (!data) setStatus('missing')
        else {
          const row = data as { id: string; name: string; owner_id: string }
          setBoard({ id: row.id, name: row.name, ownerId: row.owner_id })
          setStatus('ready')
        }
      })
    return () => {
      cancelled = true
    }
  }, [boardId])

  if (status === 'loading') return <p className="loading page-loading">Loading board…</p>
  if (status === 'missing' || !board) {
    return (
      <main className="boards-page">
        <div className="boards-inner">
          <h1>Board not found</h1>
          <p className="empty-note">
            It may have been deleted, or you don’t have access. <Link to="/boards">Back to boards</Link>
          </p>
        </div>
      </main>
    )
  }

  const isOwner = board.ownerId === user?.id

  const deleteBoard = async () => {
    if (!window.confirm(`Delete “${board.name}” and all its cards? This can’t be undone.`)) return
    const { error } = await supabase.from('boards').delete().eq('id', board.id)
    if (error) toast.show({ message: friendlyError(error.message), tone: 'error' })
    else {
      toast.show({ message: `Deleted “${board.name}”`, tone: 'success' })
      navigate('/boards', { replace: true })
    }
  }

  const leaveBoard = async () => {
    if (!user) return
    if (!window.confirm(`Leave “${board.name}”? You’ll need to be invited again to get back in.`)) return
    const { error } = await supabase.from('board_members').delete().eq('board_id', board.id).eq('user_id', user.id)
    if (error) toast.show({ message: friendlyError(error.message), tone: 'error' })
    else {
      toast.show({ message: `You left “${board.name}”`, tone: 'success' })
      navigate('/boards', { replace: true })
    }
  }

  return (
    <>
      <div className="subbar">
        <Link to="/boards" className="crumb">
          Boards
        </Link>
        <span className="crumb-sep">/</span>
        <h1>{board.name}</h1>
        <span className="subbar-meta">{COLUMNS.length} columns</span>
        <button type="button" className="btn-outline subbar-action" onClick={() => setSharing(true)}>
          Share
        </button>
      </div>
      <main className="main">
        <Board key={board.id} boardId={board.id} />
      </main>

      {sharing && user && (
        <ShareModal
          boardId={board.id}
          isOwner={isOwner}
          currentUserId={user.id}
          onClose={() => setSharing(false)}
          onDeleteBoard={() => void deleteBoard()}
          onLeaveBoard={() => void leaveBoard()}
        />
      )}
    </>
  )
}
