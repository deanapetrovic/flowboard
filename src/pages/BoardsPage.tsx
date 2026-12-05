import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../supabase'
import { useAuth } from '../authContext'
import type { Board } from '../types'
import { usePageTitle } from '../usePageTitle'
import CreateBoardModal from '../components/CreateBoardModal'
import plusWhite from '../assets/icons/plus-white.svg'

interface BoardRow {
  id: string
  name: string
  owner_id: string
  created_at: string
}

const fromRow = (r: BoardRow): Board => ({ id: r.id, name: r.name, ownerId: r.owner_id, createdAt: r.created_at })

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

export default function BoardsPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  usePageTitle('My Boards')
  const [boards, setBoards] = useState<Board[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    let cancelled = false
    void supabase
      .from('boards')
      .select('id, name, owner_id, created_at')
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) setError(error.message)
        else setBoards((data as BoardRow[]).map(fromRow))
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const createBoard = async (name: string) => {
    const { data, error } = await supabase.from('boards').insert({ name }).select('id').single()
    if (error) {
      setError(error.message)
      setCreating(false)
      return
    }
    navigate(`/boards/${(data as { id: string }).id}`)
  }

  return (
    <main className="boards-page">
      <div className="boards-inner">
        <div className="boards-header">
          <h1>My Boards</h1>
          <button type="button" className="btn-new" onClick={() => setCreating(true)}>
            <img src={plusWhite} alt="" width={18} height={18} />
            New Board
          </button>
        </div>

        {error && (
          <div className="error-banner" role="alert">
            {error}
          </div>
        )}

        {loading ? (
          <p className="loading">Loading boards…</p>
        ) : boards.length === 0 ? (
          <p className="empty-note">You don’t have any boards yet. Create one to get started.</p>
        ) : (
          <ul className="boards-grid">
            {boards.map((b) => (
              <li key={b.id}>
                <Link to={`/boards/${b.id}`} className="board-card">
                  <h2 className="board-card-name">{b.name}</h2>
                  <span className="board-card-meta">
                    {formatDate(b.createdAt)}
                    {b.ownerId !== user?.id && ' · Shared with you'}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      {creating && <CreateBoardModal onCreate={createBoard} onClose={() => setCreating(false)} />}
    </main>
  )
}
