import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TodoProvider } from '../context'
import TodoForm from '../components/TodoForm'

const DEFAULTS = { notes: '', dueDate: null, priority: 'medium', tags: [] }

function renderForm(props = {}) {
  const addTodo = jest.fn()
  render(
    <TodoProvider value={{ todos: [], addTodo }}>
      <TodoForm {...props} />
    </TodoProvider>
  )
  return {
    addTodo,
    input: screen.getByPlaceholderText('Write Todo...'),
    button: screen.getByRole('button', { name: props.submitLabel ?? 'Add' }),
  }
}

describe('TodoForm', () => {
  test('typing text and clicking Add calls addTodo once with the todo and defaults', async () => {
    const user = userEvent.setup()
    const { addTodo, input, button } = renderForm()

    await user.type(input, 'Buy milk')
    await user.click(button)

    expect(addTodo).toHaveBeenCalledTimes(1)
    expect(addTodo).toHaveBeenCalledWith({ todo: 'Buy milk', ...DEFAULTS, Completed: false })
  })

  test('pressing Enter submits the todo', async () => {
    const user = userEvent.setup()
    const { addTodo, input } = renderForm()

    await user.type(input, 'Walk dog{Enter}')

    expect(addTodo).toHaveBeenCalledTimes(1)
    expect(addTodo).toHaveBeenCalledWith({ todo: 'Walk dog', ...DEFAULTS, Completed: false })
  })

  test('every field has a visible label', () => {
    renderForm()
    expect(screen.getByLabelText('Title')).toBe(screen.getByPlaceholderText('Write Todo...'))
    expect(screen.getByLabelText('Notes').tagName).toBe('TEXTAREA')
    expect(screen.getByLabelText('Due date')).toHaveAttribute('type', 'date')
    expect(screen.getByLabelText('Priority')).toHaveValue('medium')
    expect(screen.getByLabelText('Tags')).toHaveAttribute('placeholder', 'e.g. work, home')
    expect(screen.getByLabelText('Title')).not.toBeRequired()
  })

  test('adding with every field filled sends trimmed values and a tag array', async () => {
    const user = userEvent.setup()
    const { addTodo, input, button } = renderForm()

    await user.type(input, '  Plan trip  ')
    await user.type(screen.getByLabelText('Notes'), '  Book hotel  ')
    await user.type(screen.getByLabelText('Due date'), '2030-04-05')
    await user.selectOptions(screen.getByLabelText('Priority'), 'high')
    await user.type(screen.getByLabelText('Tags'), ' travel, home ,, travel ')
    await user.click(button)

    expect(addTodo).toHaveBeenCalledWith({
      todo: 'Plan trip',
      notes: 'Book hotel',
      dueDate: '2030-04-05',
      priority: 'high',
      tags: ['travel', 'home'],
      Completed: false,
    })
  })

  test('every field is reset after adding', async () => {
    const user = userEvent.setup()
    const { input, button } = renderForm()

    await user.type(input, 'Read book')
    await user.type(screen.getByLabelText('Notes'), 'n')
    await user.type(screen.getByLabelText('Due date'), '2030-04-05')
    await user.selectOptions(screen.getByLabelText('Priority'), 'low')
    await user.type(screen.getByLabelText('Tags'), 'a')
    await user.click(button)

    expect(input).toHaveValue('')
    expect(screen.getByLabelText('Notes')).toHaveValue('')
    expect(screen.getByLabelText('Due date')).toHaveValue('')
    expect(screen.getByLabelText('Priority')).toHaveValue('medium')
    expect(screen.getByLabelText('Tags')).toHaveValue('')
  })

  test.each([
    ['empty', ''],
    ['spaces-only', '   '],
  ])('submitting an %s title shows the error, marks the field invalid and adds nothing', async (_label, text) => {
    const user = userEvent.setup()
    const { addTodo, input } = renderForm()

    await user.type(input, `${text}{Enter}`)

    expect(addTodo).not.toHaveBeenCalled()
    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('Title is required.')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAttribute('aria-describedby', alert.id)
  })

  test('clicking Add with an empty title shows the error; typing clears it', async () => {
    const user = userEvent.setup()
    const { addTodo, input, button } = renderForm()

    await user.click(button)
    expect(screen.getByText('Title is required.')).toBeInTheDocument()
    expect(addTodo).not.toHaveBeenCalled()

    await user.type(input, 'a')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(input).toHaveAttribute('aria-invalid', 'false')
    expect(input).not.toHaveAttribute('aria-describedby')
  })

  test('with initialTask and onSubmit, fields are prefilled and onSubmit gets them instead of addTodo', async () => {
    const user = userEvent.setup()
    const onSubmit = jest.fn()
    const onCancel = jest.fn()
    const { addTodo, button } = renderForm({
      initialTask: {
        id: 1,
        todo: 'Old',
        notes: 'N',
        dueDate: '2030-01-02',
        priority: 'low',
        tags: ['a', 'b'],
        Completed: false,
      },
      onSubmit,
      onCancel,
      submitLabel: 'Save',
    })

    expect(screen.getByLabelText('Title')).toHaveValue('Old')
    expect(screen.getByLabelText('Notes')).toHaveValue('N')
    expect(screen.getByLabelText('Due date')).toHaveValue('2030-01-02')
    expect(screen.getByLabelText('Priority')).toHaveValue('low')
    expect(screen.getByLabelText('Tags')).toHaveValue('a, b')

    await user.click(button)
    expect(addTodo).not.toHaveBeenCalled()
    expect(onSubmit).toHaveBeenCalledWith({
      todo: 'Old',
      notes: 'N',
      dueDate: '2030-01-02',
      priority: 'low',
      tags: ['a', 'b'],
    })

    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  test('no Cancel button without onCancel', () => {
    renderForm()
    expect(screen.queryByRole('button', { name: 'Cancel' })).not.toBeInTheDocument()
  })

  test('two forms on the page get different field ids', () => {
    const addTodo = jest.fn()
    render(
      <TodoProvider value={{ todos: [], addTodo }}>
        <TodoForm />
        <TodoForm />
      </TodoProvider>
    )
    const titles = screen.getAllByLabelText('Title')
    expect(titles).toHaveLength(2)
    expect(titles[0].id).not.toBe(titles[1].id)
  })
})
