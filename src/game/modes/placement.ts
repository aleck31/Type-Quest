// Placement test: one minute of text that walks the course in order, then judges each lesson's keys by
// first-try accuracy. Lessons mastered from the start of the course count as passed.

import { keyForChar } from '../keyboard'
import type { PlayResult } from '../stars'
import { TextTrack, TypingStats, type Clock, type Hit } from '../typing'
import { buildLesson, keysBefore, type LessonDef, type UnitDef } from './keys'

export const PLACEMENT_MS = 60000
/** Progress record holding the latest placement speed and accuracy. */
export const PLACEMENT_ID = 'placement'
const MIN_SAMPLES = 2
const MIN_ACCURACY = 0.9

/** How many more times each of the lesson's keys must appear (for the Shift lesson, capitals as "A"). */
function lacking(lesson: LessonDef, groups: string[]): Map<string, number> {
  const text = groups.join(' ')
  const need = new Map<string, number>()
  if (lesson.shift) {
    const capitals = (text.match(/[A-Z]/g) ?? []).length
    if (capitals < MIN_SAMPLES) need.set('A', MIN_SAMPLES - capitals)
    return need
  }
  for (const k of lesson.keys) {
    const count = text.split(k).length - 1
    if (count < MIN_SAMPLES) need.set(k, MIN_SAMPLES - count)
  }
  return need
}

/**
 * A compact walk through the course so one minute reaches as far as the player can go: per lesson, the shortest
 * word from its word phase that uses a new key, then short key pairs until every new key has appeared twice.
 */
export function placementText(units: readonly UnitDef[], words: readonly string[]): string {
  const parts: string[] = []
  for (const lesson of units.flatMap((u) => u.lessons)) {
    if (lesson.review) continue
    const wordPhase = buildLesson(lesson, keysBefore(units, lesson.id), words)[2].text.split(' ')
    const picked: string[] = []
    for (const word of [...new Set(wordPhase)].sort((a, b) => a.length - b.length)) {
      const need = lacking(lesson, picked)
      if (need.size === 0 || picked.length >= 2) break
      if ([...word].some((c) => need.has(c) || (need.has('A') && /[A-Z]/.test(c)))) picked.push(word)
    }
    for (let need = lacking(lesson, picked); need.size > 0; need = lacking(lesson, picked)) {
      picked.push([...need.keys()].map((k) => (k === 'A' ? 'Go' : k)).join(''))
    }
    parts.push(...picked)
  }
  return parts.join(' ')
}

export class PlacementSession {
  readonly track: TextTrack
  readonly stats: TypingStats
  finished = false
  private readonly now: Clock
  private startedAt: number | undefined

  constructor(text: string, now: Clock) {
    this.track = new TextTrack(text)
    this.stats = new TypingStats(now)
    this.now = now
  }

  /** The minute starts with the first keystroke. */
  get leftMs(): number {
    return this.startedAt === undefined ? PLACEMENT_MS : Math.max(0, this.startedAt + PLACEMENT_MS - this.now())
  }

  update(): void {
    if (!this.finished && this.startedAt !== undefined && this.leftMs === 0) this.end()
  }

  press(char: string): Hit | undefined {
    if (this.finished) return undefined
    this.startedAt ??= this.now()
    const hit = this.track.press(char)
    if (hit === undefined) return undefined
    this.stats.hit(hit === 'correct')
    if (this.track.done) this.end()
    return hit
  }

  private end(): void {
    this.finished = true
    this.stats.finish()
  }

  result(): PlayResult {
    return { completed: 1, accuracy: this.stats.accuracy, wpm: this.stats.wpm, mistakes: this.stats.mistakes }
  }
}

interface Tally {
  seen: number
  missed: number
}

/** The lesson a typed character practises: capitals belong to the Shift lesson, other characters to the lesson that teaches their key. */
function lessonFor(char: string, lessons: readonly LessonDef[]): LessonDef | undefined {
  if (/[A-Z]/.test(char)) return lessons.find((l) => l.shift)
  const base = keyForChar(char)?.key.base
  return lessons.find((l) => !l.review && (l.keys.includes(char) || (base !== undefined && l.keys.includes(base))))
}

export interface Placement {
  /** Lessons mastered from the start of the course, in order. */
  passed: string[]
  /** First-try accuracy per unit, 0–100, for units that came up in the test. */
  unitAccuracy: Record<string, number>
}

export function assess(track: TextTrack, units: readonly UnitDef[]): Placement {
  const lessons = units.flatMap((u) => u.lessons)
  const byLesson = new Map<string, Tally>()
  const byUnit = new Map<string, Tally>()
  for (let i = 0; i < track.index; i++) {
    const char = track.text[i]
    if (char === ' ') continue
    const lesson = lessonFor(char, lessons)
    if (!lesson) continue
    const unit = units.find((u) => u.lessons.includes(lesson))!
    for (const [map, id] of [[byLesson, lesson.id], [byUnit, unit.id]] as const) {
      const t = map.get(id) ?? { seen: 0, missed: 0 }
      t.seen++
      if (track.missed.has(i)) t.missed++
      map.set(id, t)
    }
  }
  const mastered = (lesson: LessonDef): boolean => {
    if (lesson.review) {
      const unit = units.find((u) => u.lessons.includes(lesson))!
      return unit.lessons.filter((l) => !l.review).every(mastered)
    }
    const t = byLesson.get(lesson.id)
    return !!t && t.seen >= MIN_SAMPLES && (t.seen - t.missed) / t.seen >= MIN_ACCURACY
  }
  const passed: string[] = []
  for (const lesson of lessons) {
    if (!mastered(lesson)) break
    passed.push(lesson.id)
  }
  const unitAccuracy: Record<string, number> = {}
  for (const [id, t] of byUnit) unitAccuracy[id] = Math.round(((t.seen - t.missed) / t.seen) * 100)
  return { passed, unitAccuracy }
}
