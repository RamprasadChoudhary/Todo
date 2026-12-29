export const THEME_KEY = 'todoTheme'
export const THEME_PREFS = ['system', 'light', 'dark']

export function loadThemePref() {
  try {
    const value = localStorage.getItem(THEME_KEY)
    return value === 'light' || value === 'dark' ? value : 'system'
  } catch {
    return 'system'
  }
}

// jsdom has no matchMedia, so the guard is required.
export function systemPrefersDark() {
  if (typeof window === 'undefined') return false
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false
}

export function resolveTheme(pref, systemDark) {
  if (pref === 'light' || pref === 'dark') return pref
  return systemDark ? 'dark' : 'light'
}
