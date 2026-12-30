import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../App'
import { todayString } from '../utils/task'

// Button labels from TodoItem.jsx: `Edit "X"`, `Delete "X"` and `Mark "X" complete`.
// Every use is scoped to one card, so any title matches.
const EDIT = /^Edit ".*"$/
const DELETE = /^Delete ".*"$/
const COMPLETE = /^Mark ".*" complete$/

// Fields every saved task has after this change, for old or title-only tasks.
const DEFAULTS = { notes: '', dueDate: null, priority: 'medium', tags: [], subtasks: [] }

const seed = (todos) => localStorage.setItem('todos', JSON.stringify(todos))
const saved = () => JSON.parse(localStorage.getItem('todos'))
const itemFor = (text) => within(screen.getByDisplayValue(text).closest('article'))
const cardTitles = () =>
  screen.getAllByRole('article').map((a) => within(a).getByLabelText('Task title').value)
const addInput = () => screen.getAllByPlaceholderText('Write Todo...')[0]

beforeEach(() => {
  localStorage.clear()
  window.location.hash = '#/tasks'
})

afterEach(() => {
  jest.restoreAllMocks()
})

describe('App', () => {
  test('with empty storage, shows the heading and no todo items', () => {
    render(<App />)

    expect(
      screen.getByRole('heading', { level: 1, name: 'Tasks' })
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

    expect(cardTitles()).toEqual(['Second', 'First'])

    const stored = saved()
    expect(stored.map((t) => t.todo)).toEqual(['Second', 'First'])
    expect(stored.every((t) => t.Completed === false)).toBe(true)
    expect(new Set(stored.map((t) => t.id)).size).toBe(2)
  })

  test('adding with every field filled saves them all and the card shows them', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.type(screen.getByLabelText('Title'), '  Plan trip  ')
    await user.type(screen.getByLabelText('Notes'), 'Book hotel')
    await user.type(screen.getByLabelText('Due date'), '2999-12-31')
    await user.selectOptions(screen.getByLabelText('Priority'), 'high')
    await user.type(screen.getByLabelText('Tags'), 'travel, home')
    await user.click(screen.getByRole('button', { name: 'Add' }))

    const [stored] = saved()
    expect(stored).toEqual({
      id: expect.any(Number),
      todo: 'Plan trip',
      notes: 'Book hotel',
      dueDate: '2999-12-31',
      priority: 'high',
      tags: ['travel', 'home'],
      subtasks: [],
      Completed: false,
    })

    const card = itemFor('Plan trip')
    expect(card.getByText('High')).toBeInTheDocument()
    expect(card.getByText(`Due ${new Date(2999, 11, 31).toLocaleDateString()}`)).toBeInTheDocument()
    expect(card.getByText('#travel')).toBeInTheDocument()
    expect(card.getByText('#home')).toBeInTheDocument()
    expect(card.getByText('Book hotel')).toBeInTheDocument()
  })

  test('adding with only a title saves medium priority, no due date, empty notes and no tags', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.type(addInput(), 'Just a title{Enter}')

    expect(saved()).toEqual([
      { id: expect.any(Number), todo: 'Just a title', ...DEFAULTS, Completed: false },
    ])
    expect(itemFor('Just a title').getByText('Medium')).toBeInTheDocument()
  })

  test('an empty or spaces-only title shows the message, adds nothing, and typing clears it', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Add' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Title is required.')
    expect(screen.getByLabelText('Title')).toHaveAttribute('aria-invalid', 'true')

    await user.type(screen.getByLabelText('Title'), '   ')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Add' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Title is required.')

    expect(screen.queryAllByRole('article')).toHaveLength(0)
    expect(screen.getByText('No todos yet')).toBeInTheDocument()
    expect(saved()).toEqual([])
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
    const text = item.getByLabelText('Title')
    await user.clear(text)
    await user.type(text, 'Alpha edited')
    await user.click(item.getByRole('button', { name: 'Save' }))

    expect(screen.getByDisplayValue('Alpha edited')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Beta')).toBeInTheDocument()
    expect(saved()).toEqual([
      { id: 1, todo: 'Alpha edited', ...DEFAULTS, Completed: false },
      { id: 2, todo: 'Beta', ...DEFAULTS, Completed: false },
    ])
  })

  test('editing every field saves them and keeps the id; Cancel changes nothing', async () => {
    seed([{ id: 1, todo: 'Alpha', Completed: false }])
    const user = userEvent.setup()
    render(<App />)

    const item = itemFor('Alpha')
    await user.click(item.getByRole('button', { name: EDIT }))
    await user.type(item.getByLabelText('Title'), ' changed')
    await user.click(item.getByRole('button', { name: 'Cancel' }))
    expect(screen.getByDisplayValue('Alpha')).toHaveAttribute('readonly')
    expect(saved()).toEqual([{ id: 1, todo: 'Alpha', ...DEFAULTS, Completed: false }])

    await user.click(item.getByRole('button', { name: EDIT }))
    await user.clear(item.getByLabelText('Title'))
    await user.type(item.getByLabelText('Title'), 'Alpha v2')
    await user.type(item.getByLabelText('Notes'), 'Some notes')
    await user.type(item.getByLabelText('Due date'), '2000-01-01')
    await user.selectOptions(item.getByLabelText('Priority'), 'low')
    await user.type(item.getByLabelText('Tags'), 'a, b')
    await user.click(item.getByRole('button', { name: 'Save' }))

    expect(saved()).toEqual([
      {
        id: 1,
        todo: 'Alpha v2',
        notes: 'Some notes',
        dueDate: '2000-01-01',
        priority: 'low',
        tags: ['a', 'b'],
        subtasks: [],
        Completed: false,
      },
    ])
    const card = itemFor('Alpha v2')
    expect(card.getByText('Low')).toBeInTheDocument()
    expect(card.getByText('Overdue')).toBeInTheDocument()
  })

  test('saving an edit with an empty title shows the message and keeps the task', async () => {
    seed([{ id: 1, todo: 'Alpha', Completed: false }])
    const user = userEvent.setup()
    render(<App />)

    const item = itemFor('Alpha')
    await user.click(item.getByRole('button', { name: EDIT }))
    await user.clear(item.getByLabelText('Title'))
    await user.click(item.getByRole('button', { name: 'Save' }))

    expect(item.getByRole('alert')).toHaveTextContent('Title is required.')
    expect(saved()).toEqual([{ id: 1, todo: 'Alpha', ...DEFAULTS, Completed: false }])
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
    expect(saved()).toEqual([{ id: 2, todo: 'Beta', ...DEFAULTS, Completed: false }])
  })

  test('ticking a todo saves Completed: true, and ticking again saves Completed: false', async () => {
    seed([
      { id: 1, todo: 'Alpha', Completed: false },
      { id: 2, todo: 'Beta', Completed: false },
    ])
    const user = userEvent.setup()
    render(<App />)

    const checkbox = itemFor('Alpha').getByRole('checkbox', { name: COMPLETE })
    expect(screen.getByText('2 left')).toBeInTheDocument()

    await user.click(checkbox)
    expect(saved()).toEqual([
      { id: 1, todo: 'Alpha', ...DEFAULTS, Completed: true, completedAt: expect.any(Number) },
      { id: 2, todo: 'Beta', ...DEFAULTS, Completed: false },
    ])
    expect(screen.getByText('1 left')).toBeInTheDocument()

    await user.click(checkbox)
    expect(saved()).toEqual([
      { id: 1, todo: 'Alpha', ...DEFAULTS, Completed: false },
      { id: 2, todo: 'Beta', ...DEFAULTS, Completed: false },
    ])
    expect(screen.getByText('2 left')).toBeInTheDocument()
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

  test('a fully filled task survives unmounting and rendering again', async () => {
    const user = userEvent.setup()
    const { unmount } = render(<App />)

    await user.type(screen.getByLabelText('Title'), 'Full')
    await user.type(screen.getByLabelText('Due date'), '2999-12-31')
    await user.selectOptions(screen.getByLabelText('Priority'), 'high')
    await user.type(screen.getByLabelText('Tags'), 'x')
    await user.type(screen.getByLabelText('Notes'), 'n')
    await user.click(screen.getByRole('button', { name: 'Add' }))
    const before = saved()

    unmount()
    render(<App />)

    expect(saved()).toEqual(before)
    const card = itemFor('Full')
    expect(card.getByText('High')).toBeInTheDocument()
    expect(card.getByText('#x')).toBeInTheDocument()
  })

  test('a todo saved with Completed: true shows a ticked checkbox after loading', () => {
    seed([{ id: 1, todo: 'Finished', Completed: true }])
    render(<App />)

    expect(itemFor('Finished').getByRole('checkbox', { name: COMPLETE })).toBeChecked()
  })

  test('with no todos, shows "No todos yet" and no counter', () => {
    render(<App />)
    expect(screen.getByText('No todos yet')).toBeInTheDocument()
    expect(screen.queryByText(/left$/)).not.toBeInTheDocument()
  })
})

