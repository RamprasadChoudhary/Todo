import { useEffect, useState } from 'react'
import { THEME_KEY, loadThemePref, resolveTheme, systemPrefersDark } from '../utils/theme'

export default function useTheme() {
  const [pref, setPref] = useState(loadThemePref)
  const [systemDark, setSystemDark] = useState(systemPrefersDark)

  useEffect(() => {
    const mql = window.matchMedia?.('(prefers-color-scheme: dark)')
    if (!mql) return undefined
    const onChange = (e) => setSystemDark(e.matches)
    if (mql.addEventListener) mql.addEventListener('change', onChange)
    else if (mql.addListener) mql.addListener(onChange)
    return () => {
      if (mql.removeEventListener) mql.removeEventListener('change', onChange)
      else if (mql.removeListener) mql.removeListener(onChange)
    }
  }, [])

  const theme = resolveTheme(pref, systemDark)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    try {
      if (pref === 'system') localStorage.removeItem(THEME_KEY)
      else localStorage.setItem(THEME_KEY, pref)
    } catch {
      // Storage can be unavailable (private mode); the theme still applies.
    }
  }, [pref, theme])

  const toggle = () => setPref(theme === 'dark' ? 'light' : 'dark')

  return { pref, theme, setPref, toggle }
}
