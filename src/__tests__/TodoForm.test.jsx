import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TodoProvider } from '../context'
import TodoForm from '../components/TodoForm'

function renderForm() {
  const addTodo = jest.fn()
  render(
    <TodoProvider value={{ todos: [], addTodo }}>
      <TodoForm />
    </TodoProvider>
  )
  return {
    addTodo,
    input: screen.getByPlaceholderText('Write Todo...'),
    button: screen.getByRole('button', { name: 'Add' }),
  }
}

describe('TodoForm', () => {
  test('typing text and clicking Add calls addTodo once with the todo', async () => {
    const user = userEvent.setup()
    const { addTodo, input, button } = renderForm()

    await user.type(input, 'Buy milk')
    await user.click(button)

    expect(addTodo).toHaveBeenCalledTimes(1)
    expect(addTodo).toHaveBeenCalledWith({ todo: 'Buy milk', Completed: false })
  })

  test('pressing Enter submits the todo', async () => {
    const user = userEvent.setup()
    const { addTodo, input } = renderForm()

    await user.type(input, 'Walk dog{Enter}')

    expect(addTodo).toHaveBeenCalledTimes(1)
    expect(addTodo).toHaveBeenCalledWith({ todo: 'Walk dog', Completed: false })
  })

  test('the input is cleared after adding', async () => {
    const user = userEvent.setup()
    const { input, button } = renderForm()

    await user.type(input, 'Read book')
    await user.click(button)

    expect(input).toHaveValue('')
  })

  test('submitting an empty input does not call addTodo', async () => {
    const user = userEvent.setup()
    const { addTodo, input, button } = renderForm()

    await user.click(button)
    await user.type(input, '{Enter}')

    expect(addTodo).not.toHaveBeenCalled()
  })
})
