import { describe, expect, it } from 'vitest'
import { isoWeek, weekRange } from './leaderboard'

describe('isoWeek', () => {
  it('numbers weeks from the one holding the first Thursday', () => {
    expect(isoWeek(new Date(2026, 10, 30))).toBe('2026-W49')
    expect(isoWeek(new Date(2026, 0, 1))).toBe('2026-W01')
    // 2027-01-01 is a Friday, so it still belongs to the last week of 2026.
    expect(isoWeek(new Date(2027, 0, 1))).toBe('2026-W53')
  })

  it('starts weeks on Monday', () => {
    const [mon, sun] = weekRange(new Date(2026, 11, 3))
    expect([mon.getDate(), sun.getDate()]).toEqual([30, 6])
    expect(isoWeek(mon)).toBe(isoWeek(sun))
  })
})
