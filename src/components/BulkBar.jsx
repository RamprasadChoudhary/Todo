import { useEffect, useRef } from "react";

function BulkBar({ shownCount, selectedCount, onToggleAll, onComplete, onDelete }) {
    const boxRef = useRef(null)
    const allSelected = selectedCount > 0 && selectedCount === shownCount
    const someSelected = selectedCount > 0 && selectedCount < shownCount

    useEffect(() => {
        if (boxRef.current) boxRef.current.indeterminate = someSelected
    }, [someSelected])

    const none = selectedCount === 0

    return (
        <div className="flex flex-wrap items-center gap-3 mb-4 text-sm">
            <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                    ref={boxRef}
                    type="checkbox"
                    checked={allSelected}
                    onChange={onToggleAll}
                />
                Select all shown
            </label>
            <span>{`${selectedCount} selected`}</span>
            <button
                type="button"
                onClick={onComplete}
                disabled={none}
                className="rounded-lg px-3 py-1 bg-green-600 text-white disabled:opacity-50"
            >
                Complete selected
            </button>
            <button
                type="button"
                onClick={onDelete}
                disabled={none}
                className="rounded-lg px-3 py-1 bg-red-600 text-white disabled:opacity-50"
            >
                Delete selected
            </button>
        </div>
    );
}

export default BulkBar;
