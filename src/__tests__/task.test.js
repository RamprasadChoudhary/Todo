import {
  REPEATS,
  repeatFields,
  makeNextOccurrence,
  PRIORITIES,
  DEFAULT_PRIORITY,
  todayString,
  isValidDateString,
  normalizeTask,
  loadTodos,
  parseTags,
  formatTags,
  isOverdue,
  subtaskProgress,
  newId,
  taskToText,
} from '../utils/task'

beforeEach(() => {
  localStorage.clear()
})

describe('constants', () => {
  test('priorities and default', () => {
    expect(PRIORITIES).toEqual(['low', 'medium', 'high'])
    expect(DEFAULT_PRIORITY).toBe('medium')
  })
})

describe('todayString', () => {
  test('uses the local date with zero padding', () => {
    expect(todayString(new Date(2024, 0, 5))).toBe('2024-01-05')
    expect(todayString(new Date(2024, 11, 31))).toBe('2024-12-31')
  })

  test('just before local midnight is still the same local day', () => {
    expect(todayString(new Date(2024, 2, 9, 23, 59, 59))).toBe('2024-03-09')
    expect(todayString(new Date(2024, 2, 10, 0, 0, 0))).toBe('2024-03-10')
  })

  test('defaults to now', () => {
    expect(todayString()).toBe(todayString(new Date()))
    expect(isValidDateString(todayString())).toBe(true)
  })
})

describe('isValidDateString', () => {
  test.each([
    ['2024-01-05', true],
    ['2024-1-5', false],
    ['', false],
    [null, false],
    [20240105, false],
    ['2024-01-05T00:00', false],
  ])('%p -> %p', (value, expected) => {
    expect(isValidDateString(value)).toBe(expected)
  })
})

describe('normalizeTask', () => {
  test('an old task gets the defaults', () => {
    expect(normalizeTask({ id: 1, todo: 'Old', Completed: false })).toEqual({
      id: 1,
      todo: 'Old',
      notes: '',
      dueDate: null,
      priority: 'medium',
      tags: [],
      subtasks: [],
      Completed: false,
    })
  })

  test('lowercase completed moves to Completed', () => {
    const result = normalizeTask({ id: 1, todo: 'Old', completed: true })
    expect(result.Completed).toBe(true)
    expect(result).not.toHaveProperty('completed')
  })

  test('Completed wins over lowercase completed', () => {
    expect(normalizeTask({ id: 1, todo: 'x', Completed: false, completed: true }).Completed).toBe(false)
  })

  test('valid fields are kept', () => {
    const task = {
      id: 2,
      todo: 'Full',
      notes: 'Some notes',
      dueDate: '2024-05-01',
      priority: 'high',
      tags: ['work', 'home'],
      subtasks: [],
      Completed: true,
    }
    expect(normalizeTask(task)).toEqual(task)
  })

  test('invalid fields fall back to defaults', () => {
    expect(
      normalizeTask({
        id: 3,
        todo: 42,
        notes: 7,
        dueDate: '01/05/2024',
        priority: 'urgent',
        tags: 'work',
      })
    ).toEqual({
      id: 3,
      todo: '42',
      notes: '',
      dueDate: null,
      priority: 'medium',
      tags: [],
      subtasks: [],
      Completed: false,
    })
  })

  test('missing title becomes an empty string', () => {
    expect(normalizeTask({ id: 4 }).todo).toBe('')
  })

  test('tags drop non-strings, trim, drop empty and duplicates', () => {
    expect(normalizeTask({ id: 5, todo: 'x', tags: [' work ', 1, null, '', '  ', 'work', 'home'] }).tags).toEqual([
      'work',
      'home',
    ])
  })
})

