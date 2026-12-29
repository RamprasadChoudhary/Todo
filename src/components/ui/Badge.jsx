const TONES = {
    neutral: 'bg-surface-2 text-muted border-border',
    high: 'bg-danger/10 text-danger border-danger/30',
    medium: 'bg-warning/10 text-warning border-warning/30',
    low: 'bg-surface-2 text-muted border-border',
    danger: 'bg-danger text-canvas border-transparent',
    success: 'bg-success/10 text-success border-success/30',
    info: 'bg-primary/10 text-primary border-primary/30',
}

function Badge({ tone = 'neutral', className = '', children }) {
    return (
        <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${TONES[tone] ?? TONES.neutral} ${className}`}
        >
            {children}
        </span>
    )
}

export default Badge
