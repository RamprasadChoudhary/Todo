import { useState } from "react";
import { useTodo } from "../context";
import { isOverdue } from "../utils/task";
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

function TodoItem({ todo }) {
    const [isTodoEditable,setIsTodoEditable]=useState(false)
    const {updateTodo,deleteTodo,toggleComplete}  = useTodo()
    const isDone = Boolean(todo.Completed ?? todo.completed)
    const overdue = isOverdue(todo)
    const priority = PRIORITY_STYLES[todo.priority] ?? PRIORITY_STYLES.medium
    const tags = Array.isArray(todo.tags) ? todo.tags : []

    const toggleCompleted = () =>{
        toggleComplete(todo.id)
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
                    <input
                        type="checkbox"
                        aria-label="Mark complete"
                        className="cursor-pointer mt-2"
                        checked={isDone}
                        onChange={toggleCompleted}
                    />
                    <input
                        type="text"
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
                </>
            )}
        </article>
    );
}

export default TodoItem;
