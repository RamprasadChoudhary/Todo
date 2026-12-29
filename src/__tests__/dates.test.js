import {
  addDays,
  addMonthClamped,
  daysInMonth,
  formatDate,
  formatDisplayDate,
  nextDueDate,
  parseDate,
} from '../utils/dates'

describe('basic helpers', () => {
  test('parseDate and formatDate round-trip', () => {
    expect(parseDate('2025-03-08')).toEqual({ y: 2025, m: 3, d: 8 })
    expect(formatDate(2025, 3, 8)).toBe('2025-03-08')
  })

  test('daysInMonth knows leap years', () => {
    expect(daysInMonth(2024, 2)).toBe(29)
    expect(daysInMonth(2025, 2)).toBe(28)
    expect(daysInMonth(2025, 4)).toBe(30)
    expect(daysInMonth(2025, 12)).toBe(31)
  })

  test('formatDisplayDate uses the local date', () => {
    expect(formatDisplayDate('2025-03-08')).toBe(new Date(2025, 2, 8).toLocaleDateString())
  })
})

describe('monthly repeat', () => {
  const monthly = (dueDate, anchorDay) => nextDueDate({ repeat: 'monthly', dueDate, anchorDay })

  test('the 31st clamps to shorter months and comes back', () => {
    expect(monthly('2025-01-31', 31)).toBe('2025-02-28')
    expect(monthly('2025-02-28', 31)).toBe('2025-03-31')
    expect(monthly('2024-01-31', 31)).toBe('2024-02-29')
    expect(monthly('2025-04-30', 31)).toBe('2025-05-31')
    expect(monthly('2025-12-31', 31)).toBe('2026-01-31')
  })

  test('anchor 30', () => {
    expect(monthly('2025-01-30', 30)).toBe('2025-02-28')
    expect(monthly('2025-02-28', 30)).toBe('2025-03-30')
  })

  test('with no anchorDay the day of the due date is used', () => {
    expect(monthly('2025-01-31')).toBe('2025-02-28')
    expect(monthly('2025-03-15')).toBe('2025-04-15')
  })

  test('addMonthClamped', () => {
    expect(addMonthClamped('2025-01-31', 31)).toBe('2025-02-28')
  })
})

describe('daily and weekly repeat', () => {
  test('cross month, year, leap-day and DST edges', () => {
    expect(addDays('2024-12-31', 1)).toBe('2025-01-01')
    expect(nextDueDate({ repeat: 'daily', dueDate: '2024-12-31' })).toBe('2025-01-01')
    expect(nextDueDate({ repeat: 'daily', dueDate: '2024-02-28' })).toBe('2024-02-29')
    expect(nextDueDate({ repeat: 'weekly', dueDate: '2025-03-08' })).toBe('2025-03-15')
    expect(nextDueDate({ repeat: 'weekly', dueDate: '2025-10-28' })).toBe('2025-11-04')
    expect(addDays('2025-01-01', -1)).toBe('2024-12-31')
  })

  test('a task with no due date counts from the today passed in', () => {
    expect(nextDueDate({ repeat: 'daily', dueDate: null }, '2025-06-30')).toBe('2025-07-01')
    expect(nextDueDate({ repeat: 'weekly' }, '2025-06-30')).toBe('2025-07-07')
    expect(nextDueDate({ repeat: 'monthly', dueDate: null }, '2025-01-31')).toBe('2025-02-28')
  })
})
