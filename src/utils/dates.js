// Pure helpers for local 'YYYY-MM-DD' date strings.
// Maths is done with Date.UTC so daylight-saving changes can never shift a day.

export function todayString(date = new Date()) {
  const y = String(date.getFullYear()).padStart(4, '0')
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function parseDate(str) {
  const [y, m, d] = String(str).split('-').map(Number)
  return { y, m, d }
}

export function formatDate(y, m, d) {
  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

// m is 1-12.
export function daysInMonth(y, m) {
  return new Date(Date.UTC(y, m, 0)).getUTCDate()
}

export function addDays(str, n) {
  const { y, m, d } = parseDate(str)
  const date = new Date(Date.UTC(y, m - 1, d + n))
  return formatDate(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate())
}

// Next month, on anchorDay or the last day of that month if it is shorter.
export function addMonthClamped(str, anchorDay) {
  const { y, m } = parseDate(str)
  const ny = m === 12 ? y + 1 : y
  const nm = m === 12 ? 1 : m + 1
  return formatDate(ny, nm, Math.min(anchorDay, daysInMonth(ny, nm)))
}

export function nextDueDate(task, today = todayString()) {
  const base = task.dueDate ?? today
  switch (task.repeat) {
    case 'daily':
      return addDays(base, 1)
    case 'weekly':
      return addDays(base, 7)
    case 'monthly':
      return addMonthClamped(base, task.anchorDay ?? parseDate(base).d)
    default:
      return null
  }
}

// Parse 'YYYY-MM-DD' by hand so the local date does not shift (new Date(str) is UTC).
export function formatDisplayDate(value) {
  const { y, m, d } = parseDate(value)
  return new Date(y, m - 1, d).toLocaleDateString()
}