describe('Tasks left counter', () => {
  test('counts only open tasks', () => {
    seed([
      { id: 1, todo: 'A', Completed: false },
      { id: 2, todo: 'B', Completed: true },
      { id: 3, todo: 'C', Completed: false },
    ])
    render(<App />)
    const counter = screen.getByText('2 left')
    expect(counter).toHaveAttribute('aria-live', 'polite')
  })

  test('shows "1 left" for one open task', () => {
    seed([{ id: 1, todo: 'A', Completed: false }])
    render(<App />)
    expect(screen.getByText('1 left')).toBeInTheDocument()
  })

  test('shows "0 left" when every task is done', () => {
    seed([{ id: 1, todo: 'A', Completed: true }])
    render(<App />)
    expect(screen.getByText('0 left')).toBeInTheDocument()
  })

  test('is hidden after the last task is deleted', async () => {
    seed([{ id: 1, todo: 'A', Completed: false }])
    const user = userEvent.setup()
    render(<App />)

    await user.click(itemFor('A').getByRole('button', { name: DELETE }))
    expect(screen.queryByText(/left$/)).not.toBeInTheDocument()
    expect(screen.getByText('No todos yet')).toBeInTheDocument()
  })

  test('sits above the task list and goes up when a task is added', async () => {
    seed([{ id: 1, todo: 'A', Completed: false }])
    const user = userEvent.setup()
    render(<App />)

    const counter = screen.getByText('1 left')
    const firstCard = screen.getAllByRole('article')[0]
    expect(counter.compareDocumentPosition(firstCard) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()

    await user.type(addInput(), 'B{Enter}')
    expect(screen.getByText('2 left')).toBeInTheDocument()
  })
})

describe('Old and malformed saved data', () => {
  test('old tasks load with medium priority and no due date, and are saved back with defaults', () => {
    seed([
      { id: 1, todo: 'Old one', Completed: false },
      { id: 2, todo: 'Old two', completed: true },
    ])
    render(<App />)

    expect(saved()).toEqual([
      { id: 1, todo: 'Old one', ...DEFAULTS, Completed: false },
      { id: 2, todo: 'Old two', ...DEFAULTS, Completed: true },
    ])
    expect(itemFor('Old one').getByText('Medium')).toBeInTheDocument()
    expect(itemFor('Old one').queryByText(/^Due /)).not.toBeInTheDocument()
    expect(itemFor('Old two').getByRole('checkbox', { name: COMPLETE })).toBeChecked()
  })

  test('old tasks can be edited, completed and deleted', async () => {
    seed([
      { id: 1, todo: 'Old one', Completed: false },
      { id: 2, todo: 'Old two', completed: false },
    ])
    const user = userEvent.setup()
    render(<App />)

    const one = itemFor('Old one')
    await user.click(one.getByRole('button', { name: EDIT }))
    await user.selectOptions(one.getByLabelText('Priority'), 'high')
    await user.click(one.getByRole('button', { name: 'Save' }))
    expect(saved()[0]).toEqual({ id: 1, todo: 'Old one', ...DEFAULTS, priority: 'high', Completed: false })

    await user.click(itemFor('Old two').getByRole('checkbox', { name: COMPLETE }))
    expect(saved()[1]).toEqual({ id: 2, todo: 'Old two', ...DEFAULTS, Completed: true, completedAt: expect.any(Number) })

    await user.click(itemFor('Old two').getByRole('button', { name: DELETE }))
    expect(saved().map((t) => t.id)).toEqual([1])
  })

  test.each([
    ['malformed JSON', '{not json'],
    ['a non-array value', JSON.stringify({ a: 1 })],
    ['null', 'null'],
  ])('%s in todos loads an empty list without crashing', (_label, raw) => {
    localStorage.setItem('todos', raw)
    render(<App />)

    expect(screen.getByText('No todos yet')).toBeInTheDocument()
    expect(saved()).toEqual([])
  })

  test('non-object items in todos are dropped', () => {
    localStorage.setItem('todos', JSON.stringify([null, 3, [1], { id: 1, todo: 'Kept' }]))
    render(<App />)

    expect(screen.getAllByRole('article')).toHaveLength(1)
    expect(saved()).toEqual([{ id: 1, todo: 'Kept', ...DEFAULTS, Completed: false }])
  })
})

describe('Undo delete', () => {
  let user

  beforeEach(() => {
    jest.useFakeTimers()
    user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime })
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  const seedThree = () =>
    seed([
      { id: 1, todo: 'Alpha', Completed: false },
      { id: 2, todo: 'Beta', Completed: false },
      { id: 3, todo: 'Gamma', Completed: false },
    ])

  test('Undo puts the task back at the same position and removes the Deleted history entry', async () => {
    seedThree()
    render(<App />)

    await user.click(itemFor('Beta').getByRole('button', { name: DELETE }))
    expect(cardTitles()).toEqual(['Alpha', 'Gamma'])
    const toast = screen.getByRole('status')
    expect(toast).toHaveTextContent('Deleted "Beta"')
    expect(toast).toHaveClass('animate-toast-in')
    expect(JSON.parse(localStorage.getItem('todoHistory'))).toHaveLength(1)

    await user.click(within(toast).getByRole('button', { name: 'Undo' }))

    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(cardTitles()).toEqual(['Alpha', 'Beta', 'Gamma'])
    expect(saved().map((t) => t.id)).toEqual([1, 2, 3])
    expect(saved()[1]).toEqual({ id: 2, todo: 'Beta', ...DEFAULTS, Completed: false })
    expect(JSON.parse(localStorage.getItem('todoHistory'))).toEqual([])

    await user.click(screen.getByRole('link', { name: 'History' }))
    expect(screen.getByText('No history yet')).toBeInTheDocument()
  })

  test('the toast also shows on the History tab', async () => {
    seedThree()
    render(<App />)

    await user.click(itemFor('Alpha').getByRole('button', { name: DELETE }))
    await user.click(screen.getByRole('link', { name: 'History' }))
    expect(screen.getByRole('status')).toHaveTextContent('Deleted "Alpha"')

    await user.click(screen.getByRole('button', { name: 'Undo' }))
    await user.click(screen.getByRole('link', { name: 'Tasks' }))
    expect(cardTitles()).toEqual(['Alpha', 'Beta', 'Gamma'])
  })

  test('after 5 seconds the toast disappears and the task stays deleted', async () => {
    seedThree()
    const { unmount } = render(<App />)

    await user.click(itemFor('Beta').getByRole('button', { name: DELETE }))
    act(() => jest.advanceTimersByTime(4999))
    expect(screen.getByRole('status')).toBeInTheDocument()

    act(() => jest.advanceTimersByTime(1))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(cardTitles()).toEqual(['Alpha', 'Gamma'])
    expect(saved().map((t) => t.id)).toEqual([1, 3])

    unmount()
    render(<App />)
    expect(screen.queryByDisplayValue('Beta')).not.toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: 'History' }))
    expect(screen.getByText('Deleted')).toBeInTheDocument()
  })

  test('deleting a second task within 5 seconds makes the first delete final', async () => {
    seedThree()
    render(<App />)

    await user.click(itemFor('Alpha').getByRole('button', { name: DELETE }))
    act(() => jest.advanceTimersByTime(3000))
    await user.click(itemFor('Gamma').getByRole('button', { name: DELETE }))

    const toasts = screen.getAllByRole('status')
    expect(toasts).toHaveLength(1)
    expect(toasts[0]).toHaveTextContent('Deleted "Gamma"')

    // The first timer must not hide the second toast early.
    act(() => jest.advanceTimersByTime(3000))
    expect(screen.getByRole('status')).toHaveTextContent('Deleted "Gamma"')

    await user.click(screen.getByRole('button', { name: 'Undo' }))
    expect(cardTitles()).toEqual(['Beta', 'Gamma'])
    expect(saved().map((t) => t.id)).toEqual([2, 3])
    const history = JSON.parse(localStorage.getItem('todoHistory'))
    expect(history).toHaveLength(1)
    expect(history[0]).toMatchObject({ action: 'deleted', text: 'Alpha' })
  })
})

