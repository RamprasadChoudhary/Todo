const LABELS = { completed: 'Completed', deleted: 'Deleted' }

const BADGE_COLOURS = {
  completed: 'bg-green-100 text-green-800',
  deleted: 'bg-red-100 text-red-800',
}

function HistoryList({ history, onClear }) {
  if (history.length === 0) {
    return <p className="text-center text-white/80">No history yet</p>
  }

  return (
    <div>
      <div className="flex justify-end mb-4">
        <button
          type="button"
          className="rounded-lg px-3 py-1 bg-red-600 hover:bg-red-700 text-white text-sm"
          onClick={onClear}
        >
          Clear history
        </button>
      </div>
      <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {history.map((entry) => (
          <li key={entry.id} className="rounded-xl p-4 bg-white text-black shadow-md">
            <span
              className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${
                BADGE_COLOURS[entry.action] ?? 'bg-gray-100 text-gray-800'
              }`}
            >
              {LABELS[entry.action] ?? entry.action}
            </span>
            <p className="mt-2 break-words">{entry.text}</p>
            <time
              className="block mt-2 text-xs text-gray-600"
              dateTime={new Date(entry.at).toISOString()}
            >
              {new Date(entry.at).toLocaleString()}
            </time>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default HistoryList
