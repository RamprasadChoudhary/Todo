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
    ['a null title', '[{"todo":null}]', 'Task 1 has no title.'],
    ['a number as title', '[{"todo":5}]', 'Task 1: Title must be text.'],
    ['an unknown priority', '[{"id":1,"todo":"A","priority":"bogus"}]', 'Task 1 "A": Priority must be low, medium or high.'],
    ['an impossible date', '[{"todo":"A","dueDate":"2025-02-31"}]', 'Task 1 "A": Due date must be a real date written as YYYY-MM-DD.'],
    ['a subtask without a title', '[{"todo":"A","subtasks":[{"done":true}]}]', 'Task 1 "A": Subtasks must each have a title.'],
    ['a blank title and a wrong priority', '[{"todo":" ","priority":"x"}]', 'Task 1 has no title.\nTask 1: Priority must be low, medium or high.'],
  ])('%s', (_label, text, error) => {
    expect(parseImport(text)).toEqual({ ok: false, error })
  })

  test('several wrong fields across tasks give one message each, in file order', () => {
    const list = [
      { todo: ' Buy milk ', priority: 'x', dueDate: 'soon' },
      { todo: 'Fine' },
      { todo: 'C', tags: [1, 2], subtasks: [{}, {}] },
      'D',
    ]
    expect(parseImport(JSON.stringify(list))).toEqual({
      ok: false,
      error: [
        'Task 1 "Buy milk": Due date must be a real date written as YYYY-MM-DD.',
        'Task 1 "Buy milk": Priority must be low, medium or high.',
        'Task 3 "C": Tags must be a list of text values.',
        'Task 3 "C": Subtasks must each have a title.',
        'Task 4 has no title.',
      ].join('\n'),
    })
  })

  test.each([
    [10, []],
    [11, ['And 1 more problem.']],
    [12, ['And 2 more problems.']],
  ])('%i problems list the first 10 and count the rest', (count, lastLine) => {
    const list = Array.from({ length: count }, () => ({ todo: 'A', priority: 'x' }))
    const shown = Array.from({ length: 10 }, (_, i) => `Task ${i + 1} "A": Priority must be low, medium or high.`)
    expect(parseImport(JSON.stringify(list))).toEqual({ ok: false, error: [...shown, ...lastLine].join('\n') })
  })

  test.each([
    ['40 characters is shown in full', 'x'.repeat(40), 'x'.repeat(40)],
    ['41 characters is shortened', 'x'.repeat(41), `${'x'.repeat(40)}…`],
  ])('a title of %s', (_label, todo, shown) => {
    expect(parseImport(JSON.stringify([{ todo, notes: 1 }]))).toEqual({
      ok: false,
      error: `Task 1 "${shown}": Notes must be text.`,
    })
  })
})

describe('parseImport accepts good files', () => {
  test('a plain array is accepted and normalized', () => {
    const result = parseImport('[{"id":1,"todo":"A"}]')
    expect(result).toEqual({ ok: true, todos: [task(1, 'A')] })
  })

  test('null or empty optional fields get their defaults', () => {
    const item = { id: 1, todo: 'A', notes: null, dueDate: '', priority: null, repeat: null, tags: null, subtasks: null, Completed: null }
    expect(parseImport(JSON.stringify([item]))).toEqual({
      ok: true,
      todos: [{ id: 1, todo: 'A', notes: '', dueDate: null, priority: 'medium', tags: [], subtasks: [], Completed: false }],
    })
  })

  test('extra fields and the older completed field are accepted', () => {
    const result = parseImport('[{"id":1,"todo":"A","completed":true,"extra":{"x":1}}]')
    expect(result.ok).toBe(true)
    expect(result.todos[0]).toMatchObject({ Completed: true, extra: { x: 1 } })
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
