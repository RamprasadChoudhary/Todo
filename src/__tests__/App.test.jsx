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

  // Known bug: App.jsx and TodoForm.jsx save the done flag as `Completed`,
  // but TodoItem.jsx reads `completed`, so a finished todo shows unticked
  // after a reload. This test is expected to fail while the bug exists.
  // Once the bug is fixed, change `test.failing` to a normal `test`.
  test.failing('a todo saved with Completed: true shows a ticked checkbox after loading', () => {
    seed([{ id: 1, todo: 'Finished', Completed: true }])
    render(<App />)

    expect(itemFor('Finished').getByRole('checkbox')).toBeChecked()
  })
})
