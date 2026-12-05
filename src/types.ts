export type ColumnId = 'backlog' | 'in-progress' | 'in-review' | 'done'

export type Priority = 'High' | 'Medium' | 'Low'

export interface Card {
  id: string
  title: string
  assignee: string
  priority: Priority
  dueDate: string
  column: ColumnId
  /** Sort key within the column; lower comes first. */
  position: number
}

export interface Board {
  id: string
  name: string
  ownerId: string
  createdAt: string
}

export interface Member {
  userId: string
  email: string
  role: 'owner' | 'member'
}

export type CardInput = Omit<Card, 'id' | 'column' | 'position'>

export const COLUMNS: { id: ColumnId; label: string }[] = [
  { id: 'backlog', label: 'Backlog' },
  { id: 'in-progress', label: 'In Progress' },
  { id: 'in-review', label: 'In Review' },
  { id: 'done', label: 'Done' },
]

export const PRIORITIES: Priority[] = ['High', 'Medium', 'Low']
