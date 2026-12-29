import { forwardRef } from 'react'

// The h1 can take focus (tabIndex -1) so focus moves to it after navigation.
const PageHeader = forwardRef(function PageHeader({ title, description, actions }, ref) {
    return (
        <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
                <h1 ref={ref} tabIndex={-1} className="text-2xl sm:text-3xl font-bold tracking-tight text-text">
                    {title}
                </h1>
                {description && <p className="mt-1 text-sm text-muted">{description}</p>}
            </div>
            {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </header>
    )
})

export default PageHeader
