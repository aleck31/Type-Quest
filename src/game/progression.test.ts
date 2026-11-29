import { describe, expect, it } from 'vitest'
import type { WorldDef } from '../content/types'
import { emptyProgress, recordResult } from '../progress/progress'
import { levelStates, worldUnlocked } from './progression'

const level = (id: string) => ({ id, mode: 'words' as const, title: id, params: {}, stars: [[], [], []] as never })
const worlds: WorldDef[] = [
  { id: 'plant', name: '植物世界', levels: [level('plant-01'), level('plant-02')] },
  { id: 'magic', name: '魔法世界', levels: [level('magic-01')] },
]

describe('levelStates', () => {
  it('marks passed levels, the first unpassed one as current, and the rest locked', () => {
    const p = recordResult(emptyProgress(), 'plant-01', 1, {})
    expect(levelStates(['plant-01', 'plant-02', 'plant-03'], p)).toEqual(['passed', 'current', 'locked'])
  })

  it('does not count a zero-star attempt as passed', () => {
    const p = recordResult(emptyProgress(), 'plant-01', 0, {})
    expect(levelStates(['plant-01', 'plant-02'], p)).toEqual(['current', 'locked'])
  })
})

describe('worldUnlocked', () => {
  it('opens the next world after the previous world is cleared', () => {
    expect(worldUnlocked(worlds, 0, emptyProgress())).toBe(true)
    expect(worldUnlocked(worlds, 1, emptyProgress())).toBe(false)
    const cleared = recordResult(recordResult(emptyProgress(), 'plant-01', 2, {}), 'plant-02', 1, {})
    expect(worldUnlocked(worlds, 1, cleared)).toBe(true)
  })
})
