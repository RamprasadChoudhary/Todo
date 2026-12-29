import { useEffect, useRef } from "react";
import Button from "./ui/Button";

function BulkBar({ shownCount, selectedCount, onToggleAll, onComplete, onDelete }) {
    const boxRef = useRef(null)
    const allSelected = selectedCount > 0 && selectedCount === shownCount
    const someSelected = selectedCount > 0 && selectedCount < shownCount

    useEffect(() => {
        if (boxRef.current) boxRef.current.indeterminate = someSelected
    }, [someSelected])

    const none = selectedCount === 0

    return (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-surface px-4 py-2 text-sm">
            <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 font-medium text-text">
                <input
                    ref={boxRef}
                    type="checkbox"
                    className="h-4 w-4 cursor-pointer accent-primary"
                    checked={allSelected}
                    onChange={onToggleAll}
                />
                Select all shown
            </label>
            <span className="text-muted">{`${selectedCount} selected`}</span>
            <div className="ml-auto flex flex-wrap gap-2">
                <Button size="sm" onClick={onComplete} disabled={none}>
                    Complete selected
                </Button>
                <Button size="sm" variant="danger" onClick={onDelete} disabled={none}>
                    Delete selected
                </Button>
            </div>
        </div>
    );
}

export default BulkBar;
