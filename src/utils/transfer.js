import { todayString } from './dates'
import { newId, normalizeTask } from './task'

export const EXPORT_VERSION = 1
export const MAX_IMPORT_BYTES = 5_000_000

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

  for (let i = 0; i < list.length; i++) {
    const item = list[i]
    if (!isPlainObject(item) || typeof item.todo !== 'string' || item.todo.trim() === '') {
      return { ok: false, error: `Task ${i + 1} has no title.` }
    }
  }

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
