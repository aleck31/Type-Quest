import { describe, expect, it } from 'vitest'
import { segments, TextTrack } from '../typing'
import { WordsSession } from './words'

const words = [
  { w: 'sun', zh: '太阳' },
  { w: 'leaf', zh: '叶子' },
]

describe('WordsSession', () => {
  it('advances word by word and finishes with accuracy and combo', () => {
    let t = 0
    const s = new WordsSession(words, () => t)
    for (const c of 'sun') s.press(c)
    expect(s.current?.w).toBe('leaf')
    expect(s.combo).toBe(1)
    s.press('x')
    expect(s.combo).toBe(0)
    t = 60000
    for (const c of 'leaf') s.press(c)
    expect(s.finished).toBe(true)
    expect(s.result()).toEqual({ completed: 1, accuracy: 87.5, wpm: 1, mistakes: 1 })
  })
})

describe('segments', () => {
  it('marks a past error with the wrong key and the pending wrong key on the cursor', () => {
    const track = new TextTrack('abc')
    track.press('x')
    track.press('a')
    track.press('z')
    expect(segments(track)).toEqual([
      { kind: 'mistyped', text: 'a', wrong: 'x' },
      { kind: 'current', text: 'b', wrong: 'z' },
      { kind: 'pending', text: 'c' },
    ])
  })
})

describe('TextTrack in free mode', () => {
  it('leaves a wrong character in place, moves on, and lets Backspace fix it', () => {
    const track = new TextTrack('cat', 'free')
    expect(track.press('x')).toBe('wrong')
    expect(track.index).toBe(1)
    expect(segments(track)[0]).toEqual({ kind: 'mistyped', text: 'c', wrong: 'x' })
    expect(track.backspace()).toBe(true)
    track.press('c')
    expect(segments(track)[0]).toEqual({ kind: 'typed', text: 'c' })
    // The corrected miss still counts as a mistake.
    expect(track.mistakes).toBe(1)
  })

  it('finishes with uncorrected errors left in the text', () => {
    const track = new TextTrack('ab', 'free')
    track.press('a')
    track.press('x')
    expect(track.done).toBe(true)
    expect(track.entered.size).toBe(1)
  })

  it('ignores Backspace in strict mode', () => {
    const track = new TextTrack('ab')
    track.press('a')
    expect(track.backspace()).toBe(false)
    expect(track.index).toBe(1)
  })
})
