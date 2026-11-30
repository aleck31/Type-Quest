import { describe, expect, it } from 'vitest'
import { levelFor, rankFor, streak, totalXp } from './growth'
import { emptyProgress, mergeProgress, recordResult } from './progress'

describe('growth', () => {
  it('earns experience per finished play and per star', () => {
    let p = recordResult(emptyProgress(), 'plant-01', 2, { wpm: 20, accuracy: 96 })
    p = recordResult(p, 'plant-01', 3, { wpm: 22, accuracy: 98 })
    expect(totalXp(p)).toBe(2 * 10 + 3 * 10)
  })

  it('does not count a level twice when merging copies of the same progress', () => {
    const p = recordResult(emptyProgress(), 'plant-01', 3, { wpm: 20 })
    expect(totalXp(mergeProgress(p, p))).toBe(totalXp(p))
  })

  it('takes 100 × n experience to finish level n', () => {
    expect(levelFor(0)).toEqual({ level: 1, into: 0, need: 100 })
    expect(levelFor(99).level).toBe(1)
    expect(levelFor(100)).toEqual({ level: 2, into: 0, need: 200 })
    expect(levelFor(350)).toEqual({ level: 3, into: 50, need: 300 })
  })

  it('ranks by the best speed at 95% accuracy or better', () => {
    let p = recordResult(emptyProgress(), 'race-01', 1, { wpm: 40, accuracy: 90 })
    expect(rankFor(p)).toBeUndefined()
    p = recordResult(p, 'race-01', 1, { wpm: 27, accuracy: 96 })
    expect(rankFor(p)).toEqual({ name: '黄金', wpm: 27 })
  })

  it('counts consecutive days ending today or yesterday', () => {
    let p = emptyProgress()
    for (const day of [1, 2, 3, 5, 6]) p = recordResult(p, 'plant-01', 1, {}, new Date(2026, 11, day))
    expect(streak(p, new Date(2026, 11, 6))).toBe(2)
    expect(streak(p, new Date(2026, 11, 7))).toBe(2)
    expect(streak(p, new Date(2026, 11, 8))).toBe(0)
    expect(streak(p, new Date(2026, 11, 3))).toBe(3)
  })
})
