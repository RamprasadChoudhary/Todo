import { useEffect, useId, useRef, useState } from "react";
import { useTodo } from "../context";
import { DEFAULT_PRIORITY, REPEATS, formatTags, repeatFields } from "../utils/task";
import { fieldErrors, taskFormSchema } from "../utils/taskSchema";
import Button from "./ui/Button";
import FieldError from "./ui/FieldError";
import { fieldClass, labelClass } from "./ui/styles";

// Limits typing only. Saved or imported titles may be longer.
const TITLE_MAX_LENGTH = 100
const TITLE_HINT_BELOW = 20
const ANNOUNCE_DELAY_MS = 1000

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
    // Messages by field: todo, dueDate, priority, repeat, tags, notes.
    const [errors, setErrors] = useState({})
    const dueRef = useRef(null)

    const titleLeft = Math.max(0, TITLE_MAX_LENGTH - title.length)
    const titleHint = titleLeft < TITLE_HINT_BELOW
        ? `${titleLeft} ${titleLeft === 1 ? "character" : "characters"} left`
        : ""
    const [announcedHint, setAnnouncedHint] = useState("")

    // Screen readers hear the number only after a pause, not on every key press.
    useEffect(() => {
        if (!titleHint) {
            setAnnouncedHint("")
            return
        }
        const timer = setTimeout(() => setAnnouncedHint(titleHint), ANNOUNCE_DELAY_MS)
        return () => clearTimeout(timer)
    }, [titleHint])

    const baseId = useId()
    const ids = {
        title: `${baseId}-title`,
        titleError: `${baseId}-title-error`,
        notes: `${baseId}-notes`,
        notesError: `${baseId}-notes-error`,
        due: `${baseId}-due`,
        dueError: `${baseId}-due-error`,
        priority: `${baseId}-priority`,
        priorityError: `${baseId}-priority-error`,
        tags: `${baseId}-tags`,
        tagsError: `${baseId}-tags-error`,
        repeat: `${baseId}-repeat`,
        repeatError: `${baseId}-repeat-error`,
    }

    const clearError = (field) =>
        setErrors((current) => {
            if (!current[field]) return current
            const next = { ...current }
            delete next[field]
            return next
        })

    // A half-typed date already has an empty value, so emptying it does not fire onChange.
    // Chrome may not fire an input event either, so this also runs on key up and blur.
    const clearErrorIfDateEmptied = (e) => {
        const { value, validity } = e.currentTarget
        if (value === "" && !validity.badInput) clearError("dueDate")
    }

    const submit = (e) => {
        e.preventDefault()

        // A half-typed date has an empty value, so ask the browser whether it is incomplete.
        // Otherwise it would be saved as no date.
        const dueInput = dueRef.current
        const dueValue = dueInput.validity.badInput ? "invalid" : dueInput.value

        const result = taskFormSchema.safeParse({
            todo: title,
            notes,
            dueDate: dueValue,
            priority,
            repeat,
            tags: tagsText,
        })
        if (!result.success) {
            setErrors(fieldErrors(result.error))
            return
        }

        const { repeat: repeatValue, ...rest } = result.data
        const fields = { ...rest, ...repeatFields(repeatValue, rest.dueDate) }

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
        setErrors({})
    }

    return (
        <form onSubmit={submit} noValidate className="flex flex-col gap-4 w-full">
            <div>
                <label htmlFor={ids.title} className={labelClass}>Title</label>
                <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                        id={ids.title}
                        type="text"
                        placeholder="Write Todo..."
                        className={fieldClass}
                        value={title}
                        maxLength={TITLE_MAX_LENGTH}
                        aria-invalid={Boolean(errors.todo)}
                        aria-describedby={errors.todo ? ids.titleError : undefined}
                        onChange={(e) => {
                            setTitle(e.target.value)
                            clearError("todo")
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
                {titleHint && (
                    <p aria-hidden="true" className="text-sm text-muted mt-1 text-left">{titleHint}</p>
                )}
                <span aria-live="polite" className="sr-only">{announcedHint}</span>
                <FieldError id={ids.titleError} message={errors.todo} />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                    <label htmlFor={ids.due} className={labelClass}>Due date</label>
                    <input
                        ref={dueRef}
                        id={ids.due}
                        type="date"
                        className={fieldClass}
                        value={dueDate}
                        aria-invalid={Boolean(errors.dueDate)}
                        aria-describedby={errors.dueDate ? ids.dueError : undefined}
                        onChange={(e) => {
                            setDueDate(e.target.value)
                            clearError("dueDate")
                        }}
                        onInput={clearErrorIfDateEmptied}
                        onKeyUp={clearErrorIfDateEmptied}
                        onBlur={clearErrorIfDateEmptied}
                    />
                    <FieldError id={ids.dueError} message={errors.dueDate} />
                </div>
                <div>
                    <label htmlFor={ids.priority} className={labelClass}>Priority</label>
                    <select
                        id={ids.priority}
                        className={fieldClass}
                        value={priority}
                        aria-invalid={Boolean(errors.priority)}
                        aria-describedby={errors.priority ? ids.priorityError : undefined}
                        onChange={(e) => {
                            setPriority(e.target.value)
                            clearError("priority")
                        }}
                    >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                    </select>
                    <FieldError id={ids.priorityError} message={errors.priority} />
                </div>
                <div>
                    <label htmlFor={ids.repeat} className={labelClass}>Repeat</label>
                    <select
                        id={ids.repeat}
                        className={fieldClass}
                        value={repeat}
                        aria-invalid={Boolean(errors.repeat)}
                        aria-describedby={errors.repeat ? ids.repeatError : undefined}
                        onChange={(e) => {
                            setRepeat(e.target.value)
                            clearError("repeat")
                        }}
                    >
                        <option value="none">None</option>
                        <option value="daily">Daily</option>
                        <option value="weekly">Weekly</option>
                        <option value="monthly">Monthly</option>
                    </select>
                    <FieldError id={ids.repeatError} message={errors.repeat} />
                </div>
                <div>
                    <label htmlFor={ids.tags} className={labelClass}>Tags</label>
                    <input
                        id={ids.tags}
                        type="text"
                        placeholder="e.g. work, home"
                        className={fieldClass}
                        value={tagsText}
                        aria-invalid={Boolean(errors.tags)}
                        aria-describedby={errors.tags ? ids.tagsError : undefined}
                        onChange={(e) => {
                            setTagsText(e.target.value)
                            clearError("tags")
                        }}
                    />
                    <FieldError id={ids.tagsError} message={errors.tags} />
                </div>
            </div>
            <div>
                <label htmlFor={ids.notes} className={labelClass}>Notes</label>
                <textarea
                    id={ids.notes}
                    rows={2}
                    className={fieldClass}
                    value={notes}
                    aria-invalid={Boolean(errors.notes)}
                    aria-describedby={errors.notes ? ids.notesError : undefined}
                    onChange={(e) => {
                        setNotes(e.target.value)
                        clearError("notes")
                    }}
                />
                <FieldError id={ids.notesError} message={errors.notes} />
            </div>
        </form>
    );
}

export default TodoForm;
