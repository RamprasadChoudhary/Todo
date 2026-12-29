import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../App'
import { buildExport } from '../utils/transfer'
import { todayString } from '../utils/task'

const DEFAULTS = { notes: '', dueDate: null, priority: 'medium', tags: [], subtasks: [] }
const seed = (todos) => localStorage.setItem('todos', JSON.stringify(todos))
const saved = () => JSON.parse(localStorage.getItem('todos'))
const importInput = () => screen.getByLabelText('Import tasks')
const jsonFile = (text, name = 'backup.json') => new File([text], name, { type: 'application/json' })

const EXISTING = [
  { id: 1, todo: 'Keep me', Completed: false },
  { id: 2, todo: 'Me too', priority: 'high', Completed: true },
]

beforeEach(() => {
  localStorage.clear()
  window.location.hash = '#/settings'
})

afterEach(() => {
  jest.restoreAllMocks()
})

describe('Import', () => {
  const bigFile = () => {
    const file = jsonFile('[]')
    Object.defineProperty(file, 'size', { value: 5_000_001 })
    return file
  }

  test.each([
    ['invalid JSON', () => jsonFile('{nope'), 'This file is not valid JSON.'],
    ['an empty file', () => jsonFile(''), 'This file is not valid JSON.'],
    ['null', () => jsonFile('null'), 'This file does not contain a task list.'],
    ['a number', () => jsonFile('7'), 'This file does not contain a task list.'],
    ['an object without todos', () => jsonFile('{"version":1}'), 'This file does not contain a task list.'],
    ['an empty list', () => jsonFile('[]'), 'This file has no tasks.'],
    ['version 2', () => jsonFile('{"version":2,"todos":[{"todo":"A"}]}'), 'This file was made by a newer version of the app.'],
    ['task 3 with no title', () => jsonFile('[{"todo":"A"},{"todo":"B"},{"id":3}]'), 'Task 3 has no title.'],
    ['task 3 with a spaces-only title', () => jsonFile('[{"todo":"A"},{"todo":"B"},{"todo":"  "}]'), 'Task 3 has no title.'],
    ['a non-object item', () => jsonFile('[{"todo":"A"},null]'), 'Task 2 has no title.'],
    ['a wrong priority', () => jsonFile('[{"todo":"A"},{"todo":"Buy milk","priority":"urgent"}]'), 'Task 2 "Buy milk": Priority must be low, medium or high.'],
    [
      'several wrong fields',
      () => jsonFile('[{"todo":"A","notes":1,"priority":"x"},{"todo":"B","dueDate":"2025-02-31"}]'),
      'Task 1 "A": Notes must be text. Task 1 "A": Priority must be low, medium or high. Task 2 "B": Due date must be a real date written as YYYY-MM-DD.',
    ],
    ['a file over 5 MB', bigFile, 'This file is too large to import (over 5 MB).'],
  ])('rejects %s and changes nothing', async (_label, makeFile, message) => {
    seed(EXISTING)
    const confirm = jest.spyOn(window, 'confirm')
    const user = userEvent.setup({ applyAccept: false })
    render(<App />)
    const before = saved()

    await user.upload(importInput(), makeFile())

    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    expect(confirm).not.toHaveBeenCalled()
    expect(saved()).toEqual(before)
    expect(importInput().value).toBe('')
    await user.click(screen.getByRole('link', { name: 'Tasks' }))
    expect(screen.getByDisplayValue('Keep me')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Me too')).toBeInTheDocument()
    expect(screen.getAllByRole('article')).toHaveLength(2)
  })

  const fileTasks = [
    { id: 10, todo: 'From file', dueDate: '2025-01-31', repeat: 'monthly', anchorDay: 31, priority: 'high', tags: ['x'], notes: 'n', subtasks: [], Completed: false },
    { id: 10, todo: 'Duplicate id', Completed: false },
    { todo: 'No id', Completed: true, completedAt: 99 },
  ]

  test('a valid export asks first; Cancel changes nothing', async () => {
    seed(EXISTING)
    const confirm = jest.spyOn(window, 'confirm').mockReturnValue(false)
    const user = userEvent.setup()
    render(<App />)
    const before = saved()

    await user.upload(importInput(), jsonFile(buildExport(fileTasks)))

    await waitFor(() =>
      expect(confirm).toHaveBeenCalledWith('Replace your 2 tasks with 3 tasks from this file?')
    )
    expect(saved()).toEqual(before)
    expect(screen.queryByText(/^Imported/)).not.toBeInTheDocument()
    expect(importInput().value).toBe('')
  })

  test('OK replaces the tasks, keeps their fields, fixes ids and says how many', async () => {
    seed(EXISTING)
    jest.spyOn(window, 'confirm').mockReturnValue(true)
    const user = userEvent.setup()
    render(<App />)

    await user.upload(importInput(), jsonFile(buildExport(fileTasks)))

    expect(await screen.findByText('Imported 3 tasks.')).toHaveAttribute('aria-live', 'polite')
    const after = saved()
    expect(after).toHaveLength(3)
    expect(after[0]).toEqual(fileTasks[0])
    expect(after[1]).toEqual({ ...DEFAULTS, todo: 'Duplicate id', Completed: false, id: expect.any(String) })
    expect(after[2]).toEqual({ ...DEFAULTS, todo: 'No id', Completed: true, completedAt: 99, id: expect.any(String) })
    expect(new Set(after.map((t) => t.id)).size).toBe(3)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(importInput().value).toBe('')
  })
})

describe('Export', () => {
  test('downloads todos-YYYY-MM-DD.json through a blob URL', async () => {
    seed(EXISTING)
    const createObjectURL = jest.fn(() => 'blob:test-url')
    const revokeObjectURL = jest.fn()
    URL.createObjectURL = createObjectURL
    URL.revokeObjectURL = revokeObjectURL
    let clicked
    jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function () {
      clicked = { href: this.getAttribute('href'), download: this.download }
    })
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Export tasks' }))

    expect(createObjectURL).toHaveBeenCalledTimes(1)
    const blob = createObjectURL.mock.calls[0][0]
    expect(blob).toBeInstanceOf(Blob)
    expect(blob.type).toBe('application/json')
    expect(clicked).toEqual({ href: 'blob:test-url', download: `todos-${todayString()}.json` })
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:test-url')
    delete URL.createObjectURL
    delete URL.revokeObjectURL
  })
})

describe('Theme setting', () => {
  test('radio options save the choice; Use device setting removes it', async () => {
    const user = userEvent.setup()
    render(<App />)

    const group = screen.getByRole('radiogroup', { name: 'Theme' })
    expect(group).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Use device setting' })).toBeChecked()

    await user.click(screen.getByRole('radio', { name: 'Dark' }))
    expect(localStorage.getItem('todoTheme')).toBe('dark')
    expect(document.documentElement).toHaveClass('dark')

    await user.click(screen.getByRole('radio', { name: 'Light' }))
    expect(localStorage.getItem('todoTheme')).toBe('light')
    expect(document.documentElement).not.toHaveClass('dark')

    await user.click(screen.getByRole('radio', { name: 'Use device setting' }))
    expect(localStorage.getItem('todoTheme')).toBeNull()
    expect(document.documentElement).not.toHaveClass('dark')
  })
})
