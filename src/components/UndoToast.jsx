import Button from "./ui/Button";

// Sits above the mobile bottom nav (bottom-20) and near the bottom from md up.
function UndoToast({ title, onUndo }) {
    return (
        <div
            role="status"
            className="fixed bottom-20 md:bottom-4 left-1/2 z-40 -translate-x-1/2 flex max-w-[calc(100vw-2rem)] items-center gap-3 rounded-2xl border border-border bg-text px-4 py-2 text-canvas shadow-lg animate-toast-in"
        >
            <span className="min-w-0 truncate">Deleted &quot;{title}&quot;</span>
            <Button size="sm" onClick={onUndo}>
                Undo
            </Button>
        </div>
    );
}

export default UndoToast;
