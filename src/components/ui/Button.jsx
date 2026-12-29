import { focusRing } from './styles'

const VARIANTS = {
    primary: 'bg-primary text-primary-contrast hover:bg-primary/90 border border-transparent',
    secondary: 'bg-surface text-text border border-border hover:bg-surface-2',
    ghost: 'bg-transparent text-text border border-transparent hover:bg-surface-2',
    danger: 'bg-danger text-canvas hover:bg-danger/90 border border-transparent',
}

const SIZES = {
    sm: 'min-h-11 md:min-h-9 px-3 text-sm',
    md: 'min-h-11 px-4 text-sm',
}

function Button({ variant = 'primary', size = 'md', type = 'button', className = '', children, ...props }) {
    return (
        <button
            type={type}
            className={`inline-flex items-center justify-center gap-2 rounded-xl font-medium shrink-0 duration-150 disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant] ?? VARIANTS.primary} ${SIZES[size] ?? SIZES.md} ${focusRing} ${className}`}
            {...props}
        >
            {children}
        </button>
    )
}

export default Button
