import { EXPORT_VERSION, MAX_IMPORT_BYTES, buildExport, exportFileName, parseImport } from '../utils/transfer'
import { normalizeTask } from '../utils/task'

const task = (id, todo, extra = {}) => normalizeTask({ id, todo, Completed: false, ...extra })

describe('buildExport and exportFileName', () => {
  test('wraps the tasks with app, version and time', () => {
    const now = new Date(2025, 2, 8, 10, 30)
    const todos = [task(1, 'A')]
    const parsed = JSON.parse(buildExport(todos, now))
    expect(parsed).toEqual({ app: 'todo', version: EXPORT_VERSION, exportedAt: now.toISOString(), todos })
    expect(exportFileName(now)).toBe('todos-2025-03-08.json')
    expect(MAX_IMPORT_BYTES).toBe(5_000_000)
  })

  test('buildExport followed by parseImport gives back the same tasks', () => {
    const todos = [
      task(1, 'Rent', {
        dueDate: '2025-01-31',
        repeat: 'monthly',
        anchorDay: 31,
        priority: 'high',
        tags: ['home'],
        subtasks: [{ id: 's', title: 'Pay', done: true }],
      }),
      task('x', 'Done', { Completed: true, completedAt: 123, notes: 'n' }),
    ]
    expect(parseImport(buildExport(todos))).toEqual({ ok: true, todos })
  })
})

describe('parseImport rejects broken files', () => {
  test.each([
    ['invalid JSON', '{nope', 'This file is not valid JSON.'],
    ['an empty file', '', 'This file is not valid JSON.'],
    ['null', 'null', 'This file does not contain a task list.'],
    ['a number', '42', 'This file does not contain a task list.'],
    ['an object without todos', '{"app":"todo"}', 'This file does not contain a task list.'],
    ['an empty list', '[]', 'This file has no tasks.'],
    ['an empty export', '{"version":1,"todos":[]}', 'This file has no tasks.'],
    ['version 2', '{"version":2,"todos":[{"todo":"A"}]}', 'This file was made by a newer version of the app.'],
    ['task 3 without a title', '[{"todo":"A"},{"todo":"B"},{"notes":"x"}]', 'Task 3 has no title.'],
    ['task 3 with a spaces-only title', '[{"todo":"A"},{"todo":"B"},{"todo":"   "}]', 'Task 3 has no title.'],
    ['a non-object item', '[{"todo":"A"},"B"]', 'Task 2 has no title.'],
    ['an array item', '[[1]]', 'Task 1 has no title.'],
  ])('%s', (_label, text, error) => {
    expect(parseImport(text)).toEqual({ ok: false, error })
  })
})

describe('parseImport accepts good files', () => {
  test('a plain array is accepted and normalized', () => {
    const result = parseImport('[{"id":1,"todo":"A","priority":"bogus"}]')
    expect(result).toEqual({ ok: true, todos: [task(1, 'A')] })
  })

  test('duplicate or missing ids get new ones', () => {
    const result = parseImport(
      JSON.stringify({ version: 1, todos: [{ id: 1, todo: 'A' }, { id: 1, todo: 'B' }, { todo: 'C' }, { id: {}, todo: 'D' }] })
    )
    expect(result.ok).toBe(true)
    const ids = result.todos.map((t) => t.id)
    expect(ids[0]).toBe(1)
    expect(new Set(ids).size).toBe(4)
    ids.slice(1).forEach((id) => expect(typeof id).toBe('string'))
  })
})
