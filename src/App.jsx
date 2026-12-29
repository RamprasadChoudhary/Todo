import { useEffect, useRef, useState } from 'react'
import { TodoProvider } from './context'
import UndoToast from './components/UndoToast'
import AppShell from './components/AppShell'
import TodayPage from './pages/TodayPage'
import TasksPage from './pages/TasksPage'
import NotesPage from './pages/NotesPage'
import ProgressPage from './pages/ProgressPage'
import HistoryPage from './pages/HistoryPage'
import SettingsPage from './pages/SettingsPage'
import useHashRoute from './hooks/useHashRoute'
import useTheme from './hooks/useTheme'
import { NOTES_KEY, loadNotes, makeNote } from './utils/notes'
import { loadTodos, makeNextOccurrence, newId } from './utils/task'
import { VIEW_KEY, allTags, filterTodos, hasActiveFilters, loadView, sortTodos } from './utils/view'

const HISTORY_KEY = 'todoHistory'
const HISTORY_LIMIT = 100
const UNDO_MS = 5000

function loadHistory() {
  try {
    const parsed = JSON.parse(localStorage.getItem(HISTORY_KEY))
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

const isDoneTask = (t) => Boolean(t.Completed ?? t.completed)
const shouldSpawn = (t) => !isDoneTask(t) && Boolean(t.repeat) && !t.repeatSpawned

function App() {
  // Old tasks are normalized on load (medium priority, no due date) and
  // malformed storage loads an empty list instead of crashing.
  const [todos,setTodos] = useState(loadTodos)
  const [history, setHistory] = useState(loadHistory)
  const [notes, setNotes] = useState(loadNotes)
  const { route, navigate } = useHashRoute()
  const { pref: themePref, theme, setPref: setThemePref, toggle: toggleTheme } = useTheme()
  const [lastDeleted, setLastDeleted] = useState(null)
  const undoTimer = useRef(null)
  // Search text is not saved; status, priority, tag and sort are.
  const [search, setSearch] = useState('')
  const [listView, setListView] = useState(loadView)
  const [selectedIds, setSelectedIds] = useState(() => new Set())

  // Entries are built outside the state updater so StrictMode's
  // double-invoked updaters can never create duplicate entries.
  const logEvents = (action, items) => {
    const entries = items.map((todo) => ({
      id: newId(),
      todoId: todo.id,
      text: todo.todo,
      action,
      at: Date.now(),
    }))
    if (entries.length === 0) return []
    // Newest first: the last item in `items` ends up at the top.
    const newestFirst = [...entries].reverse()
    setHistory((prev) => [...newestFirst, ...prev].slice(0, HISTORY_LIMIT))
    return entries.map((e) => e.id)
  }

  const logEvent = (action, todo) => logEvents(action, [todo])[0]

  const clearHistory = () => setHistory([])

  // Notes are separate from tasks: no history entry and no Undo.
  const addNote = (text) => {
    if (!text.trim()) return
    // Built outside the updater, for the same StrictMode reason as logEvents.
    const note = makeNote(text)
    setNotes((prev) => [note, ...prev])
  }

  const deleteNote = (id) => {
    if (!window.confirm('Delete this note? This cannot be undone.')) return
    setNotes((prev) => prev.filter((note) => note.id !== id))
  }

  const addTodo = (todo) =>{
    setTodos((prev) => [{id:Date.now(), subtasks: [], ...todo}, ...prev])
  }
  const updateTodo =(id,todo) => {
    setTodos((prev) => prev.map((prevTodo) => (prevTodo.id
    === id ? todo : prevTodo)))
  }

  // Side effects (history entry, timer) stay outside the state updaters,
  // for the same StrictMode reason as logEvent.
  const deleteTodo = (id) => {
    const index = todos.findIndex((todo) => todo.id === id)
    if (index === -1) return
    const item = todos[index]
    const historyId = logEvent('deleted', item)
    setTodos((prev) => prev.filter((todo) => todo.id !== id))
    // Only the most recent delete can be undone; an earlier one becomes final.
    clearTimeout(undoTimer.current)
    setLastDeleted({ todo: item, index, historyId })
    undoTimer.current = setTimeout(() => setLastDeleted(null), UNDO_MS)
  }

  const undoDelete = () => {
    if (!lastDeleted) return
    const { todo, index, historyId } = lastDeleted
    clearTimeout(undoTimer.current)
    setTodos((prev) => {
      if (prev.some((t) => t.id === todo.id)) return prev
      const at = Math.min(index, prev.length)
      return [...prev.slice(0, at), todo, ...prev.slice(at)]
    })
    setHistory((prev) => prev.filter((e) => e.id !== historyId))
    setLastDeleted(null)
  }

  const toggleComplete = (id) =>{
    const item = todos.find((todo) => todo.id === id)
    if (!item) return
    const wasDone = isDoneTask(item)
    if (!wasDone) logEvent('completed', item)
    // The next occurrence and timestamp are built outside the updater, for the
    // same StrictMode reason as logEvent: a double-run updater adds no copy.
    const spawn = shouldSpawn(item)
    const next = spawn ? makeNextOccurrence(item) : null
    const completedAt = Date.now()
    setTodos((prev) => {
      if (spawn && prev.some((t) => t.id === next.id)) return prev
      const updated = prev.map((prevTodo) => {
        if (prevTodo.id !== id) return prevTodo
        // Move older data saved under lowercase `completed` to `Completed`.
        const rest = { ...prevTodo }
        delete rest.completed
        if (wasDone) {
          // Unticking keeps repeatSpawned so a re-tick makes no second copy.
          delete rest.completedAt
          return { ...rest, Completed: false }
        }
        return { ...rest, Completed: true, completedAt, ...(spawn ? { repeatSpawned: true } : {}) }
      })
      return next ? [next, ...updated] : updated
    })
  }

  const shown = sortTodos(filterTodos(todos, { search, ...listView }), listView.sort)
  const selectedShown = shown.filter((t) => selectedIds.has(t.id))
  const clearSelection = () => setSelectedIds(new Set())

  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleSelectAll = () => {
    const allShownSelected = shown.length > 0 && shown.every((t) => selectedIds.has(t.id))
    setSelectedIds(allShownSelected ? new Set() : new Set(shown.map((t) => t.id)))
  }

  // Bulk actions use only selected tasks that are shown, never ones hidden by a filter.
  const completeSelected = () => {
    const items = selectedShown
    if (items.length === 0) return
    const ids = new Set(items.map((t) => t.id))
    const openIds = new Set(items.filter((t) => !isDoneTask(t)).map((t) => t.id))
    logEvents('completed', items.filter((t) => !isDoneTask(t)))
    // Built before setTodos so double-run updaters cannot add extra copies.
    const spawnIds = new Set(items.filter(shouldSpawn).map((t) => t.id))
    const nextItems = items.filter(shouldSpawn).map((t) => makeNextOccurrence(t))
    const completedAt = Date.now()
    setTodos((prev) => {
      const updated = prev.map((prevTodo) => {
        if (!ids.has(prevTodo.id)) return prevTodo
        const rest = { ...prevTodo }
        delete rest.completed
        if (!openIds.has(prevTodo.id)) return { ...rest, Completed: true }
        return {
          ...rest,
          Completed: true,
          completedAt,
          ...(spawnIds.has(prevTodo.id) ? { repeatSpawned: true } : {}),
        }
      })
      return [...nextItems, ...updated]
    })
    clearSelection()
  }

  // Import replaces every task. History stays; a pending Undo is dropped.
  const importTodos = (list) => {
    setTodos(list)
    clearSelection()
    clearTimeout(undoTimer.current)
    setLastDeleted(null)
  }

  const deleteSelected = () => {
    const items = selectedShown
    const n = items.length
    if (n === 0) return
    if (n === 1) {
      deleteTodo(items[0].id)
      clearSelection()
      return
    }
    if (!window.confirm(`Delete ${n} tasks? This cannot be undone.`)) return
    const ids = new Set(items.map((t) => t.id))
    logEvents('deleted', items)
    setTodos((prev) => prev.filter((todo) => !ids.has(todo.id)))
    // A pending single delete becomes final.
    clearTimeout(undoTimer.current)
    setLastDeleted(null)
    clearSelection()
  }

  const clearFilters = () => {
    setSearch('')
    setListView((prev) => ({ ...prev, status: 'all', priority: 'all', tag: 'all' }))
  }

  useEffect(() => () => clearTimeout(undoTimer.current), [])
  useEffect(() => {
    localStorage.setItem(VIEW_KEY, JSON.stringify(listView))
  }, [listView])
  useEffect(() => {
    localStorage.setItem("todos",JSON.stringify(todos))
  },[todos])
  useEffect(() => {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history))
  }, [history])
  useEffect(() => {
    localStorage.setItem(NOTES_KEY, JSON.stringify(notes))
  }, [notes])


  const openCount = todos.filter((t) => !t.Completed).length

  let page
  switch (route) {
    case 'tasks':
      page = (
        <TasksPage
          shown={shown}
          openCount={openCount}
          search={search}
          onSearch={setSearch}
          listView={listView}
          onChangeView={setListView}
          tags={allTags(todos)}
          onClearFilters={clearFilters}
          canClearFilters={hasActiveFilters(listView, search)}
          selectedIds={selectedIds}
          selectedCount={selectedShown.length}
          onToggleSelect={toggleSelect}
          onToggleSelectAll={toggleSelectAll}
          onCompleteSelected={completeSelected}
          onDeleteSelected={deleteSelected}
        />
      )
      break
    case 'notes':
      page = <NotesPage notes={notes} onAdd={addNote} onDelete={deleteNote} />
      break
    case 'progress':
      page = <ProgressPage />
      break
    case 'history':
      page = <HistoryPage history={history} onClear={clearHistory} />
      break
    case 'settings':
      page = <SettingsPage themePref={themePref} onThemeChange={setThemePref} onImport={importTodos} />
      break
    default:
      page = <TodayPage navigate={navigate} />
  }

  return (
    <TodoProvider value={{todos,addTodo,updateTodo,
    deleteTodo,toggleComplete}}>
      <AppShell route={route} navigate={navigate} theme={theme} onToggleTheme={toggleTheme}>
        {page}
      </AppShell>
      {lastDeleted && (
        <UndoToast title={lastDeleted.todo.todo} onUndo={undoDelete}/>
      )}
    </TodoProvider>
  )
}

export default App
