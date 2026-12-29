import { useId } from "react";

// Same styling as TodoForm.jsx.
const inputClass =
    "w-full border border-black/10 rounded-lg px-3 outline-none duration-150 bg-white/20 py-1.5 text-inherit";
const labelClass = "block text-sm mb-1 text-left";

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
        <div className="flex flex-wrap items-end gap-3 mb-4">
            <div className="flex-[2] min-w-[12rem]">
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
                        <option key={value} value={value} className="text-black">{label}</option>
                    ))}
                </select>
            </div>
            <div className="flex-1 min-w-[7rem]">
                <label htmlFor={ids.priority} className={labelClass}>Priority filter</label>
                <select id={ids.priority} className={inputClass} value={view.priority} onChange={set("priority")}>
                    {PRIORITY_LABELS.map(([value, label]) => (
                        <option key={value} value={value} className="text-black">{label}</option>
                    ))}
                </select>
            </div>
            <div className="flex-1 min-w-[7rem]">
                <label htmlFor={ids.tag} className={labelClass}>Tag</label>
                <select id={ids.tag} className={inputClass} value={view.tag} onChange={set("tag")}>
                    <option value="all" className="text-black">All</option>
                    {tagOptions.map((tag) => (
                        <option key={tag} value={tag} className="text-black">{tag}</option>
                    ))}
                </select>
            </div>
            <div className="flex-1 min-w-[7rem]">
                <label htmlFor={ids.sort} className={labelClass}>Sort by</label>
                <select id={ids.sort} className={inputClass} value={view.sort} onChange={set("sort")}>
                    {SORT_LABELS.map(([value, label]) => (
                        <option key={value} value={value} className="text-black">{label}</option>
                    ))}
                </select>
            </div>
            <button
                type="button"
                onClick={onClear}
                disabled={!canClear}
                className="rounded-lg px-3 py-1.5 bg-gray-500 text-white shrink-0 disabled:opacity-50"
            >
                Clear filters
            </button>
        </div>
    );
}

export default FilterBar;
