import { render, screen, within } from '@testing-library/react'
import { TodoProvider } from '../context'
import ProgressPage from '../pages/ProgressPage'

function renderPage(todos, now) {
  render(
    <TodoProvider value={{ todos }}>
      <ProgressPage now={now} />
    </TodoProvider>
  )
}

const rows = (table) =>
  within(table)
    .getAllByRole('row')
    .slice(1)
    .map((r) => [within(r).getByRole('rowheader'), within(r).getByRole('cell')].map((c) => c.textContent))

describe('Progress page', () => {
  const now = new Date(2024, 5, 15, 12)
  const at = (d) => new Date(2024, 5, d, 9).getTime()

  test('shows the three charts with screen-reader tables holding the same numbers', () => {
    renderPage(
      [
        { id: 1, todo: 'A', priority: 'high', Completed: true, completedAt: at(15) },
        { id: 2, todo: 'B', priority: 'high', Completed: true, completedAt: at(15) },
        { id: 3, todo: 'C', priority: 'low', Completed: true, completedAt: at(12) },
        { id: 4, todo: 'D', priority: 'high', Completed: false },
        { id: 5, todo: 'E', priority: 'medium', Completed: false },
      ],
      now
    )

    expect(screen.getByRole('heading', { level: 1, name: 'Progress' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Completed in the last 7 days' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Completion rate' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Open tasks by priority' })).toBeInTheDocument()

    const figure = screen.getByRole('figure')
    expect(within(figure).getByText('3 tasks completed in the last 7 days.')).toBeInTheDocument()
    const weekTable = screen.getByRole('table', { name: 'Tasks completed per day, last 7 days' })
    const weekRows = rows(weekTable)
    expect(weekRows).toHaveLength(7)
    expect(weekRows.map((r) => r[1])).toEqual(['0', '0', '0', '1', '0', '0', '2'])
    expect(weekRows[6][0]).toBe(
      new Date(2024, 5, 15).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    )
    const bars = screen.getAllByTestId('day-bar')
    expect(bars).toHaveLength(7)
    expect(bars[6]).toHaveStyle({ height: '100%' })
    expect(bars[3]).toHaveStyle({ height: '50%' })
    expect(bars[0].closest('[aria-hidden="true"]')).not.toBeNull()

    expect(screen.getByRole('img', { name: '60% complete: 3 of 5 tasks done' })).toBeInTheDocument()
    expect(screen.getByText('3 of 5 tasks done')).toBeInTheDocument()

    const prioTable = screen.getByRole('table', { name: 'Open tasks by priority' })
    expect(rows(prioTable)).toEqual([
      ['High', '1'],
      ['Medium', '1'],
      ['Low', '0'],
    ])
  })

  test('shows empty states with no tasks', () => {
    renderPage([], now)
    expect(screen.getAllByText('No tasks yet')).toHaveLength(3)
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })
})
