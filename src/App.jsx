import { useEffect, useRef, useState } from 'react'
import { TodoProvider } from './context'
import TodoForm from './components/TodoForm'
import TodoItem from './components/TodoItem'
import HistoryList from './components/HistoryList'
import UndoToast from './components/UndoToast'
import FilterBar from './components/FilterBar'
import BulkBar from './components/BulkBar'
import { loadTodos, newId } from './utils/task'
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

const TABS = [
  { id: 'todos', label: 'Todos' },
  { id: 'history', label: 'History' },
]

function App() {
  // Old tasks are normalized on load (medium priority, no due date) and
  // malformed storage loads an empty list instead of crashing.
  const [todos,setTodos] = useState(loadTodos)
  const [history, setHistory] = useState(loadHistory)
  const [view, setView] = useState('todos')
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
    const wasDone = Boolean(item.Completed ?? item.completed)
    if (!wasDone) logEvent('completed', item)
    setTodos((prev) => prev.map((prevTodo) => {
      if (prevTodo.id !== id) return prevTodo
      // Move older data saved under lowercase `completed` to `Completed`.
      const rest = { ...prevTodo }
      delete rest.completed
      return { ...rest, Completed: !wasDone }
    }))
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
    logEvents('completed', items.filter((t) => !(t.Completed ?? t.completed)))
    setTodos((prev) => prev.map((prevTodo) => {
      if (!ids.has(prevTodo.id)) return prevTodo
      const rest = { ...prevTodo }
      delete rest.completed
      return { ...rest, Completed: true }
    }))
    clearSelection()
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


  const openCount = todos.filter((t) => !t.Completed).length

  return (
    <TodoProvider value={{todos,addTodo,updateTodo,
    deleteTodo,toggleComplete}}>
      <div className="bg-[#172842] min-h-screen py-8">
                <div className="w-full max-w-5xl mx-auto shadow-md rounded-lg px-4 py-3 text-white">
                    <h1 className="text-2xl font-bold text-center mb-6 mt-2">Manage Your Todos</h1>
                    <div className="flex justify-center gap-2 mb-6">
                        {TABS.map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            aria-pressed={view === tab.id}
                            onClick={() => setView(tab.id)}
                            className={`px-4 py-1.5 rounded-lg text-sm font-medium border duration-200 ${
                              view === tab.id
                                ? 'bg-white text-[#172842] border-white'
                                : 'bg-transparent text-white border-white/30 hover:bg-white/10'
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                    </div>
                    {view === 'todos' ? (
                      <>
                        <div className="mb-6">
                            <TodoForm/>
                        </div>
                        {todos.length === 0 ? (
                          <>
                            <p className="text-center text-white/80">No todos yet</p>
                            <p className="text-center text-white/60 text-sm">Add your first task above.</p>
                          </>
                        ) : (
                          <>
                            <p aria-live="polite" className="text-center mb-4">
                              {openCount} {openCount === 1 ? 'task' : 'tasks'} left
                            </p>
                            <FilterBar
                              search={search}
                              onSearch={setSearch}
                              view={listView}
                              onChange={setListView}
                              tags={allTags(todos)}
                              onClear={clearFilters}
                              canClear={hasActiveFilters(listView, search)}
                            />
                            {shown.length > 0 && (
                              <BulkBar
                                shownCount={shown.length}
                                selectedCount={selectedShown.length}
                                onToggleAll={toggleSelectAll}
                                onComplete={completeSelected}
                                onDelete={deleteSelected}
                              />
                            )}
                            {shown.length === 0 ? (
                              <div className="text-center">
                                <p className="text-white/80 mb-2">No tasks match your search or filters.</p>
                                <button
                                  type="button"
                                  onClick={clearFilters}
                                  className="rounded-lg px-3 py-1.5 bg-gray-500 text-white"
                                >
                                  Clear all filters
                                </button>
                              </div>
                            ) : (
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                  {shown.map((todo) => (
                                    <TodoItem
                                      key={todo.id}
                                      todo={todo}
                                      selected={selectedIds.has(todo.id)}
                                      onSelect={toggleSelect}
                                    />
                                  ))}
                              </div>
                            )}
                          </>
                        )}
                      </>
                    ) : (
                      <HistoryList history={history} onClear={clearHistory}/>
                    )}
                    {lastDeleted && (
                      <UndoToast title={lastDeleted.todo.todo} onUndo={undoDelete}/>
                    )}
                </div>
            </div>
    </TodoProvider>
  )
}

export default App
