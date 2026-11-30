import { describe, expect, it } from 'vitest'
import words from '../../content/course-words.json'
import { units } from '../../content/course'
import { assess, PlacementSession, placementText } from './placement'

const text = placementText(units, words)
const lessonIds = units.flatMap((u) => u.lessons).map((l) => l.id)

describe('placement test', () => {
  it('covers every taught key at least twice', () => {
    for (const lesson of units.flatMap((u) => u.lessons)) {
      if (lesson.review || lesson.shift) continue
      for (const k of lesson.keys) expect(text.split(k).length - 1, `key ${k}`).toBeGreaterThanOrEqual(2)
    }
    expect(text).toMatch(/[A-Z]/)
  })

  it('passes the whole course for a clean run through all the text', () => {
    const s = new PlacementSession(text, () => 0)
    for (const c of text) s.press(c)
    expect(assess(s.track, units).passed).toEqual(lessonIds)
  })

  it('stops at the first lesson whose keys were missed', () => {
    const s = new PlacementSession(text, () => 0)
    for (const c of text) {
      if (c === 's' || c === 'l') s.press('x')
      s.press(c)
    }
    const { passed, unitAccuracy } = assess(s.track, units)
    expect(passed).toEqual(['lesson-home-01', 'lesson-home-02'])
    expect(unitAccuracy.home).toBeLessThan(90)
  })

  it('does not pass lessons the player never reached', () => {
    const s = new PlacementSession(text, () => 0)
    for (const c of text.slice(0, 12)) s.press(c)
    expect(assess(s.track, units).passed.length).toBeLessThan(3)
  })
})
