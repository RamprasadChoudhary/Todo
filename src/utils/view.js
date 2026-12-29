import { PRIORITIES, isOverdue, todayString } from './task'

export const STATUS_OPTIONS = ['all', 'active', 'completed', 'overdue']
export const SORT_OPTIONS = ['newest', 'dueDate', 'priority', 'title']
export const DEFAULT_VIEW = { status: 'all', priority: 'all', tag: 'all', sort: 'newest' }
export const VIEW_KEY = 'todoView'

const tagsOf = (task) => (Array.isArray(task.tags) ? task.tags : [])

export function matchesSearch(task, query) {
  const q = String(query ?? '').trim().toLowerCase().replace(/^#/, '')
  if (!q) return true
  const fields = [task.todo, task.notes, ...tagsOf(task)]
  return fields.some((f) => typeof f === 'string' && f.toLowerCase().includes(q))
}

export function filterTodos(todos, { search = '', status = 'all', priority = 'all', tag = 'all' } = {}, today = todayString()) {
  return todos.filter((t) => {
    if (!matchesSearch(t, search)) return false
    if (status === 'active' && t.Completed) return false
    if (status === 'completed' && !t.Completed) return false
    if (status === 'overdue' && !isOverdue(t, today)) return false
    if (priority !== 'all' && t.priority !== priority) return false
    if (tag !== 'all' && !tagsOf(t).includes(tag)) return false
    return true
  })
}

function compareBy(sort) {
  switch (sort) {
    case 'dueDate':
      return (a, b) => {
        if (a.dueDate === b.dueDate) return 0
        if (!a.dueDate) return 1
        if (!b.dueDate) return -1
        return a.dueDate < b.dueDate ? -1 : 1
      }
    case 'priority':
      return (a, b) => PRIORITIES.indexOf(b.priority) - PRIORITIES.indexOf(a.priority)
    case 'title':
      return (a, b) => String(a.todo).localeCompare(String(b.todo), undefined, { sensitivity: 'base' })
    default:
      return () => 0
  }
}

export function sortTodos(todos, sort) {
  const compare = compareBy(sort)
  return todos
    .map((todo, index) => ({ todo, index }))
    .sort((a, b) => compare(a.todo, b.todo) || a.index - b.index)
    .map(({ todo }) => todo)
}

export function allTags(todos) {
  return [...new Set(todos.flatMap(tagsOf))].sort((a, b) => a.localeCompare(b))
}

export function hasActiveFilters(view, search) {
  return (
    String(search ?? '').trim() !== '' ||
    view.status !== 'all' ||
    view.priority !== 'all' ||
    view.tag !== 'all'
  )
}

export function loadView() {
  try {
    const parsed = JSON.parse(localStorage.getItem(VIEW_KEY))
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return DEFAULT_VIEW
    return {
      status: STATUS_OPTIONS.includes(parsed.status) ? parsed.status : DEFAULT_VIEW.status,
      priority:
        parsed.priority === 'all' || PRIORITIES.includes(parsed.priority)
          ? parsed.priority
          : DEFAULT_VIEW.priority,
      tag: typeof parsed.tag === 'string' && parsed.tag !== '' ? parsed.tag : DEFAULT_VIEW.tag,
      sort: SORT_OPTIONS.includes(parsed.sort) ? parsed.sort : DEFAULT_VIEW.sort,
    }
  } catch {
    return DEFAULT_VIEW
  }
}
