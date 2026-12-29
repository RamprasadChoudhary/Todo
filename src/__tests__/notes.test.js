import { NOTES_KEY, loadNotes, makeNote } from '../utils/notes'

const store = (value) => localStorage.setItem(NOTES_KEY, JSON.stringify(value))

beforeEach(() => {
  localStorage.clear()
})

afterEach(() => {
  jest.restoreAllMocks()
})

describe('loadNotes', () => {
  test('returns no notes when nothing is saved', () => {
    expect(loadNotes()).toEqual([])
  })

  test.each([
    ['broken JSON', '{nope'],
    ['null', 'null'],
    ['a number', '7'],
    ['an object', '{"text":"A"}'],
  ])('returns no notes for %s', (_label, raw) => {
    localStorage.setItem(NOTES_KEY, raw)
    expect(loadNotes()).toEqual([])
  })

  test('returns no notes when storage cannot be read', () => {
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(loadNotes()).toEqual([])
  })

  test('keeps valid notes in order, with string or number ids, and drops extra fields', () => {
    store([
      { id: 'a', text: 'First', createdAt: 1000, extra: true },
      { id: 0, text: 'Second', createdAt: 0 },
    ])
    expect(loadNotes()).toEqual([
      { id: 'a', text: 'First', createdAt: 1000 },
      { id: 0, text: 'Second', createdAt: 0 },
    ])
  })

  test('drops invalid entries', () => {
    store([null, 'text', 5, ['x'], {}, { text: 7 }, { text: ' \n ' }, { id: 1, text: 'Good', createdAt: 1 }])
    expect(loadNotes()).toEqual([{ id: 1, text: 'Good', createdAt: 1 }])
  })

  test.each([
    ['missing', undefined],
    ['null', null],
    ['an object', {}],
  ])('replaces an id that is %s', (_label, id) => {
    store([{ id, text: 'A', createdAt: 1 }])
    expect(loadNotes()).toEqual([{ id: expect.stringMatching(/.+/), text: 'A', createdAt: 1 }])
  })

  test.each([
    ['missing', undefined],
    ['text', '2025-01-01'],
    ['out of range', 1e20],
  ])('replaces a date that is %s', (_label, createdAt) => {
    jest.spyOn(Date, 'now').mockReturnValue(5000)
    store([{ id: 1, text: 'A', createdAt }])
    expect(loadNotes()).toEqual([{ id: 1, text: 'A', createdAt: 5000 }])
  })
})

describe('makeNote', () => {
  test('trims outer spaces, keeps line breaks and stamps the time', () => {
    jest.spyOn(Date, 'now').mockReturnValue(5000)
    expect(makeNote('  one\n\n two \n')).toEqual({
      id: expect.any(String),
      text: 'one\n\n two',
      createdAt: 5000,
    })
  })

  test('gives each note its own id', () => {
    expect(makeNote('A').id).not.toBe(makeNote('A').id)
  })
})
