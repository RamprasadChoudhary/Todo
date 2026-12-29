import {
  STATUS_OPTIONS,
  SORT_OPTIONS,
  DEFAULT_VIEW,
  VIEW_KEY,
  matchesSearch,
  filterTodos,
  sortTodos,
  allTags,
  hasActiveFilters,
  loadView,
} from '../utils/view'

const task = (over) => ({
  id: 0,
  todo: '',
  notes: '',
  dueDate: null,
  priority: 'medium',
  tags: [],
  subtasks: [],
  Completed: false,
  ...over,
})

const ids = (list) => list.map((t) => t.id)
const ALL = { search: '', status: 'all', priority: 'all', tag: 'all' }

beforeEach(() => {
  localStorage.clear()
})

describe('constants', () => {
  test('values', () => {
    expect(STATUS_OPTIONS).toEqual(['all', 'active', 'completed', 'overdue'])
    expect(SORT_OPTIONS).toEqual(['newest', 'dueDate', 'priority', 'title'])
    expect(DEFAULT_VIEW).toEqual({ status: 'all', priority: 'all', tag: 'all', sort: 'newest' })
    expect(VIEW_KEY).toBe('todoView')
  })
})

describe('matchesSearch', () => {
  const t = task({ todo: 'Buy Milk', notes: 'From the corner SHOP', tags: ['Errands'] })

  test.each([
    ['title', 'milk'],
    ['notes', 'corner shop'],
    ['tag', 'errand'],
    ['tag with leading #', '#errands'],
    ['upper case query', 'BUY'],
    ['padded query', '   milk  '],
  ])('matches %s', (_label, q) => {
    expect(matchesSearch(t, q)).toBe(true)
  })

  test.each([[''], ['   '], [undefined]])('empty query %p matches everything', (q) => {
    expect(matchesSearch(t, q)).toBe(true)
  })

  test('no match', () => {
    expect(matchesSearch(t, 'bread')).toBe(false)
  })
})

describe('filterTodos', () => {
  const today = '2024-06-15'
  const todos = [
    task({ id: 1, todo: 'A', priority: 'high', tags: ['work'] }),
    task({ id: 2, todo: 'B', priority: 'high', tags: ['work'], Completed: true }),
    task({ id: 3, todo: 'C', priority: 'low', tags: ['work'] }),
    task({ id: 4, todo: 'D', priority: 'high', tags: ['home'] }),
    task({ id: 5, todo: 'E', priority: 'high', tags: ['work', 'home'] }),
  ]

  test('all filters at "all" keep everything', () => {
    expect(ids(filterTodos(todos, ALL, today))).toEqual([1, 2, 3, 4, 5])
  })

  test('status active + priority high + tag work combine with AND', () => {
    expect(
      ids(filterTodos(todos, { ...ALL, status: 'active', priority: 'high', tag: 'work' }, today))
    ).toEqual([1, 5])
  })

  test('search combines with the other filters', () => {
    expect(ids(filterTodos(todos, { ...ALL, search: 'work', tag: 'home' }, today))).toEqual([5])
  })

  test('completed', () => {
    expect(ids(filterTodos(todos, { ...ALL, status: 'completed' }, today))).toEqual([2])
  })

  test('tag must match exactly', () => {
    expect(ids(filterTodos(todos, { ...ALL, tag: 'wor' }, today))).toEqual([])
    expect(ids(filterTodos(todos, { ...ALL, tag: 'Work' }, today))).toEqual([])
  })

  test('overdue shows only open tasks due before today', () => {
    const list = [
      task({ id: 1, dueDate: '2024-06-14' }),
      task({ id: 2, dueDate: '2024-06-14', Completed: true }),
      task({ id: 3, dueDate: today }),
      task({ id: 4, dueDate: null }),
      task({ id: 5, dueDate: '2024-06-16' }),
    ]
    expect(ids(filterTodos(list, { ...ALL, status: 'overdue' }, today))).toEqual([1])
  })
})