const savedHistory = () => JSON.parse(localStorage.getItem('todoHistory'))
const tab = (name) => screen.getByRole('link', { name })
const historyBoxes = () => screen.queryAllByRole('listitem')

describe('History', () => {
  test('Tasks page is current and History starts empty', async () => {
    const user = userEvent.setup()
    render(<App />)

    expect(tab('Tasks')).toHaveAttribute('aria-current', 'page')
    expect(tab('History')).not.toHaveAttribute('aria-current')

    await user.click(tab('History'))
    expect(tab('History')).toHaveAttribute('aria-current', 'page')
    expect(screen.getByText('No history yet')).toBeInTheDocument()
    expect(screen.queryByPlaceholderText('Write Todo...')).not.toBeInTheDocument()
  })

  test('adding and editing a todo logs nothing', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.type(screen.getByPlaceholderText('Write Todo...'), 'Alpha{Enter}')
    const item = itemFor('Alpha')
    await user.click(item.getByRole('button', { name: EDIT }))
    await user.type(item.getByLabelText('Title'), ' edited')
    await user.click(item.getByRole('button', { name: 'Save' }))
    expect(screen.getByDisplayValue('Alpha edited')).toBeInTheDocument()

    await user.click(tab('History'))
    expect(screen.getByText('No history yet')).toBeInTheDocument()
    expect(savedHistory()).toEqual([])
  })

  test('ticking logs one Completed entry; unticking logs nothing', async () => {
    seed([{ id: 1, todo: 'Alpha', Completed: false }])
    const user = userEvent.setup()
    render(<App />)

    const checkbox = itemFor('Alpha').getByRole('checkbox', { name: COMPLETE })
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

    await user.click(itemFor('Old').getByRole('checkbox', { name: COMPLETE }))
    expect(saved()).toEqual([{ id: 1, todo: 'Old', ...DEFAULTS, Completed: true, completedAt: expect.any(Number) }])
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

    await user.click(itemFor('Alpha').getByRole('checkbox', { name: COMPLETE }))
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

    await user.click(itemFor('Alpha').getByRole('checkbox', { name: COMPLETE }))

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

    await user.click(itemFor('Alpha').getByRole('checkbox', { name: COMPLETE }))
    await user.click(tab('History'))
    expect(historyBoxes()).toHaveLength(1)

    await user.click(screen.getByRole('button', { name: 'Clear history' }))
    expect(screen.getByText('No history yet')).toBeInTheDocument()
    expect(savedHistory()).toEqual([])
  })
})

