import { describe, expect, it } from 'vitest'
import { starsFor, type StarRules } from './stars'

const passage: StarRules = [
  [{ metric: 'completed', min: 1 }],
  [{ metric: 'wpm', min: 20 }],
  [{ metric: 'wpm', min: 20 }, { metric: 'accuracy', min: 95 }],
]

const race: StarRules = [
  [{ metric: 'rank', max: 3 }],
  [{ metric: 'rank', max: 2 }],
  [{ metric: 'rank', max: 1 }],
]

describe('starsFor', () => {
  it('awards stars in order as conditions are met', () => {
    expect(starsFor({ completed: 0 }, passage)).toBe(0)
    expect(starsFor({ completed: 1, wpm: 15, accuracy: 99 }, passage)).toBe(1)
    expect(starsFor({ completed: 1, wpm: 24, accuracy: 90 }, passage)).toBe(2)
    expect(starsFor({ completed: 1, wpm: 24, accuracy: 96 }, passage)).toBe(3)
  })

  it('does not award a later star when an earlier one is missed', () => {
    const rules: StarRules = [[{ metric: 'completed', min: 1 }], [{ metric: 'hpPercent', min: 50 }], [{ metric: 'mistakes', max: 0 }]]
    expect(starsFor({ completed: 1, hpPercent: 30, mistakes: 0 }, rules)).toBe(1)
  })

  it('supports upper bounds such as a finishing place', () => {
    expect(starsFor({ rank: 4 }, race)).toBe(0)
    expect(starsFor({ rank: 2 }, race)).toBe(2)
    expect(starsFor({ rank: 1 }, race)).toBe(3)
  })

  it('treats a missing metric as not met', () => {
    expect(starsFor({ completed: 1 }, passage)).toBe(1)
  })
})
