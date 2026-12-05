import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import type { Card, CardInput, ColumnId, Priority } from './types'

interface CardRow {
  id: string
  title: string
  assignee: string | null
  priority: Priority
  due_date: string | null
  column_id: ColumnId
  board_id: string
  position: number
}

const fromRow = (r: CardRow): Card => ({
  id: r.id,
  title: r.title,
  assignee: r.assignee ?? '',
  priority: r.priority,
  dueDate: r.due_date ?? '',
  column: r.column_id,
  position: r.position,
})

const upsertLocal = (list: Card[], card: Card) =>
  list.some((c) => c.id === card.id) ? list.map((c) => (c.id === card.id ? card : c)) : [...list, card]

export function useCards(boardId: string) {
  const [cards, setCards] = useState<Card[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from('cards')
      .select('*')
      .eq('board_id', boardId)
      .order('position', { ascending: true })
    if (error) setError(error.message)
    else {
      setError(null)
      setCards((data as CardRow[]).map(fromRow))
    }
    setLoading(false)
  }, [boardId])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load()

    // Row-level security limits events to boards the user belongs to. Delete events only
    // carry the primary key, so we filter by board locally instead of in the subscription.
    const channel = supabase
      .channel(`cards-${boardId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'cards' }, (payload) => {
        if (payload.eventType === 'DELETE') {
          const id = (payload.old as { id: string }).id
          setCards((prev) => prev.filter((c) => c.id !== id))
        } else {
          const row = payload.new as CardRow
          if (row.board_id === boardId) setCards((prev) => upsertLocal(prev, fromRow(row)))
        }
      })
      .subscribe((status) => {
        // Re-sync after (re)connecting so nothing missed while offline is lost.
        if (status === 'SUBSCRIBED') void load()
      })

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [load, boardId])

  const fail = (message: string) => {
    setError(message)
    void load()
  }

  const addCard = async (input: CardInput, column: ColumnId) => {
    const { data, error } = await supabase
      .from('cards')
      .insert({
        title: input.title,
        assignee: input.assignee,
        priority: input.priority,
        due_date: input.dueDate || null,
        column_id: column,
        board_id: boardId,
      })
      .select()
      .single()
    if (error) return fail(error.message)
    setCards((prev) => upsertLocal(prev, fromRow(data as CardRow)))
  }

  const updateCard = async (id: string, input: CardInput) => {
    setCards((prev) => prev.map((c) => (c.id === id ? { ...c, ...input } : c)))
    const { error } = await supabase
      .from('cards')
      .update({ title: input.title, assignee: input.assignee, priority: input.priority, due_date: input.dueDate || null })
      .eq('id', id)
    if (error) fail(error.message)
  }

  /** Moves a card to a column and, when given, to a spot in it (see positionBetween). */
  const moveCard = async (id: string, column: ColumnId, position?: number) => {
    setCards((prev) => prev.map((c) => (c.id === id ? { ...c, column, ...(position != null ? { position } : {}) } : c)))
    const { error } = await supabase
      .from('cards')
      .update(position != null ? { column_id: column, position } : { column_id: column })
      .eq('id', id)
    if (error) fail(error.message)
  }

  const deleteCard = async (id: string) => {
    setCards((prev) => prev.filter((c) => c.id !== id))
    const { error } = await supabase.from('cards').delete().eq('id', id)
    if (error) fail(error.message)
  }

  return { cards, loading, error, addCard, updateCard, moveCard, deleteCard }
}
