import { newId } from './task'

export const NOTES_KEY = 'todoNotes'

const isValidTime = (v) => Number.isFinite(v) && !Number.isNaN(new Date(v).getTime())

// Bad ids and dates are replaced so a damaged entry cannot crash the page.
export function loadNotes() {
  try {
    const parsed = JSON.parse(localStorage.getItem(NOTES_KEY))
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((item) => item !== null && typeof item === 'object' && !Array.isArray(item))
      .filter((item) => typeof item.text === 'string' && item.text.trim() !== '')
      .map(({ id, text, createdAt }) => ({
        id: typeof id === 'string' || typeof id === 'number' ? id : newId(),
        text,
        createdAt: isValidTime(createdAt) ? createdAt : Date.now(),
      }))
  } catch {
    return []
  }
}

export function makeNote(text) {
  return { id: newId(), text: text.trim(), createdAt: Date.now() }
}
