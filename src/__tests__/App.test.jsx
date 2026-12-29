import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../App'

// Button labels copied exactly from TodoItem.jsx.
const EDIT = '\u270F\uFE0F' // ✏️
const SAVE = '\u{1F4C1}' // 📁
const DELETE = '\u274C' // ❌

const seed = (todos) => localStorage.setItem('todos', JSON.stringify(todos))
const saved = () => JSON.parse(localStorage.getItem('todos'))
const itemFor = (text) => within(screen.getByDisplayValue(text).closest('div'))

beforeEach(() => {
  localStorage.clear()
})

afterEach(() => {
  jest.restoreAllMocks()
})

describe('App', () => {
  test('with empty storage, shows the heading and no todo items', () => {
    render(<App />)

    expect(
      screen.getByRole('heading', { name: 'Manage Your Todos' })
    ).toBeInTheDocument()
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0)
  })

  test('adding two todos shows the newest first and saves both', async () => {
    let now = 1000
    jest.spyOn(Date, 'now').mockImplementation(() => ++now)
    const user = userEvent.setup()
    render(<App />)

    const input = screen.getByPlaceholderText('Write Todo...')
    await user.type(input, 'First{Enter}')
    await user.type(input, 'Second{Enter}')

    const texts = screen
      .getAllByRole('textbox')
      .filter((el) => el !== input)
      .map((el) => el.value)
    expect(texts).toEqual(['Second', 'First'])

    const stored = saved()
    expect(stored.map((t) => t.todo)).toEqual(['Second', 'First'])
    expect(stored.every((t) => t.Completed === false)).toBe(true)
    expect(new Set(stored.map((t) => t.id)).size).toBe(2)
  })

  test('todos already in localStorage appear on load', () => {
    seed([
      { id: 1, todo: 'Alpha', Completed: false },
      { id: 2, todo: 'Beta', Completed: false },
    ])
    render(<App />)

    expect(screen.getByDisplayValue('Alpha')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Beta')).toBeInTheDocument()
  })

  test('editing one todo updates and saves only that todo, keeping its id', async () => {
    seed([
      { id: 1, todo: 'Alpha', Completed: false },
      { id: 2, todo: 'Beta', Completed: false },
    ])
    const user = userEvent.setup()
    render(<App />)

    const item = itemFor('Alpha')
    await user.click(item.getByRole('button', { name: EDIT }))
    const text = screen.getByDisplayValue('Alpha')
    await user.clear(text)
    await user.type(text, 'Alpha edited')
    await user.click(item.getByRole('button', { name: SAVE }))

    expect(screen.getByDisplayValue('Alpha edited')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Beta')).toBeInTheDocument()
    expect(saved()).toEqual([
      { id: 1, todo: 'Alpha edited', Completed: false },
      { id: 2, todo: 'Beta', Completed: false },
    ])
  })

  test('deleting one todo removes only that todo', async () => {
    seed([
      { id: 1, todo: 'Alpha', Completed: false },
      { id: 2, todo: 'Beta', Completed: false },
    ])
    const user = userEvent.setup()
    render(<App />)

    await user.click(itemFor('Alpha').getByRole('button', { name: DELETE }))

    expect(screen.queryByDisplayValue('Alpha')).not.toBeInTheDocument()
    expect(screen.getByDisplayValue('Beta')).toBeInTheDocument()
    expect(saved()).toEqual([{ id: 2, todo: 'Beta', Completed: false }])
  })

  test('ticking a todo saves Completed: true, and ticking again saves Completed: false', async () => {
    seed([
      { id: 1, todo: 'Alpha', Completed: false },
      { id: 2, todo: 'Beta', Completed: false },
    ])
    const user = userEvent.setup()
    render(<App />)

    const checkbox = itemFor('Alpha').getByRole('checkbox')

    await user.click(checkbox)
    expect(saved()).toEqual([
      { id: 1, todo: 'Alpha', Completed: true },
      { id: 2, todo: 'Beta', Completed: false },
    ])

    await user.click(checkbox)
    expect(saved()).toEqual([
      { id: 1, todo: 'Alpha', Completed: false },
      { id: 2, todo: 'Beta', Completed: false },
    ])
  })

  test('an added todo is still shown after unmounting and rendering again', async () => {
    const user = userEvent.setup()
    const { unmount } = render(<App />)

    await user.type(screen.getByPlaceholderText('Write Todo...'), 'Persist me{Enter}')
    expect(screen.getByDisplayValue('Persist me')).toBeInTheDocument()

    unmount()
    render(<App />)

    expect(screen.getByDisplayValue('Persist me')).toBeInTheDocument()
  })

  test('a todo saved with Completed: true shows a ticked checkbox after loading', () => {
    seed([{ id: 1, todo: 'Finished', Completed: true }])
    render(<App />)

    expect(itemFor('Finished').getByRole('checkbox')).toBeChecked()
  })

  test('with no todos, shows "No todos yet"', () => {
    render(<App />)
    expect(screen.getByText('No todos yet')).toBeInTheDocument()
  })
})

const savedHistory = () => JSON.parse(localStorage.getItem('todoHistory'))
const tab = (name) => screen.getByRole('button', { name })
const historyBoxes = () => screen.queryAllByRole('listitem')

describe('History', () => {
  test('Todos tab is active by default and History starts empty', async () => {
    const user = userEvent.setup()
    render(<App />)

    expect(tab('Todos')).toHaveAttribute('aria-pressed', 'true')
    expect(tab('History')).toHaveAttribute('aria-pressed', 'false')

    await user.click(tab('History'))
    expect(tab('History')).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('No history yet')).toBeInTheDocument()
    expect(screen.queryByPlaceholderText('Write Todo...')).not.toBeInTheDocument()
  })

  test('adding and editing a todo logs nothing', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.type(screen.getByPlaceholderText('Write Todo...'), 'Alpha{Enter}')
    const item = itemFor('Alpha')
    await user.click(item.getByRole('button', { name: EDIT }))
    await user.type(screen.getByDisplayValue('Alpha'), ' edited')
    await user.click(item.getByRole('button', { name: SAVE }))
    expect(screen.getByDisplayValue('Alpha edited')).toBeInTheDocument()

    await user.click(tab('History'))
    expect(screen.getByText('No history yet')).toBeInTheDocument()
    expect(savedHistory()).toEqual([])
  })

  test('ticking logs one Completed entry; unticking logs nothing', async () => {
    seed([{ id: 1, todo: 'Alpha', Completed: false }])
    const user = userEvent.setup()
    render(<App />)

    const checkbox = itemFor('Alpha').getByRole('checkbox')
    await user.click(checkbox)
    expect(checkbox).toBeChecked()
    expect(savedHistory()).toHaveLength(1)
    expect(savedHistory()[0]).toMatchObject({
      todoId: 1,
      text: 'Alpha',
      action: 'completed',
    })

    await user.click(checkbox)
    expect(checkbox).not.toBeChecked()
    expect(savedHistory()).toHaveLength(1)

    await user.click(tab('History'))
    const boxes = historyBoxes()
    expect(boxes).toHaveLength(1)
    expect(within(boxes[0]).getByText('Completed')).toBeInTheDocument()
    expect(within(boxes[0]).getByText('Alpha')).toBeInTheDocument()
  })

  test('ticking a todo saved with lowercase completed: false moves it to Completed', async () => {
    seed([{ id: 1, todo: 'Old', completed: false }])
    const user = userEvent.setup()
    render(<App />)

    await user.click(itemFor('Old').getByRole('checkbox'))
    expect(saved()).toEqual([{ id: 1, todo: 'Old', Completed: true }])
  })

  test('deleting logs Deleted, the box stays after the todo is gone, newest first', async () => {
    seed([
      { id: 1, todo: 'Alpha', Completed: false },
      { id: 2, todo: 'Beta', Completed: false },
    ])
    let now = 1_700_000_000_000
    jest.spyOn(Date, 'now').mockImplementation(() => (now += 1000))
    const user = userEvent.setup()
    render(<App />)

    await user.click(itemFor('Alpha').getByRole('checkbox'))
    await user.click(itemFor('Beta').getByRole('button', { name: DELETE }))
    expect(screen.queryByDisplayValue('Beta')).not.toBeInTheDocument()

    await user.click(tab('History'))
    const boxes = historyBoxes()
    expect(boxes).toHaveLength(2)
    expect(within(boxes[0]).getByText('Deleted')).toBeInTheDocument()
    expect(within(boxes[0]).getByText('Beta')).toBeInTheDocument()
    expect(within(boxes[1]).getByText('Completed')).toBeInTheDocument()
    expect(within(boxes[1]).getByText('Alpha')).toBeInTheDocument()
    expect(savedHistory().map((e) => e.action)).toEqual(['deleted', 'completed'])
  })

  test('history survives unmounting and rendering again', async () => {
    seed([{ id: 1, todo: 'Alpha', Completed: false }])
    const user = userEvent.setup()
    const { unmount } = render(<App />)

    await user.click(itemFor('Alpha').getByRole('button', { name: DELETE }))
    unmount()

    render(<App />)
    await user.click(tab('History'))
    const boxes = historyBoxes()
    expect(boxes).toHaveLength(1)
    expect(within(boxes[0]).getByText('Deleted')).toBeInTheDocument()
    expect(within(boxes[0]).getByText('Alpha')).toBeInTheDocument()
  })

  test.each([
    ['malformed JSON', '{not json'],
    ['a non-array value', JSON.stringify({ a: 1 })],
    ['null', 'null'],
  ])('%s in todoHistory does not crash and shows empty history', async (_label, raw) => {
    localStorage.setItem('todoHistory', raw)
    const user = userEvent.setup()
    render(<App />)

    await user.click(tab('History'))
    expect(screen.getByText('No history yet')).toBeInTheDocument()
    expect(savedHistory()).toEqual([])
  })

  test('history keeps the newest 100 entries', async () => {
    const existing = Array.from({ length: 100 }, (_, i) => ({
      id: `old-${i}`,
      todoId: i,
      text: `Old ${i}`,
      action: 'deleted',
      at: 1000 + (100 - i),
    }))
    localStorage.setItem('todoHistory', JSON.stringify(existing))
    seed([{ id: 1, todo: 'Alpha', Completed: false }])
    const user = userEvent.setup()
    render(<App />)

    await user.click(itemFor('Alpha').getByRole('checkbox'))

    const stored = savedHistory()
    expect(stored).toHaveLength(100)
    expect(stored[0]).toMatchObject({ action: 'completed', text: 'Alpha' })
    expect(stored[1].id).toBe('old-0')
    expect(stored.some((e) => e.id === 'old-99')).toBe(false)
  })

  test('Clear history empties the list and saves []', async () => {
    seed([{ id: 1, todo: 'Alpha', Completed: false }])
    const user = userEvent.setup()
    render(<App />)

    await user.click(itemFor('Alpha').getByRole('checkbox'))
    await user.click(tab('History'))
    expect(historyBoxes()).toHaveLength(1)

    await user.click(screen.getByRole('button', { name: 'Clear history' }))
    expect(screen.getByText('No history yet')).toBeInTheDocument()
    expect(savedHistory()).toEqual([])
  })
})
