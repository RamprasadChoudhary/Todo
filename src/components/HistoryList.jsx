import Badge from './ui/Badge'
import Button from './ui/Button'

const LABELS = { completed: 'Completed', deleted: 'Deleted' }

const BADGE_TONES = {
  completed: 'success',
  deleted: 'high',
}

function HistoryList({ history, onClear }) {
  if (history.length === 0) {
    return (
      <p className="rounded-2xl border border-border bg-surface py-10 text-center text-muted">No history yet</p>
    )
  }

  return (
    <div>
      <div className="flex justify-end mb-4">
        <Button variant="danger" size="sm" onClick={onClear}>
          Clear history
        </Button>
      </div>
      <ul className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {history.map((entry) => (
          <li key={entry.id} className="rounded-2xl border border-border bg-surface p-4 text-text shadow-sm">
            <Badge tone={BADGE_TONES[entry.action] ?? 'neutral'}>
              {LABELS[entry.action] ?? entry.action}
            </Badge>
            <p className="mt-2 break-words">{entry.text}</p>
            <time
              className="block mt-2 text-xs text-muted"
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
