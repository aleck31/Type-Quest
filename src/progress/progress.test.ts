import { beforeEach, describe, expect, it } from 'vitest'
import { emptyProgress, loadProgress, mergeProgress, recordResult, saveProgress, storageKey } from './progress'

describe('recordResult', () => {
  it('keeps the most stars and the best value of each metric', () => {
    let p = recordResult(emptyProgress(), 'plant-01', 3, { wpm: 30, accuracy: 92, mistakes: 4 })
    p = recordResult(p, 'plant-01', 2, { wpm: 34, accuracy: 90, mistakes: 6 })
    expect(p.levels['plant-01']).toMatchObject({ stars: 3, best: { wpm: 34, accuracy: 92, mistakes: 4 }, plays: 2 })
  })

  it('treats a lower finishing place as better', () => {
    let p = recordResult(emptyProgress(), 'race-02', 1, { rank: 3 })
    p = recordResult(p, 'race-02', 2, { rank: 2 })
    expect(p.levels['race-02'].best.rank).toBe(2)
  })
})

describe('mergeProgress', () => {
  it('combines guest progress into an account without losing better records', () => {
    const account = recordResult(emptyProgress(), 'plant-01', 3, { wpm: 40 })
    const guest = recordResult(recordResult(emptyProgress(), 'plant-01', 1, { wpm: 45 }), 'plant-02', 2, { wpm: 20 })
    const merged = mergeProgress(account, guest)
    expect(merged.levels['plant-01']).toMatchObject({ stars: 3, best: { wpm: 45 } })
    expect(merged.levels['plant-02'].stars).toBe(2)
  })
})

describe('loadProgress / saveProgress', () => {
  beforeEach(() => localStorage.clear())

  it('round-trips through storage, separately per user', () => {
    const p = recordResult(emptyProgress(), 'magic-01', 2, { accuracy: 97 })
    saveProgress(localStorage, p, 'user-a')
    expect(loadProgress(localStorage, 'user-a')).toEqual(p)
    expect(loadProgress(localStorage, 'user-b')).toEqual(emptyProgress())
    expect(loadProgress(localStorage)).toEqual(emptyProgress())
  })

  it('starts fresh on corrupt data or an unknown version', () => {
    localStorage.setItem(storageKey(), '{not json')
    expect(loadProgress(localStorage)).toEqual(emptyProgress())
    localStorage.setItem(storageKey(), JSON.stringify({ version: 99, levels: { x: { stars: 3 } } }))
    expect(loadProgress(localStorage)).toEqual(emptyProgress())
  })
})