const searchBox = () => screen.getByLabelText('Search')
const statusSelect = () => screen.getByLabelText('Status')
const prioritySelect = () => screen.getByLabelText('Priority filter')
const tagSelect = () => screen.getByLabelText('Tag')
const sortSelect = () => screen.getByLabelText('Sort by')
const clearButton = () => screen.getByRole('button', { name: 'Clear filters' })
const savedView = () => JSON.parse(localStorage.getItem('todoView'))
const NO_MATCH = 'No tasks match your search or filters.'

const seedMixed = () =>
  seed([
    { id: 1, todo: 'Alpha', priority: 'high', tags: ['work'], Completed: false },
    { id: 2, todo: 'Beta', priority: 'high', tags: ['work'], Completed: true },
    { id: 3, todo: 'Gamma', priority: 'low', tags: ['work'], Completed: false },
    { id: 4, todo: 'Delta', priority: 'high', tags: ['home'], Completed: false },
    { id: 5, todo: 'Epsilon', priority: 'high', tags: ['work', 'home'], notes: 'Call Bob', Completed: false },
  ])

describe('Search and filters', () => {
  test('status Active, priority High and tag work together show only tasks matching all three', async () => {
    seedMixed()
    const user = userEvent.setup()
    render(<App />)

    await user.selectOptions(statusSelect(), 'active')
    expect(cardTitles()).toEqual(['Alpha', 'Gamma', 'Delta', 'Epsilon'])
    await user.selectOptions(prioritySelect(), 'high')
    expect(cardTitles()).toEqual(['Alpha', 'Delta', 'Epsilon'])
    await user.selectOptions(tagSelect(), 'work')
    expect(cardTitles()).toEqual(['Alpha', 'Epsilon'])
    // The counter still counts every open task.
    expect(screen.getByText('4 left')).toBeInTheDocument()
  })

  test('the tag list shows every tag A to Z', () => {
    seedMixed()
    render(<App />)
    const options = within(tagSelect()).getAllByRole('option').map((o) => o.textContent)
    expect(options).toEqual(['All', 'home', 'work'])
  })

  test('search matches title, notes and tags, ignores case, accepts # and updates while typing', async () => {
    seedMixed()
    const user = userEvent.setup()
    render(<App />)

    await user.type(searchBox(), 'A')
    expect(cardTitles()).toEqual(['Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon'])
    await user.type(searchBox(), 'L')
    expect(cardTitles()).toEqual(['Alpha', 'Epsilon'])

    await user.clear(searchBox())
    await user.type(searchBox(), 'bob')
    expect(cardTitles()).toEqual(['Epsilon'])

    await user.clear(searchBox())
    await user.type(searchBox(), '#HOME')
    expect(cardTitles()).toEqual(['Delta', 'Epsilon'])
  })

  test('an empty or spaces-only search shows everything', async () => {
    seedMixed()
    const user = userEvent.setup()
    render(<App />)

    await user.type(searchBox(), '   ')
    expect(cardTitles()).toHaveLength(5)
    expect(clearButton()).toBeDisabled()
  })

  test('Overdue shows only open tasks due before today', async () => {
    seed([
      { id: 1, todo: 'Late', dueDate: '2000-01-01', Completed: false },
      { id: 2, todo: 'Late but done', dueDate: '2000-01-01', Completed: true },
      { id: 3, todo: 'Due today', dueDate: todayString(), Completed: false },
      { id: 4, todo: 'No date', Completed: false },
      { id: 5, todo: 'Future', dueDate: '2999-01-01', Completed: false },
    ])
    const user = userEvent.setup()
    render(<App />)

    await user.selectOptions(statusSelect(), 'overdue')
    expect(cardTitles()).toEqual(['Late'])

    await user.selectOptions(statusSelect(), 'completed')
    expect(cardTitles()).toEqual(['Late but done'])
  })

  test('Clear filters resets search, status, priority and tag but keeps the sort', async () => {
    seedMixed()
    const user = userEvent.setup()
    render(<App />)

    expect(clearButton()).toBeDisabled()
    await user.selectOptions(sortSelect(), 'title')
    expect(clearButton()).toBeDisabled()

    await user.type(searchBox(), 'a')
    await user.selectOptions(statusSelect(), 'active')
    await user.selectOptions(prioritySelect(), 'high')
    await user.selectOptions(tagSelect(), 'work')
    expect(clearButton()).toBeEnabled()
    expect(cardTitles()).toEqual(['Alpha', 'Epsilon'])

    await user.click(clearButton())

    expect(searchBox()).toHaveValue('')
    expect(statusSelect()).toHaveValue('all')
    expect(prioritySelect()).toHaveValue('all')
    expect(tagSelect()).toHaveValue('all')
    expect(sortSelect()).toHaveValue('title')
    expect(cardTitles()).toEqual(['Alpha', 'Beta', 'Delta', 'Epsilon', 'Gamma'])
    expect(clearButton()).toBeDisabled()
  })
})

