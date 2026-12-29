import { addDays, todayString } from './dates'
import { PRIORITIES } from './task'

const isDone = (t) => Boolean(t.Completed)

function sortGroup(items) {
  return items
    .map((todo, index) => ({ todo, index }))
    .sort((a, b) => {
      if (a.todo.dueDate !== b.todo.dueDate) return a.todo.dueDate < b.todo.dueDate ? -1 : 1
      const byPriority = PRIORITIES.indexOf(b.todo.priority) - PRIORITIES.indexOf(a.todo.priority)
      return byPriority || a.index - b.index
    })
    .map(({ todo }) => todo)
}

export function groupToday(todos, today = todayString()) {
  const weekEnd = addDays(today, 7)
  const open = todos.filter((t) => !isDone(t) && typeof t.dueDate === 'string' && t.dueDate)
  return {
    overdue: sortGroup(open.filter((t) => t.dueDate < today)),
    dueToday: sortGroup(open.filter((t) => t.dueDate === today)),
    upcoming: sortGroup(open.filter((t) => t.dueDate > today && t.dueDate <= weekEnd)),
  }
}

export function completedByDay(todos, now = new Date()) {
  const today = todayString(now)
  const days = []
  for (let i = 6; i >= 0; i--) days.push({ date: addDays(today, -i), count: 0 })
  const byDate = new Map(days.map((d) => [d.date, d]))
  for (const t of todos) {
    if (!isDone(t) || typeof t.completedAt !== 'number') continue
    const day = byDate.get(todayString(new Date(t.completedAt)))
    if (day) day.count += 1
  }
  return days
}

export function completionRate(todos) {
  const total = todos.length
  const completed = todos.filter(isDone).length
  return { completed, total, percent: total === 0 ? 0 : Math.round((completed / total) * 100) }
}

export function openByPriority(todos) {
  const counts = { high: 0, medium: 0, low: 0 }
  for (const t of todos) {
    if (!isDone(t) && t.priority in counts) counts[t.priority] += 1
  }
  return counts
}