describe('subtasks', () => {
  test.each([
    ['missing', undefined],
    ['a string', 'x'],
    ['an object', { title: 'a' }],
    ['null', null],
  ])('%s subtasks become []', (_label, subtasks) => {
    expect(normalizeTask({ id: 1, todo: 'x', subtasks }).subtasks).toEqual([])
  })

  test('drops null, array and non-object items and empty titles; keeps id, trims title, coerces done', () => {
    const result = normalizeTask({
      id: 1,
      todo: 'x',
      subtasks: [
        null,
        [1],
        3,
        'str',
        { id: 'a', title: '  First  ', done: 1 },
        { id: 7, title: 'Second' },
        { title: 'No id', done: true },
        { id: {}, title: 'Bad id' },
        { id: 'e', title: '   ' },
        { id: 'f', title: 42 },
      ],
    })
    expect(result.subtasks).toEqual([
      { id: 'a', title: 'First', done: true },
      { id: 7, title: 'Second', done: false },
      { id: 'sub-6', title: 'No id', done: true },
      { id: 'sub-7', title: 'Bad id', done: false },
    ])
  })

  test('loadTodos does not crash on malformed subtasks', () => {
    localStorage.setItem(
      'todos',
      JSON.stringify([{ id: 1, todo: 'A', subtasks: [null, { title: '' }, { id: 's', title: 'Ok' }] }])
    )
    expect(loadTodos()[0].subtasks).toEqual([{ id: 's', title: 'Ok', done: false }])
  })

  test('subtaskProgress counts done and total', () => {
    expect(subtaskProgress({ subtasks: [] })).toEqual({ done: 0, total: 0 })
    expect(subtaskProgress({})).toEqual({ done: 0, total: 0 })
    expect(
      subtaskProgress({
        subtasks: [
          { id: 1, title: 'a', done: true },
          { id: 2, title: 'b', done: false },
          { id: 3, title: 'c', done: true },
        ],
      })
    ).toEqual({ done: 2, total: 3 })
  })

  test('newId returns distinct strings', () => {
    const a = newId()
    const b = newId()
    expect(typeof a).toBe('string')
    expect(a).not.toBe(b)
  })
})

describe('taskToText', () => {
  const due = new Date(2999, 11, 31).toLocaleDateString()

  test('title, due date and open subtasks in order, without completed subtasks or other fields', () => {
    expect(
      taskToText({
        id: 1,
        todo: 'Buy milk',
        notes: 'Secret note',
        dueDate: '2999-12-31',
        priority: 'high',
        tags: ['home'],
        repeat: 'daily',
        subtasks: [
          { id: 'a', title: 'Get bag', done: false },
          { id: 'b', title: 'Write list', done: true },
          { id: 'c', title: 'Find card', done: false },
        ],
        Completed: false,
      })
    ).toBe(`Buy milk\nDue ${due}\nOpen subtasks:\n- Get bag\n- Find card`)
  })

  test('no due date and no subtasks field gives only the title', () => {
    expect(taskToText({ id: 1, todo: 'Buy milk' })).toBe('Buy milk')
  })

  test('all subtasks done gives no subtask section', () => {
    expect(
      taskToText({ todo: 'Buy milk', dueDate: '2999-12-31', subtasks: [{ id: 'a', title: 'A', done: true }] })
    ).toBe(`Buy milk\nDue ${due}`)
  })

  test('open subtasks without a due date', () => {
    expect(
      taskToText({ todo: 'Buy milk', dueDate: null, subtasks: [{ id: 'a', title: 'A', done: false }] })
    ).toBe('Buy milk\nOpen subtasks:\n- A')
  })
})

describe('loadTodos', () => {
  test('nothing saved loads []', () => {
    expect(loadTodos()).toEqual([])
  })

  test.each([
    ['malformed JSON', '{not json'],
    ['a non-array value', JSON.stringify({ a: 1 })],
    ['null', 'null'],
  ])('%s loads []', (_label, raw) => {
    localStorage.setItem('todos', raw)
    expect(loadTodos()).toEqual([])
  })

  test('keeps only object items and normalizes them', () => {
    localStorage.setItem(
      'todos',
      JSON.stringify([null, 5, 'x', [1], { id: 1, todo: 'Old', completed: true }])
    )
    expect(loadTodos()).toEqual([
      { id: 1, todo: 'Old', notes: '', dueDate: null, priority: 'medium', tags: [], subtasks: [], Completed: true },
    ])
  })
})

describe('parseTags and formatTags', () => {
  test('splits, trims, drops empty and exact duplicates', () => {
    expect(parseTags(' work, home ,, work ,Work, ')).toEqual(['work', 'home', 'Work'])
  })

  test('empty text gives no tags', () => {
    expect(parseTags('')).toEqual([])
    expect(parseTags('  ,  ')).toEqual([])
  })

  test('formatTags joins with comma and space, and round-trips', () => {
    expect(formatTags(['work', 'home'])).toEqual('work, home')
    expect(formatTags([])).toBe('')
    expect(parseTags(formatTags(['a', 'b']))).toEqual(['a', 'b'])
  })
})

describe('isOverdue', () => {
  const today = '2024-06-15'

  test('open task due before today is overdue', () => {
    expect(isOverdue({ Completed: false, dueDate: '2024-06-14' }, today)).toBe(true)
  })

  test('due today is not overdue', () => {
    expect(isOverdue({ Completed: false, dueDate: today }, today)).toBe(false)
  })

  test('due in the future is not overdue', () => {
    expect(isOverdue({ Completed: false, dueDate: '2024-06-16' }, today)).toBe(false)
  })

  test('completed task is not overdue', () => {
    expect(isOverdue({ Completed: true, dueDate: '2000-01-01' }, today)).toBe(false)
  })

  test('no due date is not overdue', () => {
    expect(isOverdue({ Completed: false, dueDate: null }, today)).toBe(false)
  })

  test('defaults to the local today', () => {
    expect(isOverdue({ Completed: false, dueDate: '2000-01-01' })).toBe(true)
    expect(isOverdue({ Completed: false, dueDate: todayString() })).toBe(false)
  })
})

