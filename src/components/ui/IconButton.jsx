import Icon from './Icons'
import { focusRing } from './styles'

const TONES = {
    neutral: 'text-muted hover:text-text hover:bg-surface-2',
    danger: 'text-muted hover:text-danger hover:bg-danger/10',
}

// `label` is required: it is the accessible name, the icon is hidden.
function IconButton({ label, icon, tone = 'neutral', type = 'button', className = '', ...props }) {
    return (
        <button
            type={type}
            aria-label={label}
            title={label}
            className={`inline-flex h-11 w-11 md:h-9 md:w-9 shrink-0 items-center justify-center rounded-xl border border-transparent duration-150 disabled:cursor-not-allowed disabled:opacity-40 ${TONES[tone] ?? TONES.neutral} ${focusRing} ${className}`}
            {...props}
        >
            <Icon name={icon} />
        </button>
    )
}

export default IconButton
