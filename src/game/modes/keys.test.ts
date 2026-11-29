import { describe, expect, it } from 'vitest'
import course from '../../content/lessons.json'
import words from '../../content/course-words.json'
import { keyForChar } from '../keyboard'
import { buildLesson, keysBefore, KeysSession, type UnitDef } from './keys'

const units = course.units as UnitDef[]
const lessons = units.flatMap((u) => u.lessons)

describe('buildLesson', () => {
  it.each(lessons.map((l) => [l.id, l] as const))('%s builds three typable phases from known keys only', (_, lesson) => {
    const known = keysBefore(units, lesson.id)
    const phases = buildLesson(lesson, known, words)
    expect(phases).toHaveLength(3)
    const allowed = new Set([...known, ...lesson.keys, ' '])
    for (const { text } of phases) {
      expect(text.length).toBeGreaterThanOrEqual(15)
      expect(text).not.toMatch(/^ | $|  /)
      for (const c of text) {
        expect(keyForChar(c), `untypable "${c}"`).toBeDefined()
        const ok = allowed.has(c) || (lesson.shift && allowed.has(c.toLowerCase()))
        expect(ok, `"${c}" not learned yet in ${lesson.id}`).toBe(true)
      }
    }
  })

  it.each(lessons.filter((l) => !l.review && /[a-z]/.test(l.keys)).map((l) => [l.id, l] as const))(
    '%s practises its new letters in the word phase',
    (_, lesson) => {
      const [, , phase3] = buildLesson(lesson, keysBefore(units, lesson.id), words)
      expect([...lesson.keys].filter((k) => /[a-z]/.test(k)).some((k) => phase3.text.includes(k))).toBe(true)
    },
  )

  it('is deterministic for a lesson', () => {
    const lesson = lessons[2]
    const known = keysBefore(units, lesson.id)
    expect(buildLesson(lesson, known, words)).toEqual(buildLesson(lesson, known, words))
  })

  it('uses real words once enough keys are known', () => {
    const lesson = units.find((u) => u.id === 'top')!.lessons[4]
    const [, , phase3] = buildLesson(lesson, keysBefore(units, lesson.id), words)
    expect(phase3.text.split(' ').some((w) => words.includes(w))).toBe(true)
  })
})

describe('KeysSession', () => {
  const phases = [
    { name: 'a', text: 'fj' },
    { name: 'b', text: 'F' },
  ]

  it('advances on correct keys and counts mistakes without advancing', () => {
    let t = 0
    const s = new KeysSession(phases, () => t)
    expect(s.press('f')).toEqual({ kind: 'correct' })
    expect(s.press('k')).toEqual({ kind: 'wrong', expected: 'j', actual: 'k' })
    expect(s.target).toBe('j')
    s.press('j')
    expect(s.phase).toBe(1)
    t = 12000
    s.press('F', (side) => side === 'right')
    expect(s.finished).toBe(true)
    expect(s.result()).toEqual({ completed: 1, accuracy: 75, wpm: 3, mistakes: 1 })
  })

  it('requires the Shift on the opposite hand for capitals', () => {
    const s = new KeysSession([{ name: 'x', text: 'F' }], () => 0)
    expect(s.press('F', (side) => side === 'left')).toEqual({ kind: 'wrong-shift', expected: 'F', shiftSide: 'right' })
    expect(s.press('F', (side) => side === 'right')).toEqual({ kind: 'correct' })
  })
})
