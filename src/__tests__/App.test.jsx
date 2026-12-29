import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../App'

// Button labels copied exactly from TodoItem.jsx.
const EDIT = '\u270F\uFE0F' // ✏️
const DELETE = '\u274C' // ❌

// Fields every saved task has after this change, for old or title-only tasks.
const DEFAULTS = { notes: '', dueDate: null, priority: 'medium', tags: [] }

const seed = (todos) => localStorage.setItem('todos', JSON.stringify(todos))
const saved = () => JSON.parse(localStorage.getItem('todos'))
const itemFor = (text) => within(screen.getByDisplayValue(text).closest('article'))
const cardTitles = () =>
  screen.getAllByRole('article').map((a) => within(a).getByRole('textbox').value)
const addInput = () => screen.getAllByPlaceholderText('Write Todo...')[0]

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

    const checkbox = itemFor('Alpha').getByRole('checkbox')
    expect(screen.getByText('2 tasks left')).toBeInTheDocument()

    await user.click(checkbox)
    expect(saved()).toEqual([
      { id: 1, todo: 'Alpha', ...DEFAULTS, Completed: true },
      { id: 2, todo: 'Beta', ...DEFAULTS, Completed: false },
    ])
    expect(screen.getByText('1 task left')).toBeInTheDocument()

    await user.click(checkbox)
    expect(saved()).toEqual([
      { id: 1, todo: 'Alpha', ...DEFAULTS, Completed: false },
      { id: 2, todo: 'Beta', ...DEFAULTS, Completed: false },
    ])
    expect(screen.getByText('2 tasks left')).toBeInTheDocument()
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

    expect(itemFor('Finished').getByRole('checkbox')).toBeChecked()
  })

  test('with no todos, shows "No todos yet" and no counter', () => {
    render(<App />)
    expect(screen.getByText('No todos yet')).toBeInTheDocument()
    expect(screen.queryByText(/left$/)).not.toBeInTheDocument()
  })
})

describe('Tasks left counter', () => {
  test('counts only open tasks and uses the singular for one', () => {
    seed([
      { id: 1, todo: 'A', Completed: false },
      { id: 2, todo: 'B', Completed: true },
      { id: 3, todo: 'C', Completed: false },
    ])
    render(<App />)
    const counter = screen.getByText('2 tasks left')
    expect(counter).toHaveAttribute('aria-live', 'polite')
  })

  test('shows "1 task left"', () => {
    seed([{ id: 1, todo: 'A', Completed: false }])
    render(<App />)
    expect(screen.getByText('1 task left')).toBeInTheDocument()
  })

  test('shows "0 tasks left" when every task is done', () => {
    seed([{ id: 1, todo: 'A', Completed: true }])
    render(<App />)
    expect(screen.getByText('0 tasks left')).toBeInTheDocument()
  })

  test('is hidden after the last task is deleted', async () => {
    seed([{ id: 1, todo: 'A', Completed: false }])
    const user = userEvent.setup()
    render(<App />)

    await user.click(itemFor('A').getByRole('button', { name: DELETE }))
    expect(screen.queryByText(/left$/)).not.toBeInTheDocument()
    expect(screen.getByText('No todos yet')).toBeInTheDocument()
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
    expect(itemFor('Old two').getByRole('checkbox')).toBeChecked()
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

    await user.click(itemFor('Old two').getByRole('checkbox'))
    expect(saved()[1]).toEqual({ id: 2, todo: 'Old two', ...DEFAULTS, Completed: true })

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
    expect(JSON.parse(localStorage.getItem('todoHistory'))).toHaveLength(1)

    await user.click(within(toast).getByRole('button', { name: 'Undo' }))

    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(cardTitles()).toEqual(['Alpha', 'Beta', 'Gamma'])
    expect(saved().map((t) => t.id)).toEqual([1, 2, 3])
    expect(saved()[1]).toEqual({ id: 2, todo: 'Beta', ...DEFAULTS, Completed: false })
    expect(JSON.parse(localStorage.getItem('todoHistory'))).toEqual([])

    await user.click(screen.getByRole('button', { name: 'History' }))
    expect(screen.getByText('No history yet')).toBeInTheDocument()
  })

  test('the toast also shows on the History tab', async () => {
    seedThree()
    render(<App />)

    await user.click(itemFor('Alpha').getByRole('button', { name: DELETE }))
    await user.click(screen.getByRole('button', { name: 'History' }))
    expect(screen.getByRole('status')).toHaveTextContent('Deleted "Alpha"')

    await user.click(screen.getByRole('button', { name: 'Undo' }))
    await user.click(screen.getByRole('button', { name: 'Todos' }))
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
    await user.click(screen.getByRole('button', { name: 'History' }))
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
    expect(saved()).toEqual([{ id: 1, todo: 'Old', ...DEFAULTS, Completed: true }])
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
