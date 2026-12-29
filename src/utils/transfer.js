import { todayString } from './dates'
import { newId, normalizeTask } from './task'
import { fieldErrors, importedTaskSchema } from './taskSchema'

export const EXPORT_VERSION = 1
export const MAX_IMPORT_BYTES = 5_000_000
const MAX_IMPORT_ERRORS = 10
const MAX_LABEL_LENGTH = 40

export function buildExport(todos, now = new Date()) {
  return JSON.stringify(
    { app: 'todo', version: EXPORT_VERSION, exportedAt: now.toISOString(), todos },
    null,
    2
  )
}

export function exportFileName(now = new Date()) {
  return `todos-${todayString(now)}.json`
}

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)

function taskLabel(item, number) {
  const title = typeof item.todo === 'string' ? item.todo.trim() : ''
  if (title === '') return `Task ${number}`
  const short = title.length > MAX_LABEL_LENGTH ? `${title.slice(0, MAX_LABEL_LENGTH)}…` : title
  return `Task ${number} "${short}"`
}

// One message per wrong field of one task in the file.
function taskMessages(item, index) {
  const number = index + 1
  const noTitle = `Task ${number} has no title.`
  if (!isPlainObject(item)) return [noTitle]

  const result = importedTaskSchema.safeParse(item)
  if (result.success) return []
  return Object.entries(fieldErrors(result.error)).map(([field, message]) => {
    if (field !== 'todo') return `${taskLabel(item, number)}: ${message}`
    const isMissing = typeof item.todo === 'string' || item.todo === null || item.todo === undefined
    return isMissing ? noTitle : `Task ${number}: Title must be text.`
  })
}

function formatMessages(messages) {
  const lines = messages.slice(0, MAX_IMPORT_ERRORS)
  const hidden = messages.length - lines.length
  if (hidden > 0) lines.push(`And ${hidden} more ${hidden === 1 ? 'problem' : 'problems'}.`)
  return lines.join('\n')
}

// Never throws. Every check runs before anything is returned, so a broken
// file can never produce a partial list.
export function parseImport(text) {
  let data
  try {
    data = JSON.parse(text)
  } catch {
    return { ok: false, error: 'This file is not valid JSON.' }
  }

  let list
  if (Array.isArray(data)) {
    list = data
  } else if (isPlainObject(data) && Array.isArray(data.todos)) {
    if (typeof data.version === 'number' && data.version > EXPORT_VERSION) {
      return { ok: false, error: 'This file was made by a newer version of the app.' }
    }
    list = data.todos
  } else {
    return { ok: false, error: 'This file does not contain a task list.' }
  }

  if (list.length === 0) return { ok: false, error: 'This file has no tasks.' }

  const messages = list.flatMap(taskMessages)
  if (messages.length > 0) return { ok: false, error: formatMessages(messages) }

  // The original items are used, not zod's output, because zod drops unknown
  // fields that the app keeps and normalizeTask supplies the defaults.
  const seen = new Set()
  const todos = list.map((item) => {
    const task = normalizeTask(item)
    const validId = typeof task.id === 'string' || typeof task.id === 'number'
    if (!validId || seen.has(task.id)) task.id = newId()
    seen.add(task.id)
    return task
  })
  return { ok: true, todos }
}
