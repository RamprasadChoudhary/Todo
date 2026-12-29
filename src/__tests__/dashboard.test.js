import { completedByDay, completionRate, groupToday, openByPriority } from '../utils/dashboard'

const t = (id, dueDate, extra = {}) => ({ id, todo: `T${id}`, dueDate, priority: 'medium', Completed: false, ...extra })
const ids = (list) => list.map((x) => x.id)

describe('groupToday', () => {
  test('splits open dated tasks into overdue, today and the next 7 days', () => {
    const todos = [
      t(1, '2024-06-14'),
      t(2, '2024-06-15'),
      t(3, '2024-06-16'),
      t(4, '2024-06-22'),
      t(5, '2024-06-23'),
      t(6, null),
      t(7, '2024-06-15', { Completed: true }),
      t(8, '2024-06-10', { Completed: true }),
    ]
    const g = groupToday(todos, '2024-06-15')
    expect(ids(g.overdue)).toEqual([1])
    expect(ids(g.dueToday)).toEqual([2])
    expect(ids(g.upcoming)).toEqual([3, 4])
  })

  test('sorts by date, then high to low priority, then original order', () => {
    const todos = [
      t(1, '2024-06-18', { priority: 'low' }),
      t(2, '2024-06-17', { priority: 'low' }),
      t(3, '2024-06-17', { priority: 'high' }),
      t(4, '2024-06-17', { priority: 'medium' }),
      t(5, '2024-06-17', { priority: 'high' }),
    ]
    expect(ids(groupToday(todos, '2024-06-15').upcoming)).toEqual([3, 5, 4, 2, 1])
  })

  test('at a month end the next 7 days includes 07-05 but not 07-06', () => {
    const g = groupToday([t(1, '2024-07-05'), t(2, '2024-07-06'), t(3, '2024-06-29')], '2024-06-28')
    expect(ids(g.upcoming)).toEqual([3, 1])
  })
})

describe('completedByDay', () => {
  const now = new Date(2024, 5, 15, 12, 0)
  const at = (y, m, d, h = 9) => new Date(y, m - 1, d, h).getTime()

  test('counts completions per local day for the last 7 days, oldest first', () => {
    const todos = [
      t(1, null, { Completed: true, completedAt: at(2024, 6, 15, 0) }),
      t(2, null, { Completed: true, completedAt: at(2024, 6, 15, 23) }),
      t(3, null, { Completed: true, completedAt: at(2024, 6, 9) }),
      t(4, null, { Completed: true, completedAt: at(2024, 6, 8) }),
      t(5, null, { Completed: true }),
      t(6, null, { Completed: false, completedAt: at(2024, 6, 14) }),
      t(7, null, { Completed: true, completedAt: at(2024, 6, 12) }),
    ]
    expect(completedByDay(todos, now)).toEqual([
      { date: '2024-06-09', count: 1 },
      { date: '2024-06-10', count: 0 },
      { date: '2024-06-11', count: 0 },
      { date: '2024-06-12', count: 1 },
      { date: '2024-06-13', count: 0 },
      { date: '2024-06-14', count: 0 },
      { date: '2024-06-15', count: 2 },
    ])
  })
})

describe('completionRate and openByPriority', () => {
  test('completionRate is 0% for an empty list and rounds', () => {
    expect(completionRate([])).toEqual({ completed: 0, total: 0, percent: 0 })
    expect(completionRate([t(1), t(2, null, { Completed: true }), t(3)])).toEqual({
      completed: 1,
      total: 3,
      percent: 33,
    })
  })

  test('openByPriority counts only open tasks', () => {
    const todos = [
      t(1, null, { priority: 'high' }),
      t(2, null, { priority: 'high', Completed: true }),
      t(3, null, { priority: 'low' }),
      t(4, null, { priority: 'medium' }),
      t(5, null, { priority: 'medium' }),
    ]
    expect(openByPriority(todos)).toEqual({ high: 1, medium: 2, low: 1 })
  })
})
