import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TodoProvider } from '../context'
import TodoItem from '../components/TodoItem'

// Button labels copied exactly from TodoItem.jsx.
const EDIT = '\u270F\uFE0F' // ✏️
const SAVE = '\u{1F4C1}' // 📁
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
  const baseTodo = { id: 1, todo: 'Buy milk', Completed: false }

  test('shows the todo text, read-only at first', () => {
    renderItem(baseTodo)

    const text = screen.getByDisplayValue('Buy milk')
    expect(text).toHaveAttribute('readonly')
    expect(screen.getByRole('button', { name: EDIT })).toBeInTheDocument()
  })

  test('clicking edit makes the text editable and changes the button to save', async () => {
    const user = userEvent.setup()
    renderItem(baseTodo)

    await user.click(screen.getByRole('button', { name: EDIT }))

    expect(screen.getByDisplayValue('Buy milk')).not.toHaveAttribute('readonly')
    expect(screen.getByRole('button', { name: SAVE })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: EDIT })).not.toBeInTheDocument()
  })

  test('changing the text and saving calls updateTodo with the id and full item, then returns to read-only', async () => {
    const user = userEvent.setup()
    const { updateTodo } = renderItem(baseTodo)

    await user.click(screen.getByRole('button', { name: EDIT }))
    const text = screen.getByDisplayValue('Buy milk')
    await user.clear(text)
    await user.type(text, 'Buy bread')
    await user.click(screen.getByRole('button', { name: SAVE }))

    expect(updateTodo).toHaveBeenCalledTimes(1)
    expect(updateTodo).toHaveBeenCalledWith(1, {
      id: 1,
      todo: 'Buy bread',
      Completed: false,
    })
    expect(screen.getByDisplayValue('Buy bread')).toHaveAttribute('readonly')
    expect(screen.getByRole('button', { name: EDIT })).toBeInTheDocument()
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
})