describe('Sorting', () => {
  test('due date puts the earliest first and tasks without a date last in saved order', async () => {
    seed([
      { id: 1, todo: 'No date 1' },
      { id: 2, todo: 'March', dueDate: '2030-03-01' },
      { id: 3, todo: 'No date 2' },
      { id: 4, todo: 'January', dueDate: '2030-01-01' },
      { id: 5, todo: 'No date 3' },
    ])
    const user = userEvent.setup()
    render(<App />)

    await user.selectOptions(sortSelect(), 'dueDate')
    expect(cardTitles()).toEqual(['January', 'March', 'No date 1', 'No date 2', 'No date 3'])
    // The saved list order is not changed by sorting.
    expect(saved().map((t) => t.id)).toEqual([1, 2, 3, 4, 5])
  })

  test('priority orders high, medium, low; title ignores case; newest keeps the saved order', async () => {
    seed([
      { id: 1, todo: 'banana', priority: 'low' },
      { id: 2, todo: 'Cherry', priority: 'high' },
      { id: 3, todo: 'apple', priority: 'medium' },
      { id: 4, todo: 'Date', priority: 'high' },
    ])
    const user = userEvent.setup()
    render(<App />)

    expect(sortSelect()).toHaveValue('newest')
    expect(cardTitles()).toEqual(['banana', 'Cherry', 'apple', 'Date'])

    await user.selectOptions(sortSelect(), 'priority')
    expect(cardTitles()).toEqual(['Cherry', 'Date', 'apple', 'banana'])

    await user.selectOptions(sortSelect(), 'title')
    expect(cardTitles()).toEqual(['apple', 'banana', 'Cherry', 'Date'])

    await user.selectOptions(sortSelect(), 'newest')
    expect(cardTitles()).toEqual(['banana', 'Cherry', 'apple', 'Date'])
  })
})

