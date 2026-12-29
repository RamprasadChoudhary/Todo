import { useTodo } from "../context";
import { formatDisplayDate } from "../utils/dates";
import Badge from "./ui/Badge";
import Icon from "./ui/Icons";
import { checkboxClass } from "./ui/styles";

// Same labels as TodoItem.jsx (kept local so this file only exports a component).
const PRIORITY_LABELS = { low: "Low", medium: "Medium", high: "High" };
const REPEAT_LABELS ={ daily: "Repeats daily", weekly: "Repeats weekly", monthly: "Repeats monthly" };

// Compact row for the Today page.
function TaskRow({ todo, overdue = false }) {
    const { toggleComplete } = useTodo()
    const done = Boolean(todo.Completed ?? todo.completed)
    const priority = PRIORITY_LABELS[todo.priority] ? todo.priority : "medium"

    return (
        <li className="flex items-center gap-3 rounded-xl border border-border bg-surface px-3 py-2.5 min-h-14 animate-slide-up">
            <input
                type="checkbox"
                aria-label={`Mark "${todo.todo}" complete`}
                className={checkboxClass}
                checked={done}
                onChange={() => toggleComplete(todo.id)}
            />
            <div className="min-w-0 flex-1">
                <p className={`truncate font-medium ${done ? "line-through text-muted" : "text-text"}`}>{todo.todo}</p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                    <Badge tone={priority}>{PRIORITY_LABELS[priority]}</Badge>
                    {todo.dueDate && (
                        <span className={overdue ? "font-medium text-danger" : "text-muted"}>
                            Due {formatDisplayDate(todo.dueDate)}
                        </span>
                    )}
                    {REPEAT_LABELS[todo.repeat] && (
                        <Badge tone="info">
                            <Icon name="repeat" className="h-3 w-3" />
                            {REPEAT_LABELS[todo.repeat]}
                        </Badge>
                    )}
                </div>
            </div>
        </li>
    )
}

export default TaskRow
