import { useEffect, useId, useState } from "react";
import { useTodo } from "../context";
import { isOverdue, newId, subtaskProgress, taskToText } from "../utils/task";
import { fieldErrors, subtaskSchema } from "../utils/taskSchema";
import { formatDisplayDate } from "../utils/dates";
import TodoForm from "./TodoForm";
import Badge from "./ui/Badge";
import Button from "./ui/Button";
import FieldError from "./ui/FieldError";
import IconButton from "./ui/IconButton";
import Icon from "./ui/Icons";
import { checkboxClass, fieldClass } from "./ui/styles";

// Same labels as TaskRow.jsx.
const PRIORITY_LABELS = { low: "Low", medium: "Medium", high: "High" };
const REPEAT_LABELS = { daily: "Repeats daily", weekly: "Repeats weekly", monthly: "Repeats monthly" };
// How long "Copied" stays visible.
const COPIED_MS = 2000;

function TodoItem({ todo, selected = false, onSelect }) {
    const [isTodoEditable,setIsTodoEditable]=useState(false)
    const [newSubtask, setNewSubtask] = useState("")
    const [subtaskError, setSubtaskError] = useState("")
    // null, { ok: true } or { ok: false }. A new object per copy restarts the timer.
    const [copyResult, setCopyResult] = useState(null)
    const subtaskErrorId = `${useId()}-subtask-error`
    const {updateTodo,deleteTodo,toggleComplete}  = useTodo()
    const isDone = Boolean(todo.Completed ?? todo.completed)
    const overdue = isOverdue(todo)
    const priority = PRIORITY_LABELS[todo.priority] ? todo.priority : "medium"
    const tags = Array.isArray(todo.tags) ? todo.tags : []
    const subtasks = Array.isArray(todo.subtasks) ? todo.subtasks : []
    const progress = subtaskProgress({ subtasks })

    useEffect(() => {
        if (!copyResult?.ok) return
        const timer = setTimeout(() => setCopyResult(null), COPIED_MS)
        return () => clearTimeout(timer)
    }, [copyResult])

    const copyAsText = async () => {
        setCopyResult(null)
        try {
            // navigator.clipboard is undefined over plain HTTP, so it is read inside the try.
            await navigator.clipboard.writeText(taskToText(todo))
            setCopyResult({ ok: true })
        } catch {
            setCopyResult({ ok: false })
        }
    }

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
        const result = subtaskSchema.safeParse({ title: newSubtask })
        if (!result.success) {
            setSubtaskError(fieldErrors(result.error).title)
            return
        }
        saveSubtasks([...subtasks, { id: newId(), title: result.data.title, done: false }])
        setNewSubtask("")
        setSubtaskError("")
    }
    return (
        <article
            className={`flex flex-wrap items-start gap-2 rounded-2xl p-4 shadow-sm duration-200 animate-slide-up ${
                overdue ? "border-2 border-danger" : "border border-border"
            } ${isDone ? "bg-surface-2" : "bg-surface"} ${selected ? "ring-2 ring-primary" : ""}`}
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
                    <div className="flex w-full items-center gap-2">
                        {onSelect && (
                            <input
                                type="checkbox"
                                aria-label={`Select "${todo.todo}"`}
                                className="h-4 w-4 shrink-0 cursor-pointer accent-primary"
                                checked={selected}
                                onChange={() => onSelect(todo.id)}
                            />
                        )}
                        <input
                            type="checkbox"
                            aria-label={`Mark "${todo.todo}" complete`}
                            className={checkboxClass}
                            checked={isDone}
                            onChange={toggleCompleted}
                        />
                        <input
                            type="text"
                            aria-label="Task title"
                            className={`flex-1 min-w-0 rounded-lg border border-transparent bg-transparent py-1 font-medium outline-none ${
                                isDone ? "line-through text-muted" : "text-text"
                            }`}
                            value={todo.todo}
                            readOnly
                        />
                        <IconButton
                            label={`Edit "${todo.todo}"`}
                            icon="pencil"
                            onClick={() => {
                                if (isDone) return;
                                setSubtaskError("");
                                setCopyResult(null);
                                setIsTodoEditable(true);
                            }}
                            disabled={isDone}
                        />
                        <IconButton
                            label={`Delete "${todo.todo}"`}
                            icon="trash"
                            tone="danger"
                            onClick={() => deleteTodo(todo.id)}
                        />
                    </div>
                    <div className="w-full flex flex-wrap items-center gap-2 text-sm">
                        <Badge tone={priority}>{PRIORITY_LABELS[priority]}</Badge>
                        {todo.dueDate && (
                            <span className={overdue ? "font-medium text-danger" : "text-muted"}>
                                Due {formatDisplayDate(todo.dueDate)}
                            </span>
                        )}
                        {overdue && <Badge tone="danger">Overdue</Badge>}
                        {REPEAT_LABELS[todo.repeat] && (
                            <Badge tone="info">
                                <Icon name="repeat" className="h-3 w-3" />
                                {REPEAT_LABELS[todo.repeat]}
                            </Badge>
                        )}
                        {tags.map((tag) => (
                            <span key={tag} className="rounded-full bg-surface-2 px-2 py-0.5 text-xs text-muted">
                                #{tag}
                            </span>
                        ))}
                    </div>
                    {todo.notes && (
                        <p className="w-full whitespace-pre-wrap text-sm text-muted">{todo.notes}</p>
                    )}
                    {subtasks.length > 0 && (
                        <div className="w-full text-sm">
                            <span className="text-muted">{`${progress.done} of ${progress.total} done`}</span>
                            <ul aria-label="Subtasks" className="mt-1 flex flex-col gap-1">
                                {subtasks.map((s) => (
                                    <li key={s.id} className="flex items-center gap-2">
                                        <input
                                            type="checkbox"
                                            aria-label={`Mark subtask "${s.title}" done`}
                                            className="h-4 w-4 shrink-0 cursor-pointer accent-primary"
                                            checked={Boolean(s.done)}
                                            onChange={() => toggleSubtask(s.id)}
                                        />
                                        <span className={`flex-1 min-w-0 ${s.done ? "line-through text-muted" : "text-text"}`}>
                                            {s.title}
                                        </span>
                                        <IconButton
                                            label={`Delete subtask "${s.title}"`}
                                            icon="close"
                                            tone="danger"
                                            onClick={() => deleteSubtask(s.id)}
                                        />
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
                            className={fieldClass}
                            value={newSubtask}
                            aria-invalid={Boolean(subtaskError)}
                            aria-describedby={subtaskError ? subtaskErrorId : undefined}
                            onChange={(e) => {
                                setNewSubtask(e.target.value)
                                setSubtaskError("")
                            }}
                        />
                        <Button type="submit" variant="secondary" size="sm">
                            Add subtask
                        </Button>
                    </form>
                    {subtaskError && (
                        <div className="w-full">
                            <FieldError id={subtaskErrorId} message={subtaskError} />
                        </div>
                    )}
                    <div className="w-full flex flex-wrap items-center gap-2 text-sm">
                        <Button
                            variant="secondary"
                            size="sm"
                            aria-label={`Copy as text: "${todo.todo}"`}
                            onClick={copyAsText}
                        >
                            Copy as text
                        </Button>
                        <span aria-live="polite" className="font-medium text-success">
                            {copyResult?.ok ? "Copied" : ""}
                        </span>
                        <FieldError message={copyResult && !copyResult.ok ? "Could not copy. Please try again." : ""} />
                    </div>
                </>
            )}
        </article>
    );
}

export default TodoItem;