describe('Saved view', () => {
  test('filters and sort survive unmounting and rendering again; search text does not', async () => {
    seedMixed()
    const user = userEvent.setup()
    const { unmount } = render(<App />)

    await user.selectOptions(statusSelect(), 'active')
    await user.selectOptions(prioritySelect(), 'high')
    await user.selectOptions(tagSelect(), 'work')
    await user.selectOptions(sortSelect(), 'title')
    await user.type(searchBox(), 'alpha')
    expect(cardTitles()).toEqual(['Alpha'])
    expect(savedView()).toEqual({ status: 'active', priority: 'high', tag: 'work', sort: 'title' })

    unmount()
    render(<App />)

    expect(searchBox()).toHaveValue('')
    expect(statusSelect()).toHaveValue('active')
    expect(prioritySelect()).toHaveValue('high')
    expect(tagSelect()).toHaveValue('work')
    expect(sortSelect()).toHaveValue('title')
    expect(cardTitles()).toEqual(['Alpha', 'Epsilon'])
  })

  test.each([
    ['malformed JSON', '{not json'],
    ['unknown values', JSON.stringify({ status: 'weird', priority: 'urgent', tag: '', sort: 'random' })],
    ['an array', '[1]'],
  ])('%s falls back to the defaults without crashing', (_label, raw) => {
    seedMixed()
    localStorage.setItem('todoView', raw)
    render(<App />)

    expect(statusSelect()).toHaveValue('all')
    expect(prioritySelect()).toHaveValue('all')
    expect(tagSelect()).toHaveValue('all')
    expect(sortSelect()).toHaveValue('newest')
    expect(cardTitles()).toHaveLength(5)
    expect(savedView()).toEqual({ status: 'all', priority: 'all', tag: 'all', sort: 'newest' })
  })

  test('a saved tag that no longer exists stays selectable and can be cleared', async () => {
    seedMixed()
    localStorage.setItem(
      'todoView',
      JSON.stringify({ status: 'all', priority: 'all', tag: 'gone', sort: 'newest' })
    )
    const user = userEvent.setup()
    render(<App />)

    expect(tagSelect()).toHaveValue('gone')
    expect(within(tagSelect()).getByRole('option', { name: 'gone' })).toBeInTheDocument()
    expect(screen.getByText(NO_MATCH)).toBeInTheDocument()

    await user.click(clearButton())
    expect(tagSelect()).toHaveValue('all')
    expect(cardTitles()).toHaveLength(5)
    expect(within(tagSelect()).queryByRole('option', { name: 'gone' })).not.toBeInTheDocument()
  })
})

