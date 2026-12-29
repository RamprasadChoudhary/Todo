import { fieldErrors, importedTaskSchema, subtaskSchema, taskFormSchema } from '../utils/taskSchema'

const FORM = { todo: 'A', notes: '', dueDate: '', priority: 'medium', repeat: 'none', tags: '' }

const errorsOf = (schema, value) => {
  const result = schema.safeParse(value)
  return result.success ? {} : fieldErrors(result.error)
}

describe('taskFormSchema', () => {
  test('trims text, turns tags into a list without duplicates and an empty date into null', () => {
    const result = taskFormSchema.safeParse({
      ...FORM,
      todo: '  Plan trip ',
      notes: ' n ',
      tags: ' travel, home ,, travel ',
    })
    expect(result.data).toEqual({
      todo: 'Plan trip',
      notes: 'n',
      dueDate: null,
      priority: 'medium',
      repeat: 'none',
      tags: ['travel', 'home'],
    })
  })

  test.each(['2024-02-29', '2000-01-01', '2030-12-31'])('accepts the date %s', (dueDate) => {
    expect(taskFormSchema.parse({ ...FORM, dueDate }).dueDate).toBe(dueDate)
  })

  const DATE_ERROR = 'Enter a real due date with a 4-digit year.'
  test.each([
    ['blank title', { todo: '' }, { todo: 'Title is required.' }],
    ['spaces-only title', { todo: '   ' }, { todo: 'Title is required.' }],
    ['non-text title', { todo: 5 }, { todo: 'Title is required.' }],
    ['impossible date', { dueDate: '2025-02-31' }, { dueDate: DATE_ERROR }],
    ['five-digit year', { dueDate: '12025-01-01' }, { dueDate: DATE_ERROR }],
    ['half-typed date marker', { dueDate: 'invalid' }, { dueDate: DATE_ERROR }],
    ['unknown priority', { priority: 'urgent' }, { priority: 'Priority must be low, medium or high.' }],
    ['unknown repeat', { repeat: 'yearly' }, { repeat: 'Repeat must be none, daily, weekly or monthly.' }],
    ['non-text notes', { notes: 7 }, { notes: 'Notes must be text.' }],
    ['non-text tags', { tags: ['a'] }, { tags: 'Tags must be text.' }],
  ])('%s gives its own message', (_label, wrong, expected) => {
    expect(errorsOf(taskFormSchema, { ...FORM, ...wrong })).toEqual(expected)
  })

  test('several wrong fields each get a message', () => {
    expect(errorsOf(taskFormSchema, { ...FORM, todo: '', dueDate: '2025-02-31' })).toEqual({
      todo: 'Title is required.',
      dueDate: DATE_ERROR,
    })
  })
})

describe('subtaskSchema', () => {
  test('trims the title', () => {
    expect(subtaskSchema.parse({ title: '  Get bag ' })).toEqual({ title: 'Get bag' })
  })

  test.each(['', '   ', undefined])('rejects the title %p', (title) => {
    expect(errorsOf(subtaskSchema, { title })).toEqual({ title: 'Subtask title is required.' })
  })
})

describe('importedTaskSchema', () => {
  test('only the title is required', () => {
    expect(errorsOf(importedTaskSchema, { todo: 'A' })).toEqual({})
    expect(errorsOf(importedTaskSchema, {})).toEqual({ todo: 'Title is required.' })
  })

  test('null optional fields and an empty date pass', () => {
    const empty = {
      notes: null,
      dueDate: null,
      priority: null,
      repeat: null,
      tags: null,
      subtasks: null,
      Completed: null,
      completed: null,
    }
    expect(errorsOf(importedTaskSchema, { todo: 'A', ...empty })).toEqual({})
    expect(errorsOf(importedTaskSchema, { todo: 'A', dueDate: '' })).toEqual({})
    expect(errorsOf(importedTaskSchema, { todo: 'A', subtasks: [{ title: 'S', done: null }] })).toEqual({})
  })

  test.each([
    ['notes', 1, 'Notes must be text.'],
    ['dueDate', '2025-02-31', 'Due date must be a real date written as YYYY-MM-DD.'],
    ['dueDate', 20250101, 'Due date must be a real date written as YYYY-MM-DD.'],
    ['priority', 'bogus', 'Priority must be low, medium or high.'],
    ['repeat', 'yearly', 'Repeat must be none, daily, weekly or monthly.'],
    ['tags', 'a, b', 'Tags must be a list of text values.'],
    ['tags', ['a', 1, 2], 'Tags must be a list of text values.'],
    ['subtasks', 'x', 'Subtasks must be a list.'],
    ['subtasks', ['x'], 'Subtasks must each have a title.'],
    ['subtasks', [{ title: ' ' }, {}], 'Subtasks must each have a title.'],
    ['subtasks', [{ title: 'S', done: 'yes' }], 'Subtask done must be true or false.'],
    ['Completed', 'yes', 'Completed must be true or false.'],
    ['completed', 1, 'Completed must be true or false.'],
  ])('%s = %j gives one message', (field, value, message) => {
    expect(errorsOf(importedTaskSchema, { todo: 'A', [field]: value })).toEqual({ [field]: message })
  })
})

describe('fieldErrors', () => {
  test('keeps the first message for each field', () => {
    const issues = [
      { path: ['tags', 0], message: 'first' },
      { path: ['tags', 1], message: 'second' },
      { path: ['notes'], message: 'other' },
    ]
    expect(fieldErrors({ issues })).toEqual({ tags: 'first', notes: 'other' })
  })
})
