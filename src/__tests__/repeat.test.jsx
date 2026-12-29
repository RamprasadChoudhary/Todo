import { StrictMode } from 'react'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../App'

const seed = (todos) => localStorage.setItem('todos', JSON.stringify(todos))
const saved = () => JSON.parse(localStorage.getItem('todos'))
const cards = (text) => screen.getAllByDisplayValue(text).map((el) => within(el.closest('article')))
const renderStrict = () =>
  render(
    <StrictMode>
      <App />
    </StrictMode>
  )

beforeEach(() => {
  localStorage.clear()
  window.location.hash = '#/tasks'
})

afterEach(() => {
  jest.restoreAllMocks()
})

const RENT = {
  id: 1,
  todo: 'Rent',
  notes: 'Pay landlord',
  dueDate: '2025-01-31',
  priority: 'high',
  tags: ['home'],
  subtasks: [{ id: 's1', title: 'Transfer', done: true }],
  repeat: 'monthly',
  anchorDay: 31,
  Completed: false,
}

describe('Repeating tasks in the App', () => {
  test('ticking a monthly task due 2025-01-31 adds exactly one open copy due 2025-02-28 (StrictMode)', async () => {
    seed([RENT])
    const user = userEvent.setup()
    renderStrict()

    await user.click(screen.getByRole('checkbox', { name: 'Mark "Rent" complete' }))

    const list = saved()
    expect(list).toHaveLength(2)
    const [next, done] = list
    expect(done).toEqual({ ...RENT, Completed: true, completedAt: expect.any(Number), repeatSpawned: true })
    expect(next).toEqual({
      id: expect.any(String),
      todo: 'Rent',
      notes: 'Pay landlord',
      dueDate: '2025-02-28',
      priority: 'high',
      tags: ['home'],
      subtasks: [{ id: 's1', title: 'Transfer', done: false }],
      repeat: 'monthly',
      anchorDay: 31,
      Completed: false,
    })
    expect(screen.getAllByRole('article')).toHaveLength(2)
    expect(within(screen.getAllByRole('article')[0]).getByText('Repeats monthly')).toBeInTheDocument()
  })

  test('unticking and re-ticking does not create a second next task', async () => {
    seed([{ ...RENT, repeat: 'daily', anchorDay: undefined, dueDate: '2025-01-01' }])
    const user = userEvent.setup()
    renderStrict()

    await user.click(screen.getByRole('checkbox', { name: 'Mark "Rent" complete' }))
    expect(saved()).toHaveLength(2)
    expect(saved()[1]).toMatchObject({ id: 1, Completed: true, repeatSpawned: true })
    expect(saved()[0]).toMatchObject({ dueDate: '2025-01-02', Completed: false })

    // The original is the second card (the new copy is prepended).
    const originalBox = () => cards('Rent')[1].getByRole('checkbox', { name: 'Mark "Rent" complete' })
    await user.click(originalBox())
    expect(saved()).toHaveLength(2)
    expect(saved()[1]).toMatchObject({ id: 1, Completed: false, repeatSpawned: true })
    expect(saved()[1]).not.toHaveProperty('completedAt')

    await user.click(originalBox())
    expect(saved()).toHaveLength(2)
    expect(saved()[1]).toMatchObject({ id: 1, Completed: true, completedAt: expect.any(Number) })
  })

  test('Complete selected creates one next task for each open repeating task only', async () => {
    seed([
      { id: 1, todo: 'Daily open', dueDate: '2025-01-01', repeat: 'daily', Completed: false },
      { id: 2, todo: 'Plain open', Completed: false },
      { id: 3, todo: 'Weekly done', dueDate: '2025-01-01', repeat: 'weekly', Completed: true, completedAt: 5 },
      { id: 4, todo: 'Already spawned', dueDate: '2025-01-01', repeat: 'daily', repeatSpawned: true, Completed: false },
    ])
    const user = userEvent.setup()
    renderStrict()

    await user.click(screen.getByLabelText('Select all shown'))
    await user.click(screen.getByRole('button', { name: 'Complete selected' }))

    const list = saved()
    expect(list).toHaveLength(5)
    expect(list[0]).toMatchObject({ todo: 'Daily open', dueDate: '2025-01-02', Completed: false, repeat: 'daily' })
    expect(list[0]).not.toHaveProperty('repeatSpawned')
    expect(list.slice(1).map((t) => [t.id, t.Completed])).toEqual([
      [1, true],
      [2, true],
      [3, true],
      [4, true],
    ])
    expect(list[1]).toMatchObject({ repeatSpawned: true, completedAt: expect.any(Number) })
    expect(list[2]).toMatchObject({ completedAt: expect.any(Number) })
    expect(list[2]).not.toHaveProperty('repeatSpawned')
    expect(list[3].completedAt).toBe(5)
  })

  test('editing to Repeat None removes repeat and anchorDay; Monthly saves anchorDay from the due date', async () => {
    seed([{ id: 1, todo: 'Rent', dueDate: '2025-01-31', repeat: 'monthly', anchorDay: 31, Completed: false }])
    const user = userEvent.setup()
    render(<App />)

    let card = cards('Rent')[0]
    await user.click(card.getByRole('button', { name: 'Edit "Rent"' }))
    expect(card.getByLabelText('Repeat')).toHaveValue('monthly')
    await user.selectOptions(card.getByLabelText('Repeat'), 'none')
    await user.click(card.getByRole('button', { name: 'Save' }))
    expect(saved()[0]).not.toHaveProperty('repeat')
    expect(saved()[0]).not.toHaveProperty('anchorDay')
    expect(screen.queryByText(/^Repeats/)).not.toBeInTheDocument()

    card = cards('Rent')[0]
    await user.click(card.getByRole('button', { name: 'Edit "Rent"' }))
    expect(card.getByLabelText('Repeat')).toHaveValue('none')
    await user.clear(card.getByLabelText('Due date'))
    await user.type(card.getByLabelText('Due date'), '2025-03-15')
    await user.selectOptions(card.getByLabelText('Repeat'), 'monthly')
    await user.click(card.getByRole('button', { name: 'Save' }))
    expect(saved()[0]).toMatchObject({ dueDate: '2025-03-15', repeat: 'monthly', anchorDay: 15 })
    expect(screen.getByText('Repeats monthly')).toBeInTheDocument()
  })

  test('adding a weekly task saves repeat without anchorDay', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(screen.getAllByPlaceholderText('Write Todo...')[0], 'Gym')
    await user.selectOptions(screen.getByLabelText('Repeat'), 'weekly')
    await user.click(screen.getByRole('button', { name: 'Add' }))
    expect(saved()[0]).toMatchObject({ todo: 'Gym', repeat: 'weekly', Completed: false })
    expect(saved()[0]).not.toHaveProperty('anchorDay')
    expect(screen.getByLabelText('Repeat')).toHaveValue('none')
  })
})
