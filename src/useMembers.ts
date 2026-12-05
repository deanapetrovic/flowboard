import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import type { Member } from './types'

interface MemberRow {
  user_id: string
  email: string
  role: 'owner' | 'member'
}

/** Board members via the list_board_members RPC. Shared by the card editor and the Share dialog. */
export function useMembers(boardId: string) {
  const [members, setMembers] = useState<Member[]>([])
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    const { data, error } = await supabase.rpc('list_board_members', { p_board_id: boardId })
    if (error) setError(error.message)
    else {
      setError(null)
      setMembers((data as MemberRow[]).map((m) => ({ userId: m.user_id, email: m.email, role: m.role })))
    }
  }, [boardId])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reload()
  }, [reload])

  return { members, error, reload }
}
