import { useState } from 'react'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TodoProvider } from '../context'
import TodoItem from '../components/TodoItem'
import { todayString } from '../utils/task'

// Button labels from TodoItem.jsx: `Edit "X"`, `Delete "X"` and `Mark "X" complete`.
// Each test renders one task, so any title matches.
const EDIT = /^Edit ".*"$/
const DELETE = /^Delete ".*"$/
const COMPLETE = /^Mark ".*" complete$/

function renderItem(todo) {
  const actions = {
    updateTodo: jest.fn(),
    deleteTodo: jest.fn(),
    toggleComplete: jest.fn(),
  }
  render(
    <TodoProvider value={{ todos: [todo], ...actions }}>
      <TodoItem todo={todo} />
    </TodoProvider>
  )
  return actions
}

describe('TodoItem', () => {
  const baseTodo = {
    id: 1,
    todo: 'Buy milk',
    notes: '',
    dueDate: null,
    priority: 'medium',
    tags: [],
    Completed: false,
  }

  test('shows the todo text, read-only at first, inside an article', () => {
    renderItem(baseTodo)

    const text = screen.getByDisplayValue('Buy milk')
    expect(text).toHaveAttribute('readonly')
    expect(text.closest('article')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Edit "Buy milk"' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Delete "Buy milk"' })).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Mark "Buy milk" complete' })).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: COMPLETE })).toBeInTheDocument()
  })

  test('the card has the slide-in animation', () => {
    renderItem(baseTodo)
    expect(screen.getByRole('article')).toHaveClass('animate-slide-up')
  })

  test('clicking edit shows the edit form with Save and Cancel instead of the display', async () => {
    const user = userEvent.setup()
    renderItem(baseTodo)

    await user.click(screen.getByRole('button', { name: EDIT }))

    expect(screen.getByLabelText('Title')).toHaveValue('Buy milk')
    expect(screen.getByLabelText('Title')).not.toHaveAttribute('readonly')
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: EDIT })).not.toBeInTheDocument()
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
  })

  test('changing the text and saving calls updateTodo with the id and full item, then returns to read-only', async () => {
    const user = userEvent.setup()
    const { updateTodo } = renderItem(baseTodo)

    await user.click(screen.getByRole('button', { name: EDIT }))
    const text = screen.getByLabelText('Title')
    await user.clear(text)
    await user.type(text, 'Buy bread')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(updateTodo).toHaveBeenCalledTimes(1)
    expect(updateTodo).toHaveBeenCalledWith(1, { ...baseTodo, todo: 'Buy bread' })
    // The prop has not changed (updateTodo is a mock), so the original text shows read-only.
    expect(screen.getByDisplayValue('Buy milk')).toHaveAttribute('readonly')
    expect(screen.getByRole('button', { name: EDIT })).toBeInTheDocument()
  })

  test('editing every field and saving calls updateTodo with the full task and keeps the id', async () => {
    const user = userEvent.setup()
    const { updateTodo } = renderItem({ ...baseTodo, extra: 'kept' })

    await user.click(screen.getByRole('button', { name: EDIT }))
    await user.clear(screen.getByLabelText('Title'))
    await user.type(screen.getByLabelText('Title'), ' New title ')
    await user.type(screen.getByLabelText('Notes'), 'Line one')
    await user.type(screen.getByLabelText('Due date'), '2031-02-03')
    await user.selectOptions(screen.getByLabelText('Priority'), 'low')
    await user.type(screen.getByLabelText('Tags'), 'x, y')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(updateTodo).toHaveBeenCalledWith(1, {
      id: 1,
      extra: 'kept',
      todo: 'New title',
      notes: 'Line one',
      dueDate: '2031-02-03',
      priority: 'low',
      tags: ['x', 'y'],
      Completed: false,
    })
  })

  test('saving an edit with an empty title shows the error and does not call updateTodo', async () => {
    const user = userEvent.setup()
    const { updateTodo } = renderItem(baseTodo)

    await user.click(screen.getByRole('button', { name: EDIT }))
    await user.clear(screen.getByLabelText('Title'))
    await user.type(screen.getByLabelText('Title'), '   ')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(updateTodo).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent('Title is required.')
    expect(screen.getByLabelText('Title')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument()
  })

  test('saving an edit with a wrong date shows the error, keeps the form open and does not call updateTodo', async () => {
    const user = userEvent.setup()
    const { updateTodo } = renderItem(baseTodo)

    await user.click(screen.getByRole('button', { name: EDIT }))
    // jsdom never reports a half-typed date, so the browser state is simulated.
    const due = screen.getByLabelText('Due date')
    Object.defineProperty(due, 'validity', { configurable: true, value: { badInput: true } })
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(updateTodo).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a real due date with a 4-digit year.')
    expect(due).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument()
  })

  test('Cancel leaves the task unchanged and returns to the display', async () => {
    const user = userEvent.setup()
    const { updateTodo } = renderItem(baseTodo)

    await user.click(screen.getByRole('button', { name: EDIT }))
    await user.type(screen.getByLabelText('Title'), ' changed')
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(updateTodo).not.toHaveBeenCalled()
    expect(screen.getByDisplayValue('Buy milk')).toHaveAttribute('readonly')
  })

  test('clicking the checkbox calls toggleComplete with the id', async () => {
    const user = userEvent.setup()
    const { toggleComplete } = renderItem(baseTodo)

    await user.click(screen.getByRole('checkbox'))

    expect(toggleComplete).toHaveBeenCalledTimes(1)
    expect(toggleComplete).toHaveBeenCalledWith(1)
  })

  test('clicking delete calls deleteTodo with the id', async () => {
    const user = userEvent.setup()
    const { deleteTodo } = renderItem(baseTodo)

    await user.click(screen.getByRole('button', { name: DELETE }))

    expect(deleteTodo).toHaveBeenCalledTimes(1)
    expect(deleteTodo).toHaveBeenCalledWith(1)
  })

  test.each([
    ['Completed: true', { id: 2, todo: 'Done task', Completed: true }],
    ['older completed: true', { id: 2, todo: 'Done task', completed: true }],
  ])('with %s, the checkbox is ticked, text is struck through and edit is disabled', (_label, todo) => {
    renderItem(todo)

    expect(screen.getByRole('checkbox')).toBeChecked()
    expect(screen.getByDisplayValue('Done task')).toHaveClass('line-through')
    expect(screen.getByRole('button', { name: EDIT })).toBeDisabled()
  })

  test('with Completed: false, the checkbox is unticked and edit is enabled', () => {
    renderItem(baseTodo)

    expect(screen.getByRole('checkbox')).not.toBeChecked()
    expect(screen.getByDisplayValue('Buy milk')).not.toHaveClass('line-through')
    expect(screen.getByRole('button', { name: EDIT })).toBeEnabled()
  })

  test('shows priority, local due date, tags and notes', () => {
    renderItem({
      ...baseTodo,
      priority: 'high',
      dueDate: '2999-12-31',
      tags: ['work', 'home'],
      notes: 'First line\nSecond line',
    })

    expect(screen.getByText('High')).toBeInTheDocument()
    expect(
      screen.getByText(`Due ${new Date(2999, 11, 31).toLocaleDateString()}`)
    ).toBeInTheDocument()
    expect(screen.getByText('#work')).toBeInTheDocument()
    expect(screen.getByText('#home')).toBeInTheDocument()
    const notes = screen.getByText(/First line/)
    expect(notes.tagName).toBe('P')
    expect(notes).toHaveClass('whitespace-pre-wrap')
  })

  test.each([
    ['low', 'Low'],
    ['medium', 'Medium'],
  ])('priority %s shows %s', (priority, label) => {
    renderItem({ ...baseTodo, priority })
    expect(screen.getByText(label)).toBeInTheDocument()
  })

  test('no due date, no tags and empty notes show nothing extra', () => {
    renderItem(baseTodo)
    expect(screen.queryByText(/^Due /)).not.toBeInTheDocument()
    expect(screen.queryByText(/^#/)).not.toBeInTheDocument()
    expect(screen.getByRole('article').querySelector('p')).toBeNull()
  })

  test('a task due 2000-01-01 shows Overdue and a red border', () => {
    renderItem({ ...baseTodo, dueDate: '2000-01-01' })

    // The overdue look uses the danger colour token (works in both themes).
    expect(screen.getByText('Overdue')).toHaveClass('bg-danger')
    const card = screen.getByRole('article')
    expect(card).toHaveClass('border-2', 'border-danger')
    expect(card).not.toHaveClass('border-border')
  })

  test.each([
    ['completed', { dueDate: '2000-01-01', Completed: true }],
    ['due in the future', { dueDate: '2999-12-31' }],
    ['due today', { dueDate: todayString() }],
    ['without a due date', { dueDate: null }],
  ])('a task %s is not overdue', (_label, extra) => {
    renderItem({ ...baseTodo, ...extra })

    expect(screen.queryByText('Overdue')).not.toBeInTheDocument()
    const card = screen.getByRole('article')
    expect(card).not.toHaveClass('border-danger')
    expect(card).toHaveClass('border-border')
  })
})

// Renders with real state so subtask changes show up, while still recording updateTodo calls.
function renderStateful(initial) {
  const updateTodo = jest.fn()
  function Harness() {
    const [todo, setTodo] = useState(initial)
    const update = (id, next) => {
      updateTodo(id, next)
      setTodo(next)
    }
    return (
      <TodoProvider value={{ todos: [todo], updateTodo: update, deleteTodo: jest.fn(), toggleComplete: jest.fn() }}>
        <TodoItem todo={todo} />
      </TodoProvider>
    )
  }
  render(<Harness />)
  return { updateTodo }
}

describe('Subtasks', () => {
  const base = {
    id: 1,
    todo: 'Buy milk',
    notes: '',
    dueDate: null,
    priority: 'medium',
    tags: [],
    subtasks: [],
    Completed: false,
  }

  test('adding, ticking and deleting a subtask updates progress and calls updateTodo with the full task', async () => {
    const user = userEvent.setup()
    const { updateTodo } = renderStateful(base)

    await user.type(screen.getByLabelText('New subtask'), '  Get bag  ')
    await user.click(screen.getByRole('button', { name: 'Add subtask' }))

    expect(screen.getByText('0 of 1 done')).toBeInTheDocument()
    expect(screen.getByLabelText('New subtask')).toHaveValue('')
    expect(updateTodo).toHaveBeenLastCalledWith(1, {
      ...base,
      subtasks: [{ id: expect.any(String), title: 'Get bag', done: false }],
    })
    const list = screen.getByRole('list', { name: 'Subtasks' })
    expect(within(list).getByText('Get bag')).toBeInTheDocument()

    await user.click(screen.getByRole('checkbox', { name: 'Mark subtask "Get bag" done' }))
    expect(screen.getByText('1 of 1 done')).toBeInTheDocument()
    expect(within(list).getByText('Get bag')).toHaveClass('line-through')
    expect(updateTodo).toHaveBeenLastCalledWith(1, {
      ...base,
      subtasks: [{ id: expect.any(String), title: 'Get bag', done: true }],
    })

    await user.click(screen.getByRole('button', { name: 'Delete subtask "Get bag"' }))
    expect(updateTodo).toHaveBeenLastCalledWith(1, { ...base, subtasks: [] })
    expect(screen.queryByText(/of \d+ done/)).not.toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Subtasks' })).not.toBeInTheDocument()
    expect(updateTodo).toHaveBeenCalledTimes(3)
  })

  test('Enter in the subtask input adds it', async () => {
    const user = userEvent.setup()
    renderStateful(base)
    await user.type(screen.getByLabelText('New subtask'), 'One{Enter}')
    expect(screen.getByText('0 of 1 done')).toBeInTheDocument()
  })

  test('shows progress for existing subtasks', () => {
    renderItem({
      ...base,
      subtasks: [
        { id: 'a', title: 'A', done: true },
        { id: 'b', title: 'B', done: true },
        { id: 'c', title: 'C', done: false },
        { id: 'd', title: 'D', done: false },
        { id: 'e', title: 'E', done: false },
      ],
    })
    expect(screen.getByText('2 of 5 done')).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Mark subtask "A" done' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Mark subtask "C" done' })).not.toBeChecked()
  })

  test.each([[''], ['   ']])('adding the blank title %p shows an error and saves nothing; typing clears it', async (text) => {
    const user = userEvent.setup()
    const { updateTodo } = renderItem(base)
    const input = screen.getByLabelText('New subtask')
    if (text) await user.type(input, text)
    await user.click(screen.getByRole('button', { name: 'Add subtask' }))
    expect(updateTodo).not.toHaveBeenCalled()
    expect(screen.queryByText(/of \d+ done/)).not.toBeInTheDocument()
    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('Subtask title is required.')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAttribute('aria-describedby', alert.id)

    await user.type(input, 'a')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(input).toHaveAttribute('aria-invalid', 'false')
    expect(input).not.toHaveAttribute('aria-describedby')
  })

  test('opening the edit form clears the subtask error', async () => {
    const user = userEvent.setup()
    renderItem(base)
    await user.click(screen.getByRole('button', { name: 'Add subtask' }))
    expect(screen.getByRole('alert')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: EDIT }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.getByLabelText('New subtask')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  test('a card with no subtasks (or no subtasks field) shows no progress text', () => {
    renderItem({ id: 9, todo: 'Old task', Completed: false })
    expect(screen.queryByText(/of \d+ done/)).not.toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Subtasks' })).not.toBeInTheDocument()
  })

  test('subtasks can be changed when the parent is done', async () => {
    const user = userEvent.setup()
    const { updateTodo } = renderItem({
      ...base,
      Completed: true,
      subtasks: [{ id: 'a', title: 'A', done: false }],
    })
    await user.click(screen.getByRole('checkbox', { name: 'Mark subtask "A" done' }))
    expect(updateTodo).toHaveBeenCalledWith(1, {
      ...base,
      Completed: true,
      subtasks: [{ id: 'a', title: 'A', done: true }],
    })
    expect(screen.getByRole('button', { name: EDIT })).toBeDisabled()
  })

  test('subtasks are hidden while editing', async () => {
    const user = userEvent.setup()
    renderItem({ ...base, subtasks: [{ id: 'a', title: 'A', done: false }] })
    await user.click(screen.getByRole('button', { name: EDIT }))
    expect(screen.queryByText('0 of 1 done')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('New subtask')).not.toBeInTheDocument()
  })
})

