import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../App'

const link = (name) => screen.getByRole('link', { name })

function mockMatchMedia(dark) {
  const listeners = new Set()
  const mql = {
    matches: dark,
    media: '(prefers-color-scheme: dark)',
    addEventListener: (_type, fn) => listeners.add(fn),
    removeEventListener: (_type, fn) => listeners.delete(fn),
  }
  window.matchMedia = jest.fn(() => mql)
  return {
    change(nextDark) {
      mql.matches = nextDark
      listeners.forEach((fn) => fn({ matches: nextDark }))
    },
  }
}

beforeEach(() => {
  localStorage.clear()
  window.location.hash = ''
  document.documentElement.classList.remove('dark')
})

afterEach(() => {
  delete window.matchMedia
})

describe('Navigation', () => {
  test('the default page is Today and its link is current', () => {
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: 'Today' })).toBeInTheDocument()
    expect(link('Today')).toHaveAttribute('aria-current', 'page')
    expect(link('Tasks')).not.toHaveAttribute('aria-current')
  })

  test('an unknown hash also shows Today', () => {
    window.location.hash = '#/nope'
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: 'Today' })).toBeInTheDocument()
  })

  test('nav has the six links with hash hrefs, and the skip link points to #main', () => {
    render(<App />)
    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(nav).toBeInTheDocument()
    const expected = [
      ['Today', '#/today'],
      ['Tasks', '#/tasks'],
      ['Notes', '#/notes'],
      ['Progress', '#/progress'],
      ['History', '#/history'],
      ['Settings', '#/settings'],
    ]
    expected.forEach(([name, href]) => expect(link(name)).toHaveAttribute('href', href))
    const skip = link('Skip to main content')
    expect(skip).toHaveAttribute('href', '#main')
    expect(document.body.querySelector('a')).toBe(skip)
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main')
  })

  test.each([
    ['Tasks', '#/tasks'],
    ['Notes', '#/notes'],
    ['Progress', '#/progress'],
    ['History', '#/history'],
    ['Settings', '#/settings'],
  ])('clicking %s shows that page and moves focus to its h1', async (name, hash) => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(link(name))
    const h1 = screen.getByRole('heading', { level: 1, name })
    expect(h1).toHaveFocus()
    expect(link(name)).toHaveAttribute('aria-current', 'page')
    expect(link('Today')).not.toHaveAttribute('aria-current')
    expect(window.location.hash).toBe(hash)
  })

  test('opening another page mounts a fresh fade-in wrapper and still focuses the h1', async () => {
    const user = userEvent.setup()
    render(<App />)
    const before = screen.getByRole('main').firstElementChild

    await user.click(link('Tasks'))

    const after = screen.getByRole('main').firstElementChild
    expect(after).toHaveClass('animate-fade-in')
    // A new element means the animation replays.
    expect(after).not.toBe(before)
    expect(screen.getByRole('heading', { level: 1, name: 'Tasks' })).toHaveFocus()
  })

  test('the skip link moves focus to main without changing the page', async () => {
    window.location.hash = '#/tasks'
    const user = userEvent.setup()
    render(<App />)
    await user.click(link('Skip to main content'))
    expect(screen.getByRole('main')).toHaveFocus()
    expect(screen.getByRole('heading', { level: 1, name: 'Tasks' })).toBeInTheDocument()
  })

  test('the first page does not steal focus on load', () => {
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: 'Today' })).not.toHaveFocus()
  })
})

describe('Theme', () => {
  const themeButton = () => screen.getByRole('button', { name: /^Switch to (dark|light) theme$/ })

  test('follows the device when nothing is saved', () => {
    const media = mockMatchMedia(true)
    render(<App />)
    expect(document.documentElement).toHaveClass('dark')
    expect(themeButton()).toHaveAccessibleName('Switch to light theme')
    expect(themeButton()).toHaveAttribute('aria-pressed', 'true')
    // A device change is followed live while nothing is saved.
    act(() => media.change(false))
    expect(document.documentElement).not.toHaveClass('dark')
    expect(localStorage.getItem('todoTheme')).toBeNull()
  })

  test('the header switch saves the choice and it is applied after remount', async () => {
    mockMatchMedia(false)
    const user = userEvent.setup()
    const { unmount } = render(<App />)
    expect(document.documentElement).not.toHaveClass('dark')
    expect(themeButton()).toHaveAttribute('aria-pressed', 'false')

    await user.click(screen.getByRole('button', { name: 'Switch to dark theme' }))
    expect(localStorage.getItem('todoTheme')).toBe('dark')
    expect(document.documentElement).toHaveClass('dark')

    unmount()
    document.documentElement.classList.remove('dark')
    render(<App />)
    expect(document.documentElement).toHaveClass('dark')

    await user.click(screen.getByRole('button', { name: 'Switch to light theme' }))
    expect(localStorage.getItem('todoTheme')).toBe('light')
    expect(document.documentElement).not.toHaveClass('dark')
  })

  test('a saved light wins over a dark device', () => {
    mockMatchMedia(true)
    localStorage.setItem('todoTheme', 'light')
    render(<App />)
    expect(document.documentElement).not.toHaveClass('dark')
  })

  test('with no matchMedia and an invalid saved value it falls back to light without crashing', () => {
    expect(window.matchMedia).toBeUndefined()
    localStorage.setItem('todoTheme', 'neon')
    render(<App />)
    expect(document.documentElement).not.toHaveClass('dark')
    expect(screen.getByRole('button', { name: 'Switch to dark theme' })).toBeInTheDocument()
    expect(localStorage.getItem('todoTheme')).toBeNull()
  })

  test('with an invalid saved value and a dark device it follows the device', () => {
    mockMatchMedia(true)
    localStorage.setItem('todoTheme', 'neon')
    render(<App />)
    expect(document.documentElement).toHaveClass('dark')
  })
})
