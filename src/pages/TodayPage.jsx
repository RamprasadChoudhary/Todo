import { useTodo } from "../context";
import { groupToday } from "../utils/dashboard";
import { todayString } from "../utils/dates";
import TaskRow from "../components/TaskRow";
import PageHeader from "../components/ui/PageHeader";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";

const SECTIONS = [
    { key: "overdue", title: "Overdue", empty: "Nothing overdue." },
    { key: "dueToday", title: "Due today", empty: "Nothing due today." },
    { key: "upcoming", title: "Next 7 days", empty: "Nothing else coming up this week." },
];

function longDate(date) {
    return date.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" })
}

function TodayPage({ navigate, now = new Date() }) {
    const { todos } = useTodo()
    const groups = groupToday(todos, todayString(now))
    const allEmpty = SECTIONS.every((s) => groups[s.key].length === 0)

    return (
        <>
            <PageHeader title="Today" description={longDate(now)} />
            {allEmpty ? (
                <Card className="text-center py-10">
                    <p className="text-lg font-medium text-text">Nothing due in the next 7 days.</p>
                    <p className="mt-1 text-sm text-muted">Add a task with a due date to see it here.</p>
                    <Button className="mt-4" onClick={() => navigate("tasks")}>Go to Tasks</Button>
                </Card>
            ) : (
                <div className="flex flex-col gap-6">
                    {SECTIONS.map((section) => {
                        const items = groups[section.key]
                        const danger = section.key === "overdue" && items.length > 0
                        const headingId = `today-${section.key}`
                        return (
                            <section key={section.key} aria-labelledby={headingId}>
                                <div className="mb-2 flex items-center gap-2">
                                    <h2 id={headingId} className={`text-base font-semibold ${danger ? "text-danger" : "text-text"}`}>
                                        {section.title}
                                    </h2>
                                    <span
                                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${danger ? "bg-danger/10 text-danger" : "bg-surface-2 text-muted"}`}
                                    >
                                        {items.length}
                                        <span className="sr-only">{items.length === 1 ? " task" : " tasks"}</span>
                                    </span>
                                </div>
                                {items.length === 0 ? (
                                    <p className="text-sm text-muted">{section.empty}</p>
                                ) : (
                                    <ul aria-label={section.title} className="flex flex-col gap-2">
                                        {items.map((todo) => (
                                            <TaskRow key={todo.id} todo={todo} overdue={section.key === "overdue"} />
                                        ))}
                                    </ul>
                                )}
                            </section>
                        )
                    })}
                </div>
            )}
        </>
    )
}

export default TodayPage
