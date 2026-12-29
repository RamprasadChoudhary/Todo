export const PRIORITIES = ['low', 'medium', 'high']
export const DEFAULT_PRIORITY = 'medium'

const TODOS_KEY = 'todos'

// Local date as 'YYYY-MM-DD'. toISOString is not used because it returns UTC.
export function todayString(date = new Date()) {
  const y = String(date.getFullYear()).padStart(4, '0')
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function isValidDateString(v) {
  return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)
}

export function normalizeTask(raw) {
  // eslint-disable-next-line no-unused-vars
  const { completed, ...rest } = raw
  return {
    ...rest,
    todo: typeof raw.todo === 'string' ? raw.todo : String(raw.todo ?? ''),
    notes: typeof raw.notes === 'string' ? raw.notes : '',
    dueDate: isValidDateString(raw.dueDate) ? raw.dueDate : null,
    priority: PRIORITIES.includes(raw.priority) ? raw.priority : DEFAULT_PRIORITY,
    tags: Array.isArray(raw.tags)
      ? [
          ...new Set(
            raw.tags
              .filter((t) => typeof t === 'string')
              .map((t) => t.trim())
              .filter(Boolean)
          ),
        ]
      : [],
    Completed: Boolean(raw.Completed ?? raw.completed),
  }
}

export function loadTodos() {
  try {
    const parsed = JSON.parse(localStorage.getItem(TODOS_KEY))
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((item) => item !== null && typeof item === 'object' && !Array.isArray(item))
      .map(normalizeTask)
  } catch {
    return []
  }
}

export function parseTags(text) {
  return [
    ...new Set(
      String(text ?? '')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
    ),
  ]
}

export function formatTags(tags) {
  return tags.join(', ')
}

export function isOverdue(task, today = todayString()) {
  return !task.Completed && Boolean(task.dueDate) && task.dueDate < today
}
