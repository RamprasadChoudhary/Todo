import { useId, useState } from "react";
import PageHeader from "../components/ui/PageHeader";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import IconButton from "../components/ui/IconButton";
import { fieldClass, labelClass } from "../components/ui/styles";

const PREVIEW_LENGTH = 40

const previewOf = (text) => text.split("\n")[0].slice(0, PREVIEW_LENGTH)

function NotesPage({ notes, onAdd, onDelete }) {
    const [text, setText] = useState("")
    const [error, setError] = useState("")
    const baseId = useId()
    const textId = `${baseId}-text`
    const errorId = `${baseId}-error`

    const submit = (e) => {
        e.preventDefault()
        if (!text.trim()) {
            setError("Write something first.")
            return
        }
        onAdd(text)
        setText("")
        setError("")
    }

    return (
        <>
            <PageHeader title="Notes" description="Write something down and keep it here." />
            <Card title="New note" className="mb-6">
                <form onSubmit={submit} className="flex flex-col gap-3">
                    <div>
                        <label htmlFor={textId} className={labelClass}>Note</label>
                        <textarea
                            id={textId}
                            rows={4}
                            placeholder="Write a note..."
                            className={fieldClass}
                            value={text}
                            aria-invalid={Boolean(error)}
                            aria-describedby={error ? errorId : undefined}
                            onChange={(e) => {
                                setText(e.target.value)
                                if (error) setError("")
                            }}
                        />
                        {error && (
                            <p id={errorId} role="alert" className="text-sm font-medium text-danger mt-1 text-left">
                                {error}
                            </p>
                        )}
                    </div>
                    <Button type="submit" className="self-start">Save note</Button>
                </form>
            </Card>
            {notes.length === 0 ? (
                <Card className="text-center py-10">
                    <p className="text-lg font-medium text-text">No notes yet</p>
                    <p className="mt-1 text-sm text-muted">Save your first note above.</p>
                </Card>
            ) : (
                <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {notes.map((note) => (
                        <li key={note.id} className="rounded-2xl border border-border bg-surface p-4 text-text shadow-sm">
                            <p className="whitespace-pre-wrap break-words">{note.text}</p>
                            <div className="mt-2 flex items-center justify-between">
                                <time
                                    className="text-xs text-muted"
                                    dateTime={new Date(note.createdAt).toISOString()}
                                >
                                    {new Date(note.createdAt).toLocaleString()}
                                </time>
                                <IconButton
                                    icon="trash"
                                    tone="danger"
                                    label={`Delete note "${previewOf(note.text)}"`}
                                    onClick={() => onDelete(note.id)}
                                />
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </>
    )
}

export default NotesPage
