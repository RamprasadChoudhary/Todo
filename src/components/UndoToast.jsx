function UndoToast({ title, onUndo }) {
    return (
        <div
            role="status"
            className="fixed bottom-4 left-1/2 -translate-x-1/2 rounded-lg bg-gray-900 text-white px-4 py-2 shadow-lg flex gap-3 items-center"
        >
            <span>Deleted &quot;{title}&quot;</span>
            <button
                type="button"
                onClick={onUndo}
                className="rounded-lg px-3 py-1 bg-green-600 text-white shrink-0"
            >
                Undo
            </button>
        </div>
    );
}

export default UndoToast;
