import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import Board from './Board'
import ToastProvider from './ToastProvider'
import type { Card } from '../types'

const cards: Card[] = [
  { id: 'c2', title: 'Second in Backlog', assignee: '', priority: 'Low', dueDate: '', column: 'backlog', position: 20 },
  { id: 'c1', title: 'First in Backlog', assignee: '', priority: 'High', dueDate: '', column: 'backlog', position: 10 },
  { id: 'c3', title: 'Shipping', assignee: '', priority: 'Medium', dueDate: '', column: 'in-progress', position: 5 },
]

const api = {
  addCard: vi.fn(),
  updateCard: vi.fn(),
  moveCard: vi.fn(),
  deleteCard: vi.fn(() => Promise.resolve()),
}

vi.mock('../useCards', () => ({
  useCards: () => ({ cards, loading: false, error: null, ...api }),
}))
vi.mock('../useMembers', () => ({
  useMembers: () => ({ members: [], error: null, reload: vi.fn() }),
}))

const renderBoard = () =>
  render(
    <ToastProvider>
      <Board boardId="b1" />
    </ToastProvider>,
  )

const titlesIn = (columnId: string) =>
  within(screen.getByTestId(`column-${columnId}`))
    .queryAllByTestId('card')
    .map((c) => c.querySelector('h3')?.textContent)

const deleteCardNamed = (title: string) => {
  fireEvent.click(screen.getByText(title))
  fireEvent.click(screen.getByRole('button', { name: 'Delete card' }))
}

describe('Board', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => {
    vi.useRealTimers()
    Object.values(api).forEach((fn) => fn.mockClear())
  })

  it('shows each column sorted by saved position', () => {
    renderBoard()
    expect(titlesIn('backlog')).toEqual(['First in Backlog', 'Second in Backlog'])
    expect(titlesIn('in-progress')).toEqual(['Shipping'])
    expect(titlesIn('done')).toEqual([])
  })

  it('quick-add creates a card with only a title', () => {
    renderBoard()
    fireEvent.click(screen.getByRole('button', { name: 'Add card to Done' }))
    const input = screen.getByLabelText('New card in Done')
    fireEvent.change(input, { target: { value: 'Retro notes' } })
    fireEvent.submit(input.closest('form')!)
    expect(api.addCard).toHaveBeenCalledWith({ title: 'Retro notes', assignee: '', priority: 'Medium', dueDate: '' }, 'done')
  })

  it('hides a deleted card and restores it with Undo, without deleting it', () => {
    renderBoard()
    deleteCardNamed('First in Backlog')
    expect(titlesIn('backlog')).toEqual(['Second in Backlog'])

    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(titlesIn('backlog')).toEqual(['First in Backlog', 'Second in Backlog'])

    act(() => vi.advanceTimersByTime(10_000))
    expect(api.deleteCard).not.toHaveBeenCalled()
  })

  it('deletes the card for real once the undo window passes', () => {
    renderBoard()
    deleteCardNamed('Shipping')
    expect(screen.getByText('Deleted “Shipping”')).toBeInTheDocument()
    expect(api.deleteCard).not.toHaveBeenCalled()

    act(() => vi.advanceTimersByTime(6_000))
    expect(api.deleteCard).toHaveBeenCalledWith('c3')
  })

  it('commits a pending delete when you leave the board', () => {
    const { unmount } = renderBoard()
    deleteCardNamed('Shipping')
    unmount()
    expect(api.deleteCard).toHaveBeenCalledWith('c3')
  })

  it('moving a card with the Column picker puts it at the bottom of that column', () => {
    renderBoard()
    fireEvent.click(screen.getByText('Shipping'))
    fireEvent.change(screen.getByLabelText('Column'), { target: { value: 'backlog' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(api.moveCard).toHaveBeenCalledWith('c3', 'backlog', 21) // after Second in Backlog (20)
  })
})
