import { StrictMode } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../App'
import { NOTES_KEY } from '../utils/notes'

const box = () => screen.getByLabelText('Note')
const saveButton = () => screen.getByRole('button', { name: 'Save note' })
const deleteButton = (preview) => screen.getByRole('button', { name: `Delete note "${preview}"` })
const items = () => screen.queryAllByRole('listitem')
const saved = () => JSON.parse(localStorage.getItem(NOTES_KEY))
const seed = (notes) => localStorage.setItem(NOTES_KEY, JSON.stringify(notes))

const TWO = [
  { id: 'b', text: 'Newer', createdAt: 2000 },
  { id: 'a', text: 'Older', createdAt: 1000 },
]

beforeEach(() => {
  localStorage.clear()
  window.location.hash = '#/notes'
})

afterEach(() => {
  jest.restoreAllMocks()
})

describe('Saving notes', () => {
  test('a saved note goes to the top, clears the box and is still there after reopening', async () => {
    const user = userEvent.setup()
    const { unmount } = render(<App />)
    expect(screen.getByText('No notes yet')).toBeInTheDocument()

    await user.type(box(), 'First')
    await user.click(saveButton())
    expect(box()).toHaveValue('')
    expect(screen.queryByText('No notes yet')).not.toBeInTheDocument()
    await user.type(box(), 'Second')
    await user.click(saveButton())

    const expectOrder = () => {
      expect(items()).toHaveLength(2)
      expect(items()[0]).toHaveTextContent('Second')
      expect(items()[1]).toHaveTextContent('First')
    }
    expectOrder()
    expect(saved().map((n) => n.text)).toEqual(['Second', 'First'])

    unmount()
    render(<App />)
    expectOrder()
  })

  test('StrictMode saves one copy', async () => {
    const user = userEvent.setup()
    render(<StrictMode><App /></StrictMode>)
    await user.type(box(), 'Once')
    await user.click(saveButton())
    expect(items()).toHaveLength(1)
    expect(saved()).toHaveLength(1)
  })

  test.each([
    ['empty', ''],
    ['spaces-only', '   '],
  ])('an %s note shows an error that clears on typing, and saves nothing', async (_label, text) => {
    const user = userEvent.setup()
    render(<App />)
    if (text) await user.type(box(), text)
    await user.click(saveButton())

    expect(screen.getByRole('alert')).toHaveTextContent('Write something first.')
    expect(box()).toHaveAttribute('aria-invalid', 'true')
    expect(box()).toHaveAccessibleDescription('Write something first.')
    expect(items()).toHaveLength(0)
    expect(saved()).toEqual([])

    await user.type(box(), 'x')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(box()).toHaveAttribute('aria-invalid', 'false')
    expect(box()).not.toHaveAttribute('aria-describedby')
  })

  test('Enter adds a line, line breaks are kept and outer spaces are trimmed', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(box(), '  Line one{Enter}Line two  ')
    expect(items()).toHaveLength(0)
    await user.click(saveButton())

    expect(saved()[0].text).toBe('Line one\nLine two')
    const text = items()[0].querySelector('p')
    expect(text.textContent).toBe('Line one\nLine two')
    expect(text).toHaveClass('whitespace-pre-wrap')
    expect(deleteButton('Line one')).toBeInTheDocument()
  })

  test('HTML is shown as plain text', async () => {
    const html = '<img src=x onerror="alert(1)"><b>bold</b>'
    const user = userEvent.setup()
    render(<App />)
    await user.type(box(), html)
    await user.click(saveButton())
    expect(screen.getByText(html)).toBeInTheDocument()
    expect(items()[0].querySelector('img, b')).toBeNull()
  })
})

describe('Deleting notes', () => {
  test('confirming removes only that note, including from storage', async () => {
    seed(TWO)
    const confirm = jest.spyOn(window, 'confirm').mockReturnValue(true)
    const user = userEvent.setup()
    render(<App />)
    await user.click(deleteButton('Newer'))

    expect(confirm).toHaveBeenCalledWith('Delete this note? This cannot be undone.')
    expect(items()).toHaveLength(1)
    expect(items()[0]).toHaveTextContent('Older')
    expect(saved()).toEqual([TWO[1]])
  })

  test('cancelling keeps the note', async () => {
    seed(TWO)
    jest.spyOn(window, 'confirm').mockReturnValue(false)
    const user = userEvent.setup()
    render(<App />)
    await user.click(deleteButton('Newer'))
    expect(items()).toHaveLength(2)
    expect(saved()).toEqual(TWO)
  })

  test('the delete label uses at most 40 characters of the note', () => {
    seed([{ id: 1, text: 'x'.repeat(60), createdAt: 1 }])
    render(<App />)
    expect(deleteButton('x'.repeat(40))).toBeInTheDocument()
  })
})

test('adding and deleting notes leaves tasks and History unchanged', async () => {
  localStorage.setItem('todos', JSON.stringify([{ id: 1, todo: 'A task', Completed: false }]))
  localStorage.setItem('todoHistory', JSON.stringify([{ id: 'h', todoId: 9, text: 'Old', action: 'deleted', at: 1000 }]))
  jest.spyOn(window, 'confirm').mockReturnValue(true)
  const user = userEvent.setup()
  render(<App />)
  const todos = localStorage.getItem('todos')
  const history = localStorage.getItem('todoHistory')

  await user.type(box(), 'Temp')
  await user.click(saveButton())
  await user.click(deleteButton('Temp'))

  expect(saved()).toEqual([])
  expect(localStorage.getItem('todos')).toBe(todos)
  expect(localStorage.getItem('todoHistory')).toBe(history)
  expect(screen.queryByRole('button', { name: /undo/i })).not.toBeInTheDocument()
})

test('damaged saved notes do not crash the page', () => {
  seed([null, { text: 'Kept', createdAt: 1e20 }])
  render(<App />)
  expect(items()).toHaveLength(1)
  expect(items()[0]).toHaveTextContent('Kept')
})

test('Settings says backups leave out notes', () => {
  window.location.hash = '#/settings'
  render(<App />)
  expect(screen.getByText(/Notes from the Notes page are not included\./)).toBeInTheDocument()
})