describe('sortTodos', () => {
  test('dueDate puts the earliest first and tasks without a date last in saved order', () => {
    const input = [
      task({ id: 1, dueDate: null }),
      task({ id: 2, dueDate: '2024-03-01' }),
      task({ id: 3, dueDate: null }),
      task({ id: 4, dueDate: '2024-01-01' }),
      task({ id: 5, dueDate: '2024-03-01' }),
      task({ id: 6, dueDate: null }),
    ]
    const copy = [...input]
    const result = sortTodos(input, 'dueDate')
    expect(ids(result)).toEqual([4, 2, 5, 1, 3, 6])
    expect(input).toEqual(copy)
    expect(result).not.toBe(input)
  })

  test('priority orders high, medium, low and keeps ties in order', () => {
    const input = [
      task({ id: 1, priority: 'low' }),
      task({ id: 2, priority: 'high' }),
      task({ id: 3, priority: 'medium' }),
      task({ id: 4, priority: 'high' }),
    ]
    expect(ids(sortTodos(input, 'priority'))).toEqual([2, 4, 3, 1])
  })

  test('title ignores case', () => {
    const input = [
      task({ id: 1, todo: 'banana' }),
      task({ id: 2, todo: 'Apple' }),
      task({ id: 3, todo: 'apple' }),
      task({ id: 4, todo: 'Cherry' }),
    ]
    expect(ids(sortTodos(input, 'title'))).toEqual([2, 3, 1, 4])
  })

  test('newest keeps the saved order and returns a new array', () => {
    const input = [task({ id: 3 }), task({ id: 1 }), task({ id: 2 })]
    const result = sortTodos(input, 'newest')
    expect(ids(result)).toEqual([3, 1, 2])
    expect(result).not.toBe(input)
  })
})

describe('allTags', () => {
  test('unique and sorted', () => {
    expect(
      allTags([task({ tags: ['work', 'home'] }), task({ tags: ['art', 'work'] }), task({})])
    ).toEqual(['art', 'home', 'work'])
  })
})

describe('hasActiveFilters', () => {
  test('false for defaults and blank search', () => {
    expect(hasActiveFilters(DEFAULT_VIEW, '')).toBe(false)
    expect(hasActiveFilters(DEFAULT_VIEW, '   ')).toBe(false)
    expect(hasActiveFilters({ ...DEFAULT_VIEW, sort: 'title' }, '')).toBe(false)
  })

  test.each([
    [{}, 'x'],
    [{ status: 'active' }, ''],
    [{ priority: 'high' }, ''],
    [{ tag: 'work' }, ''],
  ])('true for %p with search %p', (over, search) => {
    expect(hasActiveFilters({ ...DEFAULT_VIEW, ...over }, search)).toBe(true)
  })
})

describe('loadView', () => {
  test('nothing saved gives defaults', () => {
    expect(loadView()).toEqual(DEFAULT_VIEW)
  })

  test('valid saved view is loaded', () => {
    const v = { status: 'overdue', priority: 'low', tag: 'gone', sort: 'dueDate' }
    localStorage.setItem(VIEW_KEY, JSON.stringify(v))
    expect(loadView()).toEqual(v)
  })

  test.each([
    ['malformed JSON', '{oops'],
    ['an array', '[1,2]'],
    ['a number', '5'],
    ['null', 'null'],
  ])('%s gives defaults', (_label, raw) => {
    localStorage.setItem(VIEW_KEY, raw)
    expect(loadView()).toEqual(DEFAULT_VIEW)
  })

  test('each unknown value falls back on its own', () => {
    localStorage.setItem(
      VIEW_KEY,
      JSON.stringify({ status: 'weird', priority: 'urgent', tag: '', sort: 'random' })
    )
    expect(loadView()).toEqual(DEFAULT_VIEW)

    localStorage.setItem(VIEW_KEY, JSON.stringify({ status: 'active', priority: 5, tag: 3, sort: 'title' }))
    expect(loadView()).toEqual({ ...DEFAULT_VIEW, status: 'active', sort: 'title' })
  })
})
