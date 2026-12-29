import { useId } from "react";
import Button from "./ui/Button";
import { fieldClass as inputClass, labelClass } from "./ui/styles";

const STATUS_LABELS = [
    ["all", "All"],
    ["active", "Active"],
    ["completed", "Completed"],
    ["overdue", "Overdue"],
];
const PRIORITY_LABELS = [
    ["all", "All"],
    ["high", "High"],
    ["medium", "Medium"],
    ["low", "Low"],
];
const SORT_LABELS = [
    ["newest", "Newest"],
    ["dueDate", "Due date"],
    ["priority", "Priority"],
    ["title", "Title"],
];

// Labels must not be exactly 'Title', 'Priority', 'Tags', 'Notes' or 'Due date':
// tests find the TodoForm fields by those labels.
function FilterBar({ search, onSearch, view, onChange, tags, onClear, canClear }) {
    const baseId = useId()
    const ids = {
        search: `${baseId}-search`,
        status: `${baseId}-status`,
        priority: `${baseId}-priority`,
        tag: `${baseId}-tag`,
        sort: `${baseId}-sort`,
    }

    // Keep a saved tag filter visible so it can be cleared even if no task has it.
    const tagOptions =
        view.tag !== "all" && !tags.includes(view.tag) ? [...tags, view.tag] : tags

    const set = (field) => (e) => onChange({ ...view, [field]: e.target.value })

    return (
        <div className="flex flex-wrap items-end gap-3">
            <div className="w-full sm:flex-[2] sm:min-w-[12rem]">
                <label htmlFor={ids.search} className={labelClass}>Search</label>
                <input
                    id={ids.search}
                    type="search"
                    placeholder="Search title, notes or tags"
                    className={inputClass}
                    value={search}
                    onChange={(e) => onSearch(e.target.value)}
                />
            </div>
            <div className="flex-1 min-w-[7rem]">
                <label htmlFor={ids.status} className={labelClass}>Status</label>
                <select id={ids.status} className={inputClass} value={view.status} onChange={set("status")}>
                    {STATUS_LABELS.map(([value, label]) => (
                        <option key={value} value={value} className="bg-surface text-text">{label}</option>
                    ))}
                </select>
            </div>
            <div className="flex-1 min-w-[7rem]">
                <label htmlFor={ids.priority} className={labelClass}>Priority filter</label>
                <select id={ids.priority} className={inputClass} value={view.priority} onChange={set("priority")}>
                    {PRIORITY_LABELS.map(([value, label]) => (
                        <option key={value} value={value} className="bg-surface text-text">{label}</option>
                    ))}
                </select>
            </div>
            <div className="flex-1 min-w-[7rem]">
                <label htmlFor={ids.tag} className={labelClass}>Tag</label>
                <select id={ids.tag} className={inputClass} value={view.tag} onChange={set("tag")}>
                    <option value="all" className="bg-surface text-text">All</option>
                    {tagOptions.map((tag) => (
                        <option key={tag} value={tag} className="bg-surface text-text">{tag}</option>
                    ))}
                </select>
            </div>
            <div className="flex-1 min-w-[7rem]">
                <label htmlFor={ids.sort} className={labelClass}>Sort by</label>
                <select id={ids.sort} className={inputClass} value={view.sort} onChange={set("sort")}>
                    {SORT_LABELS.map(([value, label]) => (
                        <option key={value} value={value} className="bg-surface text-text">{label}</option>
                    ))}
                </select>
            </div>
            <Button variant="secondary" onClick={onClear} disabled={!canClear} className="w-full sm:w-auto">
                Clear filters
            </Button>
        </div>
    );
}

export default FilterBar;
