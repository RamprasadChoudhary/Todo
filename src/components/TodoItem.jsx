import { useState } from "react";
import { useTodo } from "../context";
import { isOverdue, newId, subtaskProgress } from "../utils/task";
import TodoForm from "./TodoForm";

const PRIORITY_STYLES = {
    low: { label: "Low", className: "bg-gray-200 text-gray-800" },
    medium: { label: "Medium", className: "bg-amber-200 text-amber-900" },
    high: { label: "High", className: "bg-red-200 text-red-900" },
};

// Parse 'YYYY-MM-DD' by hand so the local date does not shift (new Date(str) is UTC).
function formatDueDate(value) {
    const [y, m, d] = value.split("-").map(Number)
    return new Date(y, m - 1, d).toLocaleDateString()
}

function TodoItem({ todo, selected = false, onSelect }) {
    const [isTodoEditable,setIsTodoEditable]=useState(false)
    const [newSubtask, setNewSubtask] = useState("")
    const {updateTodo,deleteTodo,toggleComplete}  = useTodo()
    const isDone = Boolean(todo.Completed ?? todo.completed)
    const overdue = isOverdue(todo)
    const priority = PRIORITY_STYLES[todo.priority] ?? PRIORITY_STYLES.medium
    const tags = Array.isArray(todo.tags) ? todo.tags : []
    const subtasks = Array.isArray(todo.subtasks) ? todo.subtasks : []
    const progress = subtaskProgress({ subtasks })

    const toggleCompleted = () =>{
        toggleComplete(todo.id)
    }

    // Subtasks stay editable when the parent is done; only the edit button is locked.
    const saveSubtasks = (next) => updateTodo(todo.id, { ...todo, subtasks: next })
    const toggleSubtask = (id) =>
        saveSubtasks(subtasks.map((s) => (s.id === id ? { ...s, done: !s.done } : s)))
    const deleteSubtask = (id) => saveSubtasks(subtasks.filter((s) => s.id !== id))
    const addSubtask = (e) => {
        e.preventDefault()
        const trimmed = newSubtask.trim()
        if (!trimmed) return
        saveSubtasks([...subtasks, { id: newId(), title: trimmed, done: false }])
        setNewSubtask("")
    }
    return (
        <article
            className={`flex flex-wrap items-start gap-2 p-4 min-h-[7rem] rounded-xl shadow-md duration-300 text-black ${
                overdue ? "border-2 border-red-600" : "border border-black/10"
            } ${isDone ? "bg-[#c6e9a7]" : "bg-[#ccbed7]"}`}
        >
            {isTodoEditable ? (
                <TodoForm
                    initialTask={todo}
                    submitLabel="Save"
                    onSubmit={(fields) => {
                        updateTodo(todo.id, { ...todo, ...fields })
                        setIsTodoEditable(false)
                    }}
                    onCancel={() => setIsTodoEditable(false)}
                />
            ) : (
                <>
                    {onSelect && (
                        <input
                            type="checkbox"
                            aria-label={`Select "${todo.todo}"`}
                            className="cursor-pointer mt-2"
                            checked={selected}
                            onChange={() => onSelect(todo.id)}
                        />
                    )}
                    <input
                        type="checkbox"
                        aria-label="Mark complete"
                        className="cursor-pointer mt-2"
                        checked={isDone}
                        onChange={toggleCompleted}
                    />
                    <input
                        type="text"
                        aria-label="Task title"
                        className={`flex-1 min-w-0 border outline-none bg-transparent rounded-lg py-1 border-transparent ${
                            isDone ? "line-through" : ""
                        }`}
                        value={todo.todo}
                        readOnly
                    />
                    {/* Edit Button */}
                    <button
                        className="ml-auto inline-flex w-8 h-8 rounded-lg text-sm border border-black/10 justify-center items-center bg-gray-50 hover:bg-gray-100 shrink-0 disabled:opacity-50"
                        onClick={() => {
                            if (isDone) return;
                            setIsTodoEditable(true);
                        }}
                        disabled={isDone}
                    >
                        ✏️
                    </button>
                    {/* Delete Todo Button */}
                    <button
                        className="inline-flex w-8 h-8 rounded-lg text-sm border border-black/10 justify-center items-center bg-gray-50 hover:bg-gray-100 shrink-0"
                        onClick={() => deleteTodo(todo.id)}
                    >
                        ❌
                    </button>
                    <div className="w-full flex flex-wrap items-center gap-2 text-sm">
                        <span className={`rounded px-2 py-0.5 ${priority.className}`}>
                            {priority.label}
                        </span>
                        {todo.dueDate && (
                            <span>Due {formatDueDate(todo.dueDate)}</span>
                        )}
                        {overdue && (
                            <span className="rounded px-2 py-0.5 bg-red-600 text-white">Overdue</span>
                        )}
                        {tags.map((tag) => (
                            <span key={tag} className="rounded-full px-2 py-0.5 bg-white/60 text-xs">
                                #{tag}
                            </span>
                        ))}
                    </div>
                    {todo.notes && (
                        <p className="w-full whitespace-pre-wrap text-sm">{todo.notes}</p>
                    )}
                    {subtasks.length > 0 && (
                        <div className="w-full text-sm">
                            <span>{`${progress.done} of ${progress.total} done`}</span>
                            <ul aria-label="Subtasks" className="mt-1 flex flex-col gap-1">
                                {subtasks.map((s) => (
                                    <li key={s.id} className="flex items-center gap-2">
                                        <input
                                            type="checkbox"
                                            aria-label={`Mark subtask "${s.title}" done`}
                                            className="cursor-pointer"
                                            checked={Boolean(s.done)}
                                            onChange={() => toggleSubtask(s.id)}
                                        />
                                        <span className={`flex-1 min-w-0 ${s.done ? "line-through" : ""}`}>
                                            {s.title}
                                        </span>
                                        <button
                                            type="button"
                                            aria-label={`Delete subtask "${s.title}"`}
                                            className="inline-flex w-6 h-6 rounded text-xs border border-black/10 justify-center items-center bg-gray-50 hover:bg-gray-100 shrink-0"
                                            onClick={() => deleteSubtask(s.id)}
                                        >
                                            ✕
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                    <form onSubmit={addSubtask} className="w-full flex gap-2 text-sm">
                        <input
                            type="text"
                            aria-label="New subtask"
                            placeholder="Add subtask"
                            className="flex-1 min-w-0 border border-black/10 rounded-lg px-2 py-1 outline-none bg-white/40"
                            value={newSubtask}
                            onChange={(e) => setNewSubtask(e.target.value)}
                        />
                        <button type="submit" className="rounded-lg px-2 py-1 bg-gray-50 border border-black/10 hover:bg-gray-100 shrink-0">
                            Add subtask
                        </button>
                    </form>
                </>
            )}
        </article>
    );
}

export default TodoItem;
