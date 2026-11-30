import { describe, expect, it } from 'vitest'
import { PassageSession, passageLimitMs } from './passage'
import { COUNTDOWN_MS, RaceSession } from './race'

describe('RaceSession', () => {
  // 60 WPM is 5 characters per second; a 50-character text takes that car 10 seconds.
  const text = 'a'.repeat(50)

  it('ignores keys during the countdown', () => {
    let t = 0
    const race = new RaceSession(text, [60, 30, 15], () => t)
    expect(race.press('a')).toBeUndefined()
    t = COUNTDOWN_MS
    expect(race.press('a')).toBe('correct')
  })

  it('ranks the player behind the cars that finished first', () => {
    let t = COUNTDOWN_MS
    const race = new RaceSession(text, [60, 30, 15], () => t)
    t += 15000
    for (const c of text) race.press(c)
    expect(race.finished).toBe(true)
    expect(race.result()).toMatchObject({ completed: 1, rank: 2 })
  })

  it('wins when the player finishes before every AI car', () => {
    let t = COUNTDOWN_MS
    const race = new RaceSession(text, [60, 30, 15], () => t)
    t += 5000
    for (const c of text) race.press(c)
    expect(race.result().rank).toBe(1)
  })
})

describe('PassageSession', () => {
  it('allows 60% of the target speed, rounded up to 5 seconds', () => {
    // 15 WPM × 0.6 = 9 WPM = 0.75 characters per second; 100 characters take 133.3 s.
    expect(passageLimitMs('x'.repeat(100), 15)).toBe(135000)
  })

  it('starts the clock on the first key and fails when time runs out', () => {
    let t = 0
    const s = new PassageSession('abc', 60, () => t)
    t = 99999
    expect(s.leftMs).toBe(s.limitMs)
    s.press('a')
    t += s.limitMs
    s.update()
    expect(s.finished).toBe(true)
    expect(s.result().completed).toBe(0)
  })
})
