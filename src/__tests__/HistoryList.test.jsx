import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HistoryList } from '../components'

const AT_1 = Date.UTC(2026, 11, 28, 10, 30)
const AT_2 = Date.UTC(2026, 11, 29, 8, 15)

const entries = [
  { id: 'b', todoId: 2, text: 'Beta', action: 'deleted', at: AT_2 },
  { id: 'a', todoId: 1, text: 'Alpha', action: 'completed', at: AT_1 },
]

describe('HistoryList', () => {
  test('with no entries, shows "No history yet" and no Clear button', () => {
    render(<HistoryList history={[]} onClear={jest.fn()} />)

    expect(screen.getByText('No history yet')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Clear history' })).not.toBeInTheDocument()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
  })

  test('renders each entry as one box with its label, text and time', () => {
    render(<HistoryList history={entries} onClear={jest.fn()} />)

    const boxes = screen.getAllByRole('listitem')
    expect(boxes).toHaveLength(2)

    const expected = [
      ['Deleted', 'Beta', AT_2],
      ['Completed', 'Alpha', AT_1],
    ]
    boxes.forEach((box, i) => {
      const [label, text, at] = expected[i]
      const scope = within(box)
      expect(scope.getByText(label)).toBeInTheDocument()
      expect(scope.getByText(text)).toBeInTheDocument()
      const time = box.querySelector('time')
      expect(time).toHaveAttribute('datetime', new Date(at).toISOString())
      expect(time).toHaveTextContent(new Date(at).toLocaleString())
    })
  })

  test('Clear history button calls onClear', async () => {
    const onClear = jest.fn()
    const user = userEvent.setup()
    render(<HistoryList history={entries} onClear={onClear} />)

    const button = screen.getByRole('button', { name: 'Clear history' })
    expect(button).toHaveAttribute('type', 'button')
    await user.click(button)

    expect(onClear).toHaveBeenCalledTimes(1)
  })
})