// userEvent.setup() is not used here: it replaces navigator.clipboard with its own stub.
describe('Copy as text', () => {
  const task = {
    id: 1,
    todo: 'Buy milk',
    notes: 'A note',
    dueDate: '2999-12-31',
    priority: 'medium',
    tags: ['home'],
    subtasks: [
      { id: 'a', title: 'Get bag', done: false },
      { id: 'b', title: 'Write list', done: true },
      { id: 'c', title: 'Find card', done: false },
    ],
    Completed: false,
  }
  const TEXT = `Buy milk\nDue ${new Date(2999, 11, 31).toLocaleDateString()}\nOpen subtasks:\n- Get bag\n- Find card`
  const FAILED = 'Could not copy. Please try again.'
  let savedClipboard
  let writeText

  beforeEach(() => {
    savedClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
    writeText = jest.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
  })

  afterEach(() => {
    if (savedClipboard) Object.defineProperty(navigator, 'clipboard', savedClipboard)
    else delete navigator.clipboard
    jest.useRealTimers()
  })

  const copyButton = () => screen.getByRole('button', { name: 'Copy as text: "Buy milk"' })
  const clickCopy = () =>
    act(async () => {
      fireEvent.click(copyButton())
    })
  const advance = (ms) =>
    act(async () => {
      jest.advanceTimersByTime(ms)
    })

  test('copies the exact text once, shows Copied and does not update the task', async () => {
    const { updateTodo } = renderItem(task)
    expect(copyButton()).toHaveTextContent('Copy as text')
    expect(screen.queryByText('Copied')).not.toBeInTheDocument()

    await clickCopy()

    expect(writeText).toHaveBeenCalledTimes(1)
    expect(writeText).toHaveBeenCalledWith(TEXT)
    expect(screen.getByText('Copied')).toHaveAttribute('aria-live', 'polite')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(updateTodo).not.toHaveBeenCalled()
  })

  test('Copied is visible at 1,999 ms and gone at 2,000 ms', async () => {
    jest.useFakeTimers()
    renderItem(task)
    await clickCopy()
    await advance(1999)
    expect(screen.getByText('Copied')).toBeInTheDocument()
    await advance(1)
    expect(screen.queryByText('Copied')).not.toBeInTheDocument()
  })

  test('copying again at 1,500 ms restarts the two seconds', async () => {
    jest.useFakeTimers()
    renderItem(task)
    await clickCopy()
    await advance(1500)
    await clickCopy()
    await advance(1999)
    expect(screen.getByText('Copied')).toBeInTheDocument()
    await advance(1)
    expect(screen.queryByText('Copied')).not.toBeInTheDocument()
  })

  test('a rejected clipboard write shows the failure message', async () => {
    writeText.mockRejectedValue(new Error('denied'))
    renderItem(task)
    await clickCopy()
    expect(screen.getByRole('alert')).toHaveTextContent(FAILED)
    expect(screen.queryByText('Copied')).not.toBeInTheDocument()
  })

  test('without a clipboard the failure message shows and the card keeps working', async () => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined })
    const { toggleComplete } = renderItem(task)
    await clickCopy()
    expect(screen.getByRole('alert')).toHaveTextContent(FAILED)
    expect(screen.queryByText('Copied')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('checkbox', { name: COMPLETE }))
    expect(toggleComplete).toHaveBeenCalledWith(1)
  })

  test('a successful copy after a failure removes the message', async () => {
    writeText.mockRejectedValueOnce(new Error('denied'))
    renderItem(task)
    await clickCopy()
    expect(screen.getByRole('alert')).toBeInTheDocument()
    await clickCopy()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByText('Copied')).toBeInTheDocument()
  })

  test('opening the edit form clears the failure message', async () => {
    writeText.mockRejectedValue(new Error('denied'))
    renderItem(task)
    await clickCopy()
    expect(screen.getByRole('alert')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: EDIT }))
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(copyButton()).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  test('a completed task can be copied', async () => {
    renderItem({ ...task, Completed: true })
    expect(copyButton()).toBeEnabled()
    await clickCopy()
    expect(writeText).toHaveBeenCalledWith(TEXT)
    expect(screen.getByText('Copied')).toBeInTheDocument()
  })
})

