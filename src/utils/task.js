import { formatDisplayDate, nextDueDate,parseDate, todayString } from './dates'

export const PRIORITIES = ['low', 'medium', 'high']
export const DEFAULT_PRIORITY = 'medium'
export const REPEATS = ['daily', 'weekly', 'monthly']

const TODOS_KEY = 'todos'

// Local date as 'YYYY-MM-DD'. toISOString is not used because it returns UTC.
// Defined in dates.js and re-exported here for existing callers.
export { todayString }

export function isValidDateString(v) {
  return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)
}

export function normalizeTask(raw) {
  // eslint-disable-next-line no-unused-vars
  const { completed, ...rest } = raw
  // Optional repeat fields are only kept when valid, so old tasks load unchanged.
  delete rest.repeat
  delete rest.anchorDay
  delete rest.completedAt
  delete rest.repeatSpawned
  const done = Boolean(raw.Completed ?? raw.completed)
  const extra = {}
  if (REPEATS.includes(raw.repeat)) extra.repeat = raw.repeat
  if (
    Number.isInteger(raw.anchorDay) &&
    raw.anchorDay >= 1 &&
    raw.anchorDay <= 31 &&
    raw.repeat === 'monthly'
  ) {
    extra.anchorDay = raw.anchorDay
  }
  if (typeof raw.completedAt === 'number' && Number.isFinite(raw.completedAt) && done) {
    extra.completedAt = raw.completedAt
  }
  if (raw.repeatSpawned === true) extra.repeatSpawned = true
  return {
    ...rest,
    ...extra,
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
    subtasks: normalizeSubtasks(raw.subtasks),
    Completed: done,
  }
}

// Repeat fields for a form submit. Undefined keys are dropped by JSON.stringify.
export function repeatFields(repeat, dueDate) {
  if (!REPEATS.includes(repeat)) return { repeat: undefined, anchorDay: undefined }
  return {
    repeat,
    anchorDay: repeat === 'monthly' ? parseDate(dueDate ?? todayString()).d : undefined,
  }
}

// The next open copy of a repeating task.
export function makeNextOccurrence(task, today = todayString()) {
  const next = {
    id: newId(),
    todo: task.todo,
    notes: typeof task.notes === 'string' ? task.notes : '',
    dueDate: nextDueDate(task, today),
    priority: task.priority,
    tags: Array.isArray(task.tags) ? [...task.tags] : [],
    subtasks: Array.isArray(task.subtasks)
      ? task.subtasks.map((s) => ({ ...s, done: false }))
      : [],
    repeat: task.repeat,
    Completed: false,
  }
  if (task.anchorDay !== undefined) next.anchorDay = task.anchorDay
  return next
}

function normalizeSubtasks(value) {
  if (!Array.isArray(value)) return []
  return value
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => item !== null && typeof item === 'object' && !Array.isArray(item))
    .map(({ item, index }) => ({
      id: typeof item.id === 'string' || typeof item.id === 'number' ? item.id : `sub-${index}`,
      title: typeof item.title === 'string' ? item.title.trim() : '',
      done: Boolean(item.done),
    }))
    .filter((s) => s.title !== '')
}

export function subtaskProgress(task) {
  const subtasks = Array.isArray(task?.subtasks) ? task.subtasks : []
  return { done: subtasks.filter((s) => s && s.done).length, total: subtasks.length }
}

// Plain text for the clipboard: title, due date as the card shows it, and open subtasks.
export function taskToText(task) {
  const subtasks = Array.isArray(task?.subtasks) ? task.subtasks : []
  const open = subtasks.filter((s) => s && !s.done)
  const lines = [task.todo]
  if (task.dueDate) lines.push(`Due ${formatDisplayDate(task.dueDate)}`)
  if (open.length > 0) lines.push('Open subtasks:', ...open.map((s) => `- ${s.title}`))
  return lines.join('\n')
}

export function newId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`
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
