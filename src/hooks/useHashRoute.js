import { useEffect, useState } from 'react'

export const ROUTES = ['today', 'tasks', 'notes', 'progress', 'history', 'settings']
export const routePath = (route) => `#/${route}`

export function routeFromHash(hash) {
  const name = String(hash ?? '').replace(/^#\/?/, '')
  return ROUTES.includes(name) ? name : 'today'
}

// Hash-based pages, so static hosting needs no rewrite rules.
export default function useHashRoute() {
  const [route, setRoute] = useState(() => routeFromHash(window.location.hash))

  useEffect(() => {
    const onHashChange = () => setRoute(routeFromHash(window.location.hash))
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  // State is set right away: jsdom (and some browsers) fire hashchange later.
  const navigate = (next) => {
    const target = ROUTES.includes(next) ? next : 'today'
    if (window.location.hash !== routePath(target)) window.location.hash = routePath(target)
    setRoute(target)
  }

  return { route, navigate }
}