describe('repeat fields', () => {
  const BASE = { notes: '', dueDate: null, priority: 'medium', tags: [], subtasks: [] }

  test('normalizeTask keeps a valid repeat, anchorDay, completedAt and repeatSpawned', () => {
    const raw = {
      id: 1,
      todo: 'Rent',
      dueDate: '2025-01-31',
      repeat: 'monthly',
      anchorDay: 31,
      completedAt: 1700000000000,
      repeatSpawned: true,
      Completed: true,
    }
    expect(normalizeTask(raw)).toEqual({ ...BASE, ...raw })
    expect(normalizeTask({ id: 2, todo: 'Run', repeat: 'daily', Completed: false })).toEqual({
      ...BASE,
      id: 2,
      todo: 'Run',
      repeat: 'daily',
      Completed: false,
    })
  })

  test.each([
    ['a bad repeat', { repeat: 'yearly' }, {}],
    ['anchorDay 0', { repeat: 'monthly', anchorDay: 0 }, { repeat: 'monthly' }],
    ['anchorDay 32', { repeat: 'monthly', anchorDay: 32 }, { repeat: 'monthly' }],
    ['anchorDay 2.5', { repeat: 'monthly', anchorDay: 2.5 }, { repeat: 'monthly' }],
    ['anchorDay on a weekly task', { repeat: 'weekly', anchorDay: 5 }, { repeat: 'weekly' }],
    ['completedAt on an open task', { completedAt: 123 }, {}],
    ['a non-finite completedAt', { completedAt: Infinity, Completed: true }, { Completed: true }],
    ['repeatSpawned that is not exactly true', { repeatSpawned: 'yes' }, {}],
  ])('normalizeTask drops %s', (_label, extra, kept) => {
    const out = normalizeTask({ id: 1, todo: 'T', Completed: false, ...extra })
    // toStrictEqual also fails on a key that is present but undefined.
    expect(out).toStrictEqual({ ...BASE, id: 1, todo: 'T', Completed: false, ...kept })
  })

  test('old tasks come out unchanged', () => {
    expect(normalizeTask({ id: 1, todo: 'Old', Completed: false })).toEqual({
      ...BASE,
      id: 1,
      todo: 'Old',
      Completed: false,
    })
    expect(Object.keys(normalizeTask({ id: 1, todo: 'Old' })).sort()).toEqual(
      ['Completed', 'dueDate', 'id', 'notes', 'priority', 'subtasks', 'tags', 'todo'].sort()
    )
  })

  test('repeatFields', () => {
    expect(repeatFields('none', '2025-01-31')).toEqual({ repeat: undefined, anchorDay: undefined })
    expect(repeatFields('weekly', '2025-01-31')).toEqual({ repeat: 'weekly', anchorDay: undefined })
    expect(repeatFields('monthly', '2025-01-31')).toEqual({ repeat: 'monthly', anchorDay: 31 })
    const todayDay = Number(todayString().slice(8))
    expect(repeatFields('monthly', null)).toEqual({ repeat: 'monthly', anchorDay: todayDay })
    expect(REPEATS).toEqual(['daily', 'weekly', 'monthly'])
  })

  test('makeNextOccurrence copies the task with a new id, next date and reset subtasks', () => {
    const task = {
      id: 1,
      todo: 'Rent',
      notes: 'Pay landlord',
      priority: 'high',
      tags: ['home'],
      subtasks: [{ id: 's1', title: 'Transfer', done: true }],
      dueDate: '2025-01-31',
      repeat: 'monthly',
      anchorDay: 31,
      Completed: true,
      completedAt: 5,
      repeatSpawned: true,
    }
    const next = makeNextOccurrence(task, '2025-03-10')
    expect(next.id).not.toBe(1)
    expect(next).toEqual({
      id: next.id,
      todo: 'Rent',
      notes: 'Pay landlord',
      priority: 'high',
      tags: ['home'],
      subtasks: [{ id: 's1', title: 'Transfer', done: false }],
      dueDate: '2025-02-28',
      repeat: 'monthly',
      anchorDay: 31,
      Completed: false,
    })
    expect(next).not.toHaveProperty('completedAt')
    expect(next).not.toHaveProperty('repeatSpawned')
  })
})
