function Card({ title, actions, className = '', children, ...props }) {
    return (
        <section
            className={`rounded-2xl border border-border bg-surface p-4 sm:p-5 shadow-sm ${className}`}
            {...props}
        >
            {(title || actions) && (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    {title && <h2 className="text-base font-semibold text-text">{title}</h2>}
                    {actions}
                </div>
            )}
            {children}
        </section>
    )
}

export default Card
