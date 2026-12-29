import { useEffect, useRef } from "react";
import IconButton from "./ui/IconButton";
import Icon from "./ui/Icons";
import { focusRing } from "./ui/styles";
import { routePath } from "../hooks/useHashRoute";

const NAV_ITEMS = [
    { route: "today", label: "Today", icon: "today" },
    { route: "tasks", label: "Tasks", icon: "list" },
    { route: "notes", label: "Notes", icon: "note" },
    { route: "progress", label: "Progress", icon: "chart" },
    { route: "history", label: "History", icon: "clock" },
    { route: "settings", label: "Settings", icon: "gear" },
];

// Links are not in a <ul>: list items would mix with page content lists.
// One set of links: a bottom bar on phones, a sidebar from md up.
function NavLink({ item, current, onNavigate }) {
    const active = current === item.route
    const base =
        "flex flex-1 flex-col items-center justify-center gap-0.5 min-h-14 rounded-xl px-1 text-[11px] font-medium md:flex-none md:flex-row md:justify-start md:gap-3 md:min-h-11 md:px-3 md:text-sm"
    const tone = active
        ? "bg-primary/10 text-primary"
        : "text-muted hover:text-text hover:bg-surface-2"
    return (
        <a
            href={routePath(item.route)}
            aria-current={active ? "page" : undefined}
            onClick={(e) => {
                e.preventDefault()
                onNavigate(item.route)
            }}
            className={`${base} ${tone} duration-150 ${focusRing}`}
        >
            <Icon name={item.icon} className="h-5 w-5 shrink-0" />
            <span>{item.label}</span>
        </a>
    )
}

function AppShell({ route, navigate, theme, onToggleTheme, children }) {
    const mainRef = useRef(null)
    const firstRender = useRef(true)

    // Move focus to the new page heading, but not on first load.
    useEffect(() => {
        if (firstRender.current) {
            firstRender.current = false
            return
        }
        const heading = mainRef.current?.querySelector("h1")
        if (heading) heading.focus()
        else mainRef.current?.focus()
    }, [route])

    const isDark = theme === "dark"

    return (
        <div className="min-h-screen bg-canvas text-text">
            <a
                href="#main"
                onClick={(e) => {
                    // A hash link would change the page route; move focus directly.
                    e.preventDefault()
                    mainRef.current?.focus()
                }}
                className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-primary focus:px-4 focus:py-3 focus:text-primary-contrast focus:shadow-lg"
            >
                Skip to main content
            </a>
            <header className="sticky top-0 z-30 border-b border-border bg-surface/90 backdrop-blur pt-[env(safe-area-inset-top)]">
                <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4">
                    <div className="flex items-center gap-2 text-lg font-bold tracking-tight">
                        <span aria-hidden="true" className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-contrast">
                            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" focusable="false">
                                <path d="M5 12l5 5L20 7" />
                            </svg>
                        </span>
                        <span>Todo</span>
                    </div>
                    <IconButton
                        label={isDark ? "Switch to light theme" : "Switch to dark theme"}
                        aria-pressed={isDark}
                        icon={isDark ? "sun" : "moon"}
                        onClick={onToggleTheme}
                    />
                </div>
            </header>
            <div className="mx-auto flex max-w-6xl gap-6 px-4 md:px-6">
                <nav
                    aria-label="Main"
                    className="fixed inset-x-0 bottom-0 z-30 flex gap-1 border-t border-border bg-surface/95 px-2 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] backdrop-blur md:sticky md:top-14 md:inset-x-auto md:bottom-auto md:z-auto md:h-[calc(100vh-3.5rem)] md:w-56 md:shrink-0 md:flex-col md:border-t-0 md:bg-transparent md:px-0 md:py-6 md:backdrop-blur-none"
                >
                    {NAV_ITEMS.map((item) => (
                        <NavLink key={item.route} item={item} current={route} onNavigate={navigate} />
                    ))}
                </nav>
                <main
                    id="main"
                    ref={mainRef}
                    tabIndex={-1}
                    className="min-w-0 flex-1 pt-6 pb-28 md:pb-12 focus:outline-none"
                >
                    {/* The key remounts the wrapper so the fade replays on each page change. */}
                    <div key={route} className="animate-fade-in">{children}</div>
                </main>
            </div>
        </div>
    )
}

export default AppShell
