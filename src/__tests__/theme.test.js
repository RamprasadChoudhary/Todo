import { THEME_KEY, loadThemePref, resolveTheme, systemPrefersDark } from '../utils/theme'

afterEach(() => {
  localStorage.clear()
  delete window.matchMedia
})

describe('theme utils', () => {
  test('loadThemePref accepts light and dark; anything else is system', () => {
    expect(loadThemePref()).toBe('system')
    localStorage.setItem(THEME_KEY, 'dark')
    expect(loadThemePref()).toBe('dark')
    localStorage.setItem(THEME_KEY, 'light')
    expect(loadThemePref()).toBe('light')
    localStorage.setItem(THEME_KEY, 'purple')
    expect(loadThemePref()).toBe('system')
  })

  test('systemPrefersDark is false without matchMedia (plain jsdom)', () => {
    expect(window.matchMedia).toBeUndefined()
    expect(systemPrefersDark()).toBe(false)
  })

  test('systemPrefersDark reads matchMedia', () => {
    window.matchMedia = jest.fn().mockReturnValue({ matches: true })
    expect(systemPrefersDark()).toBe(true)
    expect(window.matchMedia).toHaveBeenCalledWith('(prefers-color-scheme: dark)')
  })

  test('resolveTheme: a saved choice wins, system follows the device', () => {
    expect(resolveTheme('light', true)).toBe('light')
    expect(resolveTheme('dark', false)).toBe('dark')
    expect(resolveTheme('system', true)).toBe('dark')
    expect(resolveTheme('system', false)).toBe('light')
  })
})
