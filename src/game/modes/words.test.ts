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