const selectBox = (title) => screen.getByRole('checkbox', { name: `Select "${title}"` })
const selectAll = () => screen.getByRole('checkbox', { name: 'Select all shown' })

describe('Bulk actions', () => {
  const seedFour = () =>
    seed([
      { id: 1, todo: 'Alpha', priority: 'high', Completed: false },
      { id: 2, todo: 'Beta', priority: 'low', Completed: true },
      { id: 3, todo: 'Gamma', priority: 'high', Completed: false },
      { id: 4, todo: 'Delta', priority: 'high', Completed: false },
    ])

  test('the buttons are disabled until something is selected and the count updates', async () => {
    seedFour()
    const user = userEvent.setup()
    render(<App />)

    expect(screen.getByText('0 selected')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Complete selected' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Delete selected' })).toBeDisabled()

    await user.click(selectBox('Alpha'))
    expect(screen.getByText('1 selected')).toBeInTheDocument()
    expect(selectAll()).not.toBeChecked()
    expect(selectAll().indeterminate).toBe(true)
    expect(screen.getByRole('button', { name: 'Complete selected' })).toBeEnabled()

    await user.click(selectBox('Alpha'))
    expect(screen.getByText('0 selected')).toBeInTheDocument()
    expect(selectAll().indeterminate).toBe(false)
  })

  test('Complete selected marks only selected tasks, logs one entry per open task and clears the selection', async () => {
    seedFour()
    const user = userEvent.setup()
    render(<App />)

    await user.click(selectBox('Alpha'))
    await user.click(selectBox('Beta'))
    await user.click(selectBox('Gamma'))
    await user.click(screen.getByRole('button', { name: 'Complete selected' }))

    expect(saved().map((t) => [t.id, t.Completed])).toEqual([
      [1, true],
      [2, true],
      [3, true],
      [4, false],
    ])
    const history = savedHistory()
    expect(history).toHaveLength(2)
    expect(history.every((e) => e.action === 'completed')).toBe(true)
    expect(history.map((e) => e.text).sort()).toEqual(['Alpha', 'Gamma'])
    expect(screen.getByText('0 selected')).toBeInTheDocument()
    expect(selectBox('Alpha')).not.toBeChecked()
  })

  test('Complete selected moves lowercase completed to Completed', async () => {
    seed([{ id: 1, todo: 'Old', completed: false }])
    const user = userEvent.setup()
    render(<App />)

    await user.click(selectBox('Old'))
    await user.click(screen.getByRole('button', { name: 'Complete selected' }))
    expect(saved()).toEqual([{ id: 1, todo: 'Old', ...DEFAULTS, Completed: true, completedAt: expect.any(Number) }])
  })

  test('deleting 3 asks first; Cancel changes nothing, OK removes all three with no Undo', async () => {
    seedFour()
    const confirm = jest.spyOn(window, 'confirm').mockReturnValue(false)
    const user = userEvent.setup()
    render(<App />)

    await user.click(selectBox('Alpha'))
    await user.click(selectBox('Beta'))
    await user.click(selectBox('Delta'))
    await user.click(screen.getByRole('button', { name: 'Delete selected' }))

    expect(confirm).toHaveBeenCalledWith('Delete 3 tasks? This cannot be undone.')
    expect(cardTitles()).toEqual(['Alpha', 'Beta', 'Gamma', 'Delta'])
    expect(saved()).toHaveLength(4)
    expect(savedHistory()).toEqual([])
    expect(screen.getByText('3 selected')).toBeInTheDocument()

    confirm.mockReturnValue(true)
    await user.click(screen.getByRole('button', { name: 'Delete selected' }))

    expect(cardTitles()).toEqual(['Gamma'])
    expect(saved().map((t) => t.id)).toEqual([3])
    const history = savedHistory()
    expect(history).toHaveLength(3)
    expect(history.every((e) => e.action === 'deleted')).toBe(true)
    expect(history.map((e) => e.text).sort()).toEqual(['Alpha', 'Beta', 'Delta'])
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.getByText('0 selected')).toBeInTheDocument()
  })

  test('deleting one selected task skips the confirmation and shows the Undo toast', async () => {
    seedFour()
    const confirm = jest.spyOn(window, 'confirm')
    const user = userEvent.setup()
    render(<App />)

    await user.click(selectBox('Gamma'))
    await user.click(screen.getByRole('button', { name: 'Delete selected' }))

    expect(confirm).not.toHaveBeenCalled()
    expect(cardTitles()).toEqual(['Alpha', 'Beta', 'Delta'])
    expect(screen.getByRole('status')).toHaveTextContent('Deleted "Gamma"')

    await user.click(screen.getByRole('button', { name: 'Undo' }))
    expect(cardTitles()).toEqual(['Alpha', 'Beta', 'Gamma', 'Delta'])
  })

  test('bulk actions skip selected tasks hidden by a filter', async () => {
    seedFour()
    jest.spyOn(window, 'confirm').mockReturnValue(true)
    const user = userEvent.setup()
    render(<App />)

    await user.click(selectBox('Alpha'))
    await user.click(selectBox('Beta'))
    await user.click(selectBox('Gamma'))
    await user.selectOptions(prioritySelect(), 'high')
    expect(cardTitles()).toEqual(['Alpha', 'Gamma', 'Delta'])
    expect(screen.getByText('2 selected')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Delete selected' }))
    expect(window.confirm).toHaveBeenCalledWith('Delete 2 tasks? This cannot be undone.')
    expect(saved().map((t) => t.id)).toEqual([2, 4])
    expect(savedHistory().map((e) => e.text).sort()).toEqual(['Alpha', 'Gamma'])
  })

  test('Select all shown selects only shown tasks, and again clears the selection', async () => {
    seedFour()
    const user = userEvent.setup()
    render(<App />)

    await user.selectOptions(statusSelect(), 'active')
    await user.click(selectAll())
    expect(selectAll()).toBeChecked()
    expect(screen.getByText('3 selected')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Complete selected' }))
    expect(saved().every((t) => t.Completed)).toBe(true)
    expect(savedHistory()).toHaveLength(3)
    expect(screen.getByText(NO_MATCH)).toBeInTheDocument()

    await user.selectOptions(statusSelect(), 'all')
    await user.click(selectAll())
    expect(screen.getByText('4 selected')).toBeInTheDocument()
    await user.click(selectAll())
    expect(screen.getByText('0 selected')).toBeInTheDocument()
    expect(selectAll()).not.toBeChecked()
  })

  test('a bulk delete while an Undo toast is open makes the earlier delete final', async () => {
    jest.useFakeTimers()
    try {
      seedFour()
      jest.spyOn(window, 'confirm').mockReturnValue(true)
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime })
      render(<App />)

      await user.click(itemFor('Alpha').getByRole('button', { name: DELETE }))
      expect(screen.getByRole('status')).toHaveTextContent('Deleted "Alpha"')

      await user.click(selectBox('Beta'))
      await user.click(selectBox('Gamma'))
      await user.click(screen.getByRole('button', { name: 'Delete selected' }))

      expect(screen.queryByRole('status')).not.toBeInTheDocument()
      act(() => jest.advanceTimersByTime(6000))
      expect(cardTitles()).toEqual(['Delta'])
      expect(saved().map((t) => t.id)).toEqual([4])
      expect(savedHistory()).toHaveLength(3)
    } finally {
      jest.useRealTimers()
    }
  })
})

describe('Empty states', () => {
  test('with no todos, shows the empty message and no filter or bulk bars', () => {
    render(<App />)

    expect(screen.getByText('No todos yet')).toBeInTheDocument()
    expect(screen.getByText('Add your first task above.')).toBeInTheDocument()
    expect(screen.queryByLabelText('Search')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Delete selected' })).not.toBeInTheDocument()
  })

  test('with todos but no matches, shows the message, hides the bulk bar, and its button clears filters', async () => {
    seedMixed()
    const user = userEvent.setup()
    render(<App />)

    await user.type(searchBox(), 'nothing like this')
    expect(screen.getByText(NO_MATCH)).toBeInTheDocument()
    expect(screen.queryAllByRole('article')).toHaveLength(0)
    expect(screen.queryByRole('button', { name: 'Delete selected' })).not.toBeInTheDocument()
    expect(screen.queryByText('No todos yet')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Clear all filters' }))
    expect(screen.queryByText(NO_MATCH)).not.toBeInTheDocument()
    expect(cardTitles()).toHaveLength(5)
    expect(searchBox()).toHaveValue('')
  })
})
