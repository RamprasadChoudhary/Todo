import { useId, useState } from "react";
import { useTodo } from "../context";
import { DEFAULT_PRIORITY, REPEATS, formatTags, parseTags, repeatFields } from "../utils/task";
import Button from "./ui/Button";
import { fieldClass, labelClass } from "./ui/styles";

// Used for adding (no props) and for editing (initialTask + onSubmit).
function TodoForm({ initialTask, onSubmit, onCancel, submitLabel = "Add" }) {
    const { addTodo } = useTodo()
    const [title, setTitle] = useState(initialTask?.todo ?? "")
    const [notes, setNotes] = useState(initialTask?.notes ?? "")
    const [dueDate, setDueDate] = useState(initialTask?.dueDate ?? "")
    const [priority, setPriority] = useState(initialTask?.priority ?? DEFAULT_PRIORITY)
    const [tagsText, setTagsText] = useState(formatTags(initialTask?.tags ?? []))
    const [repeat, setRepeat] = useState(
        REPEATS.includes(initialTask?.repeat) ? initialTask.repeat : "none"
    )
    const [error, setError] = useState("")

    const baseId = useId()
    const ids = {
        title: `${baseId}-title`,
        error: `${baseId}-title-error`,
        notes: `${baseId}-notes`,
        due: `${baseId}-due`,
        priority: `${baseId}-priority`,
        tags: `${baseId}-tags`,
        repeat: `${baseId}-repeat`,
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
            ...repeatFields(repeat, dueDate || null),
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
        setRepeat("none")
        setError("")
    }

    return (
        <form onSubmit={submit} className="flex flex-col gap-4 w-full">
            <div>
                <label htmlFor={ids.title} className={labelClass}>Title</label>
                <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                        id={ids.title}
                        type="text"
                        placeholder="Write Todo..."
                        className={fieldClass}
                        value={title}
                        aria-invalid={Boolean(error)}
                        aria-describedby={error ? ids.error : undefined}
                        onChange={(e) => {
                            setTitle(e.target.value)
                            if (error) setError("")
                        }}
                    />
                    <div className="flex gap-2">
                        <Button type="submit" className="flex-1 sm:flex-none">
                            {submitLabel}
                        </Button>
                        {onCancel && (
                            <Button variant="secondary" onClick={onCancel} className="flex-1 sm:flex-none">
                                Cancel
                            </Button>
                        )}
                    </div>
                </div>
                {error && (
                    <p id={ids.error} role="alert" className="text-sm font-medium text-danger mt-1 text-left">
                        {error}
                    </p>
                )}
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                    <label htmlFor={ids.due} className={labelClass}>Due date</label>
                    <input
                        id={ids.due}
                        type="date"
                        className={fieldClass}
                        value={dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                    />
                </div>
                <div>
                    <label htmlFor={ids.priority} className={labelClass}>Priority</label>
                    <select
                        id={ids.priority}
                        className={fieldClass}
                        value={priority}
                        onChange={(e) => setPriority(e.target.value)}
                    >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                    </select>
                </div>
                <div>
                    <label htmlFor={ids.repeat} className={labelClass}>Repeat</label>
                    <select
                        id={ids.repeat}
                        className={fieldClass}
                        value={repeat}
                        onChange={(e) => setRepeat(e.target.value)}
                    >
                        <option value="none">None</option>
                        <option value="daily">Daily</option>
                        <option value="weekly">Weekly</option>
                        <option value="monthly">Monthly</option>
                    </select>
                </div>
                <div>
                    <label htmlFor={ids.tags} className={labelClass}>Tags</label>
                    <input
                        id={ids.tags}
                        type="text"
                        placeholder="e.g. work, home"
                        className={fieldClass}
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
                    className={fieldClass}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                />
            </div>
        </form>
    );
}

export default TodoForm;
