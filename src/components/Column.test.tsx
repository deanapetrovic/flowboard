import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { DndContext } from '@dnd-kit/core'
import { useBoardSensors } from '../useBoardSensors'
import Column from './Column'
import type { Card } from '../types'

const cards: Card[] = [
  { id: 'a', title: 'First', assignee: '', priority: 'Low', dueDate: '', column: 'backlog', position: 1 },
  { id: 'b', title: 'Second', assignee: 'ana@example.com', priority: 'High', dueDate: '', column: 'backlog', position: 2 },
]

// Same drag settings as the real board, so clicks and keys behave as they do in the app.
function BoardDnd({ children }: { children: ReactNode }) {
  return <DndContext sensors={useBoardSensors()}>{children}</DndContext>
}

const setup = (list: Card[] = cards) => {
  const onQuickAdd = vi.fn()
  const onEdit = vi.fn()
  render(
    <BoardDnd>
      <Column id="backlog" label="Backlog" cards={list} highlighted={false} onQuickAdd={onQuickAdd} onEdit={onEdit} />
    </BoardDnd>,
  )
  return { onQuickAdd, onEdit }
}

describe('Column', () => {
  it('shows its cards in the given order with a count', () => {
    setup()
    expect(screen.getAllByTestId('card').map((c) => c.querySelector('h3')?.textContent)).toEqual(['First', 'Second'])
    expect(screen.getByText('2')).toBeInTheDocument()
  })

  it('shows the empty state when there are no cards', () => {
    setup([])
    expect(screen.getByText('Drop a card here or add one below')).toBeInTheDocument()
  })

  it('quick-adds a card with Enter and stays open for the next one', async () => {
    const { onQuickAdd } = setup()
    await userEvent.click(screen.getByRole('button', { name: 'Add card to Backlog' }))
    const input = screen.getByLabelText('New card in Backlog')
    await userEvent.type(input, 'Call the printer{Enter}')
    expect(onQuickAdd).toHaveBeenCalledWith('Call the printer', 'backlog')
    expect(input).toHaveValue('')
    expect(screen.getByLabelText('New card in Backlog')).toBeInTheDocument()
  })

  it('ignores an empty quick-add and closes it with Escape', async () => {
    const { onQuickAdd } = setup()
    await userEvent.click(screen.getByRole('button', { name: 'Add card to Backlog' }))
    await userEvent.keyboard('{Enter}')
    expect(onQuickAdd).not.toHaveBeenCalled()
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByLabelText('New card in Backlog')).not.toBeInTheDocument()
  })

  it('opens a card with a click or Enter', async () => {
    const { onEdit } = setup()
    await userEvent.click(screen.getByText('First'))
    expect(onEdit).toHaveBeenLastCalledWith(cards[0])
    screen.getAllByTestId('card')[1].focus()
    await userEvent.keyboard('{Enter}')
    expect(onEdit).toHaveBeenLastCalledWith(cards[1])
  })
})
