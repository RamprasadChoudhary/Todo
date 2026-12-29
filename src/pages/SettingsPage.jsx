import { useId, useRef, useState } from "react";
import { useTodo } from "../context";
import { MAX_IMPORT_BYTES, buildExport, exportFileName, parseImport } from "../utils/transfer";
import PageHeader from "../components/ui/PageHeader";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import { labelClass } from "../components/ui/styles";

const THEME_OPTIONS = [
    { value: "system", label: "Use device setting" },
    { value: "light", label: "Light" },
    { value: "dark", label: "Dark" },
];

function SettingsPage({ themePref, onThemeChange, onImport }) {
    const { todos } = useTodo()
    const baseId = useId()
    const fileInput = useRef(null)
    const [error, setError] = useState("")
    const [message, setMessage] = useState("")

    const exportTasks = () => {
        const now = new Date()
        const blob = new Blob([buildExport(todos, now)], { type: "application/json" })
        const url = URL.createObjectURL(blob)
        const link = document.createElement("a")
        link.href = url
        link.download = exportFileName(now)
        document.body.appendChild(link)
        link.click()
        link.remove()
        URL.revokeObjectURL(url)
    }

    const resetInput = () => {
        if (fileInput.current) fileInput.current.value = ""
    }

    const handleText = (text) => {
        const result = parseImport(text)
        if (!result.ok) {
            setError(result.error)
            return
        }
        const n = result.todos.length
        if (!window.confirm(`Replace your ${todos.length} tasks with ${n} tasks from this file?`)) return
        onImport(result.todos)
        setMessage(`Imported ${n} ${n === 1 ? "task" : "tasks"}.`)
    }

    // FileReader is used instead of file.text() because jsdom lacks Blob.text.
    const importFile = (e) => {
        const file = e.target.files && e.target.files[0]
        setError("")
        setMessage("")
        if (!file) return
        if (file.size > MAX_IMPORT_BYTES) {
            setError("This file is too large to import (over 5 MB).")
            resetInput()
            return
        }
        const reader = new FileReader()
        reader.onload = () => {
            try {
                handleText(String(reader.result ?? ""))
            } finally {
                resetInput()
            }
        }
        reader.onerror = () => {
            setError("This file could not be read.")
            resetInput()
        }
        reader.readAsText(file)
    }

    return (
        <>
            <PageHeader title="Settings" description="Appearance and backups." />
            <div className="flex flex-col gap-4">
                <Card title="Appearance">
                    <fieldset role="radiogroup" aria-labelledby={`${baseId}-theme-legend`}>
                        <legend id={`${baseId}-theme-legend`} className="mb-2 text-sm font-medium text-text">Theme</legend>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                            {THEME_OPTIONS.map((option) => {
                                const id = `${baseId}-theme-${option.value}`
                                const checked = themePref === option.value
                                return (
                                    <label
                                        key={option.value}
                                        htmlFor={id}
                                        className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 text-sm duration-150 ${
                                            checked ? "border-primary bg-primary/10 text-text" : "border-border bg-surface hover:bg-surface-2 text-text"
                                        }`}
                                    >
                                        <input
                                            id={id}
                                            type="radio"
                                            name={`${baseId}-theme`}
                                            value={option.value}
                                            checked={checked}
                                            onChange={() => onThemeChange(option.value)}
                                            className="h-4 w-4 accent-primary"
                                        />
                                        {option.label}
                                    </label>
                                )
                            })}
                        </div>
                    </fieldset>
                </Card>
                <Card title="Backup">
                    <p className="mb-4 text-sm text-muted">
                        Save all your tasks to a JSON file, or load them back from one. Importing replaces every task in this browser. Notes from the Notes page are not included.
                    </p>
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
                        <Button onClick={exportTasks}>Export tasks</Button>
                        <div className="flex-1">
                            <label htmlFor={`${baseId}-import`} className={labelClass}>Import tasks</label>
                            <input
                                ref={fileInput}
                                id={`${baseId}-import`}
                                type="file"
                                accept=".json,application/json"
                                onChange={importFile}
                                aria-describedby={error ? `${baseId}-import-error` : undefined}
                                className="block w-full min-h-11 rounded-xl border border-border bg-surface px-2 py-2 text-sm text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-surface-2 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-text"
                            />
                        </div>
                    </div>
                    {error && (
                        <p id={`${baseId}-import-error`} role="alert" className="mt-3 whitespace-pre-line text-sm font-medium text-danger">
                            {error}
                        </p>
                    )}
                    <p aria-live="polite" className="mt-3 text-sm font-medium text-success">
                        {message}
                    </p>
                </Card>
            </div>
        </>
    )
}

export default SettingsPage
