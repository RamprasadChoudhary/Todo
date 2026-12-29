import { useTodo } from "../context";
import { completedByDay, completionRate, openByPriority } from "../utils/dashboard";
import { parseDate } from "../utils/dates";
import PageHeader from "../components/ui/PageHeader";
import Card from "../components/ui/Card";

const toDate = (str) => {
    const { y, m, d } = parseDate(str)
    return new Date(y, m - 1, d)
}
const shortDay = (str) => toDate(str).toLocaleDateString(undefined, { weekday: "short" })
const fullDay = (str) =>
    toDate(str).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" })

const PRIORITY_ROWS = [
    { key: "high", label: "High", bar: "bg-danger" },
    { key: "medium", label: "Medium", bar: "bg-warning" },
    { key: "low", label: "Low", bar: "bg-muted" },
]

function EmptyState() {
    return <p className="py-6 text-center text-sm text-muted">No tasks yet</p>
}

function WeekChart({ days }) {
    const max = Math.max(1, ...days.map((d) => d.count))
    const total = days.reduce((sum, d) => sum + d.count, 0)
    return (
        <figure>
            <div aria-hidden="true" className="flex h-44 items-end gap-2 sm:gap-3">
                {days.map((day) => (
                    <div key={day.date} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                        <span className="text-xs font-semibold text-text">{day.count}</span>
                        <div
                            data-testid="day-bar"
                            className="w-full max-w-10 rounded-t-lg bg-primary duration-300"
                            style={{ height: `${(day.count / max) * 100}%`, minHeight: day.count > 0 ? "4px" : "2px", opacity: day.count > 0 ? 1 : 0.25 }}
                        />
                        <span className="text-xs text-muted">{shortDay(day.date)}</span>
                    </div>
                ))}
            </div>
            <figcaption className="mt-3 text-sm text-muted">
                {total} {total === 1 ? "task" : "tasks"} completed in the last 7 days.
            </figcaption>
            <table className="sr-only">
                <caption>Tasks completed per day, last 7 days</caption>
                <thead>
                    <tr>
                        <th scope="col">Day</th>
                        <th scope="col">Completed</th>
                    </tr>
                </thead>
                <tbody>
                    {days.map((day) => (
                        <tr key={day.date}>
                            <th scope="row">{fullDay(day.date)}</th>
                            <td>{day.count}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </figure>
    )
}

function RateRing({ rate }) {
    const r = 52
    const circumference = 2 * Math.PI * r
    const filled = (rate.percent / 100) * circumference
    return (
        <div className="flex flex-col items-center gap-3 sm:flex-row sm:gap-6">
            <div
                role="img"
                aria-label={`${rate.percent}% complete: ${rate.completed} of ${rate.total} tasks done`}
                className="relative h-36 w-36 shrink-0"
            >
                <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true" focusable="false">
                    <circle cx="60" cy="60" r={r} fill="none" strokeWidth="12" className="stroke-surface-2" />
                    <circle
                        cx="60"
                        cy="60"
                        r={r}
                        fill="none"
                        strokeWidth="12"
                        strokeLinecap="round"
                        className="stroke-success"
                        strokeDasharray={`${filled} ${circumference}`}
                    />
                </svg>
                <span aria-hidden="true" className="absolute inset-0 grid place-items-center text-3xl font-bold text-text">
                    {rate.percent}%
                </span>
            </div>
            <p className="text-sm text-muted">{`${rate.completed} of ${rate.total} tasks done`}</p>
        </div>
    )
}

function PriorityBars({ counts }) {
    const max = Math.max(1, counts.high, counts.medium, counts.low)
    return (
        <div>
            <div aria-hidden="true" className="flex flex-col gap-3">
                {PRIORITY_ROWS.map((row) => (
                    <div key={row.key} className="grid grid-cols-[4.5rem_1fr_2rem] items-center gap-3 text-sm">
                        <span className="text-text">{row.label}</span>
                        <div className="h-3 rounded-full bg-surface-2">
                            <div
                                className={`h-3 rounded-full ${row.bar} duration-300`}
                                style={{ width: `${(counts[row.key] / max) * 100}%` }}
                            />
                        </div>
                        <span className="text-right font-semibold text-text">{counts[row.key]}</span>
                    </div>
                ))}
            </div>
            <table className="sr-only">
                <caption>Open tasks by priority</caption>
                <thead>
                    <tr>
                        <th scope="col">Priority</th>
                        <th scope="col">Open tasks</th>
                    </tr>
                </thead>
                <tbody>
                    {PRIORITY_ROWS.map((row) => (
                        <tr key={row.key}>
                            <th scope="row">{row.label}</th>
                            <td>{counts[row.key]}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    )
}

function ProgressPage({ now = new Date() }) {
    const { todos } = useTodo()
    const empty = todos.length === 0

    return (
        <>
            <PageHeader title="Progress" description="How you have been getting on this week." />
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <Card title="Completed in the last 7 days" className="lg:col-span-2">
                    {empty ? <EmptyState /> : <WeekChart days={completedByDay(todos, now)} />}
                </Card>
                <Card title="Completion rate">
                    {empty ? <EmptyState /> : <RateRing rate={completionRate(todos)} />}
                </Card>
                <Card title="Open tasks by priority">
                    {empty ? <EmptyState /> : <PriorityBars counts={openByPriority(todos)} />}
                </Card>
            </div>
        </>
    )
}

export default ProgressPage
