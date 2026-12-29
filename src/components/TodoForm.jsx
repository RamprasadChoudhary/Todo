import { useId, useState } from "react";
import { useTodo } from "../context";
import { DEFAULT_PRIORITY, formatTags, parseTags } from "../utils/task";

const inputClass =
    "w-full border border-black/10 rounded-lg px-3 outline-none duration-150 bg-white/20 py-1.5 text-inherit";
const labelClass = "block text-sm mb-1 text-left";

// Used for adding (no props) and for editing (initialTask + onSubmit).
function TodoForm({ initialTask, onSubmit, onCancel, submitLabel = "Add" }) {
    const { addTodo } = useTodo()
    const [title, setTitle] = useState(initialTask?.todo ?? "")
    const [notes, setNotes] = useState(initialTask?.notes ?? "")
    const [dueDate, setDueDate] = useState(initialTask?.dueDate ?? "")
    const [priority, setPriority] = useState(initialTask?.priority ?? DEFAULT_PRIORITY)
    const [tagsText, setTagsText] = useState(formatTags(initialTask?.tags ?? []))
    const [error, setError] = useState("")

    const baseId = useId()
    const ids = {
        title: `${baseId}-title`,
        error: `${baseId}-title-error`,
        notes: `${baseId}-notes`,
        due: `${baseId}-due`,
        priority: `${baseId}-priority`,
        tags: `${baseId}-tags`,
    }

    const submit = (e) => {
        e.preventDefault()

        const trimmed = title.trim()
        if (!trimmed) {
            setError("Title is required.")
            return
        }

        const fields = {
            todo: trimmed,
            notes: notes.trim(),
            dueDate: dueDate || null,
            priority,
            tags: parseTags(tagsText),
        }

        if (onSubmit) {
            onSubmit(fields)
            return
        }

        addTodo({ ...fields, Completed: false })
        setTitle("")
        setNotes("")
        setDueDate("")
        setPriority(DEFAULT_PRIORITY)
        setTagsText("")
        setError("")
    }

    return (
        <form onSubmit={submit} className="flex flex-col gap-3 w-full">
            <div>
                <label htmlFor={ids.title} className={labelClass}>Title</label>
                <div className="flex gap-2">
                    <input
                        id={ids.title}
                        type="text"
                        placeholder="Write Todo..."
                        className={inputClass}
                        value={title}
                        aria-invalid={Boolean(error)}
                        aria-describedby={error ? ids.error : undefined}
                        onChange={(e) => {
                            setTitle(e.target.value)
                            if (error) setError("")
                        }}
                    />
                    <button type="submit" className="rounded-lg px-3 py-1 bg-green-600 text-white shrink-0">
                        {submitLabel}
                    </button>
                    {onCancel && (
                        <button
                            type="button"
                            onClick={onCancel}
                            className="rounded-lg px-3 py-1 bg-gray-500 text-white shrink-0"
                        >
                            Cancel
                        </button>
                    )}
                </div>
                {error && (
                    <p id={ids.error} role="alert" className="text-sm text-red-500 mt-1 text-left">
                        {error}
                    </p>
                )}
            </div>
            <div className="flex flex-wrap gap-3">
                <div className="flex-1 min-w-[9rem]">
                    <label htmlFor={ids.due} className={labelClass}>Due date</label>
                    <input
                        id={ids.due}
                        type="date"
                        className={inputClass}
                        value={dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                    />
                </div>
                <div className="flex-1 min-w-[7rem]">
                    <label htmlFor={ids.priority} className={labelClass}>Priority</label>
                    <select
                        id={ids.priority}
                        className={inputClass}
                        value={priority}
                        onChange={(e) => setPriority(e.target.value)}
                    >
                        <option value="low" className="text-black">Low</option>
                        <option value="medium" className="text-black">Medium</option>
                        <option value="high" className="text-black">High</option>
                    </select>
                </div>
                <div className="flex-[2] min-w-[10rem]">
                    <label htmlFor={ids.tags} className={labelClass}>Tags</label>
                    <input
                        id={ids.tags}
                        type="text"
                        placeholder="e.g. work, home"
                        className={inputClass}
                        value={tagsText}
                        onChange={(e) => setTagsText(e.target.value)}
                    />
                </div>
            </div>
            <div>
                <label htmlFor={ids.notes} className={labelClass}>Notes</label>
                <textarea
                    id={ids.notes}
                    rows={2}
                    className={inputClass}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                />
            </div>
        </form>
    );
}

export default TodoForm;
