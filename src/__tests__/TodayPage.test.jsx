import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../App'
import { addDays, todayString } from '../utils/dates'

const seed = (todos) => localStorage.setItem('todos', JSON.stringify(todos))
const saved = () => JSON.parse(localStorage.getItem('todos'))

beforeEach(() => {
  localStorage.clear()
  window.location.hash = ''
})

describe('Today page', () => {
  test('shows Overdue, Due today and Next 7 days in order with the right tasks', async () => {
    const today = todayString()
    seed([
      { id: 1, todo: 'Late', dueDate: addDays(today, -2), Completed: false },
      { id: 2, todo: 'Now low', dueDate: today, priority: 'low', Completed: false },
      { id: 3, todo: 'Now high', dueDate: today, priority: 'high', Completed: false },
      { id: 4, todo: 'Soon', dueDate: addDays(today, 3), Completed: false },
      { id: 5, todo: 'Far', dueDate: addDays(today, 8), Completed: false },
      { id: 6, todo: 'Done', dueDate: today, Completed: true },
      { id: 7, todo: 'Undated', Completed: false },
    ])
    const user = userEvent.setup()
    render(<App />)

    expect(screen.getByRole('heading', { level: 1, name: 'Today' })).toBeInTheDocument()
    const h2s = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    expect(h2s).toEqual(['Overdue', 'Due today', 'Next 7 days'])

    const names = (label) =>
      within(screen.getByRole('list', { name: label }))
        .getAllByRole('listitem')
        .map((li) => li.querySelector('p').textContent)
    expect(names('Overdue')).toEqual(['Late'])
    expect(names('Due today')).toEqual(['Now high', 'Now low'])
    expect(names('Next 7 days')).toEqual(['Soon'])
    expect(screen.queryByText('Far')).not.toBeInTheDocument()
    expect(screen.queryByText('Done')).not.toBeInTheDocument()
    expect(screen.queryByText('Undated')).not.toBeInTheDocument()

    await user.click(screen.getByRole('checkbox', { name: 'Mark "Late" complete' }))
    expect(screen.queryByText('Late')).not.toBeInTheDocument()
    expect(saved().find((t) => t.id === 1)).toMatchObject({ Completed: true, completedAt: expect.any(Number) })
    expect(screen.getByText('Nothing overdue.')).toBeInTheDocument()
  })

  test('every row has the slide-in animation', () => {
    const today = todayString()
    seed([
      { id: 1, todo: 'Late', dueDate: addDays(today, -1), Completed: false },
      { id: 2, todo: 'Now', dueDate: today, Completed: false },
    ])
    render(<App />)

    const rows = screen.getAllByRole('listitem')
    expect(rows).toHaveLength(2)
    rows.forEach((row) => expect(row).toHaveClass('animate-slide-up'))
  })

  test('with nothing due shows the empty message and its button opens Tasks', async () => {
    seed([{ id: 1, todo: 'Someday', Completed: false }])
    const user = userEvent.setup()
    render(<App />)

    expect(screen.getByText('Nothing due in the next 7 days.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Go to Tasks' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Tasks' })).toBeInTheDocument()
    expect(window.location.hash).toBe('#/tasks')
  })
})
