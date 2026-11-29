import type { StarRules } from '../game/stars'
import { buildLesson, keysBefore, type LessonDef, type Phase, type UnitDef } from '../game/modes/keys'
import type { Progress } from '../progress/progress'
import data from './lessons.json'
import words from './course-words.json'

export const units = data.units as UnitDef[]
export const lessons: readonly LessonDef[] = units.flatMap((u) => u.lessons)
export const lessonStars = data.stars as StarRules

export function lessonById(id: string): LessonDef | undefined {
  return lessons.find((l) => l.id === id)
}

/** 1-based position of the lesson in the whole course. */
export function lessonNumber(lesson: LessonDef): number {
  return lessons.indexOf(lesson) + 1
}

export function unitOf(lesson: LessonDef): UnitDef {
  return units.find((u) => u.lessons.includes(lesson))!
}

/** Short label for a lesson's new keys, e.g. "F J"; review and Shift lessons use a word instead. */
export function keysLabel(lesson: LessonDef): string {
  if (lesson.shift) return 'Shift'
  if (lesson.review) return unitOf(lesson).id === 'bottom' ? '全键盘' : unitOf(lesson).name
  return [...lesson.keys].map((k) => k.toUpperCase()).join(' ')
}

export function lessonPhases(lesson: LessonDef): Phase[] {
  return buildLesson(lesson, keysBefore(units, lesson.id), words)
}

/** Keys taught by every lesson the player has passed. */
export function learnedKeys(progress: Progress): Set<string> {
  const keys = new Set<string>()
  for (const lesson of lessons) {
    if ((progress.levels[lesson.id]?.stars ?? 0) >= 1) for (const k of lesson.keys) keys.add(k)
  }
  return keys
}
