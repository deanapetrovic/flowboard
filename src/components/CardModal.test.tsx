import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import CardModal from './CardModal'
import type { CardInput, ColumnId, Member } from '../types'

const members: Member[] = [
  { userId: 'u1', email: 'owner@example.com', role: 'owner' },
  { userId: 'u2', email: 'ana@example.com', role: 'member' },
]

const existing: CardInput & { column: ColumnId } = {
  title: 'Write release notes',
  assignee: 'ana@example.com',
  priority: 'High',
  dueDate: '2026-12-10',
  column: 'in-progress',
}

const setup = (initial: (CardInput & { column: ColumnId }) | null = existing) => {
  const onSave = vi.fn()
  const onClose = vi.fn()
  const onDelete = vi.fn()
  render(<CardModal initial={initial} members={members} onSave={onSave} onClose={onClose} onDelete={onDelete} />)
  return { onSave, onClose, onDelete, backdrop: () => screen.getByRole('dialog').parentElement! }
}

describe('CardModal', () => {
  it('saves a card with only a title (assignee and due date are optional)', async () => {
    const { onSave } = setup(null)
    await userEvent.type(screen.getByLabelText('Name'), 'Plan the launch')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(onSave).toHaveBeenCalledWith({ title: 'Plan the launch', assignee: '', priority: 'Medium', dueDate: '' }, null)
  })

  it('keeps Save disabled until there is a title', () => {
    setup(null)
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()
  })

  it('lists board members plus Unassigned as assignees', () => {
    setup()
    const options = Array.from((screen.getByLabelText('Assignee') as HTMLSelectElement).options).map((o) => o.text)
    expect(options).toEqual(['Unassigned', 'owner@example.com', 'ana@example.com'])
  })

  it('moves the card with the Column picker', async () => {
    const { onSave } = setup()
    await userEvent.selectOptions(screen.getByLabelText('Column'), 'done')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ title: 'Write release notes' }), 'done')
  })

  it('closes on a backdrop click when nothing changed', () => {
    const { onClose, backdrop } = setup()
    fireEvent.mouseDown(backdrop())
    expect(onClose).toHaveBeenCalled()
  })

  it('stays open on a backdrop click when there are unsaved edits', async () => {
    const { onClose, backdrop } = setup()
    await userEvent.type(screen.getByLabelText('Name'), ' v2')
    fireEvent.mouseDown(backdrop())
    expect(onClose).not.toHaveBeenCalled()
  })

  it('still closes with Escape when there are edits', async () => {
    const { onClose } = setup()
    await userEvent.type(screen.getByLabelText('Name'), ' v2')
    await userEvent.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalled()
  })
})