describe('Selection', () => {
  const base = { id: 1, todo: 'Buy milk', Completed: false }

  function renderSelectable(selected) {
    const onSelect = jest.fn()
    render(
      <TodoProvider value={{ todos: [base], updateTodo: jest.fn(), deleteTodo: jest.fn(), toggleComplete: jest.fn() }}>
        <TodoItem todo={base} selected={selected} onSelect={onSelect} />
      </TodoProvider>
    )
    return onSelect
  }

  test('without onSelect there is no select checkbox', () => {
    renderItem(base)
    expect(screen.queryByRole('checkbox', { name: 'Select "Buy milk"' })).not.toBeInTheDocument()
    expect(screen.getAllByRole('checkbox')).toHaveLength(1)
  })

  test('with onSelect, the checkbox reflects selected and calls onSelect with the id', async () => {
    const user = userEvent.setup()
    const onSelect = renderSelectable(true)
    const box = screen.getByRole('checkbox', { name: 'Select "Buy milk"' })
    expect(box).toBeChecked()
    await user.click(box)
    expect(onSelect).toHaveBeenCalledWith(1)
  })

  test('unselected checkbox is unticked', () => {
    renderSelectable(false)
    expect(screen.getByRole('checkbox', { name: 'Select "Buy milk"' })).not.toBeChecked()
  })
})
