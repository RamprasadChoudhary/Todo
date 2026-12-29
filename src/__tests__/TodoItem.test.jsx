import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TodoProvider } from '../context'
import TodoItem from '../components/TodoItem'
import { todayString } from '../utils/task'

// Button labels copied exactly from TodoItem.jsx.
const EDIT = '\u270F\uFE0F' // ✏️
const DELETE = '\u274C' // ❌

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
    expect(screen.getByRole('button', { name: EDIT })).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Mark complete' })).toBeInTheDocument()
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

    expect(screen.getByText('Overdue')).toHaveClass('bg-red-600')
    const card = screen.getByRole('article')
    expect(card).toHaveClass('border-2', 'border-red-600')
    expect(card).not.toHaveClass('border-black/10')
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
    expect(card).not.toHaveClass('border-red-600')
    expect(card).toHaveClass('border-black/10')
  })
})
