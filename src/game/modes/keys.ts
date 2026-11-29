// Keyboard course lessons: build the three practice phases of a lesson and judge each keystroke.

import { keyForChar, shiftSideFor, type Finger, type Hand } from '../keyboard'
import type { PlayResult } from '../stars'

export interface LessonDef {
  id: string
  title: string
  /** Keys introduced by this lesson; for review lessons, the keys reviewed. */
  keys: string
  review?: boolean
  /** Introduces Shift and capital letters. */
  shift?: boolean
}

export interface UnitDef {
  id: string
  name: string
  lessons: LessonDef[]
}

export interface Phase {
  name: string
  text: string
}

export const PHASE_NAMES = ['认识新键', '混合键', '短词或短句'] as const

const TARGET_LENGTH = 22
const WRAP_PAIRS: Record<string, string> = { "'": "'", '"': '"', '(': ')' }

/** Deterministic PRNG so a lesson's text is the same on every play. */
export function seededRandom(seed: string): () => number {
  let h = 2166136261
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return () => {
    h += 0x6d2b79f5
    let t = h
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const pick = <T>(items: readonly T[], rand: () => number): T => items[Math.floor(rand() * items.length)]

/** Keys introduced by all lessons before `lessonId`, in course order. */
export function keysBefore(units: readonly UnitDef[], lessonId: string): string[] {
  const known: string[] = []
  for (const lesson of units.flatMap((u) => u.lessons)) {
    if (lesson.id === lessonId) break
    for (const k of lesson.keys) if (!known.includes(k)) known.push(k)
  }
  return known
}

function joinGroups(groups: string[]): string {
  return groups.join(' ')
}

function fill(makeGroup: () => string): string {
  const groups: string[] = []
  while (joinGroups(groups).length < TARGET_LENGTH) groups.push(makeGroup())
  return joinGroups(groups)
}

function drill(keys: string[], rand: () => number): string {
  if (keys.length <= 2) {
    const [a, b = a] = keys
    return joinGroups([a + a, b + b, a + b, b + a, a + a + a, b + b + b, a + b + a, b + a + b])
  }
  return fill(() => Array.from({ length: 3 }, () => pick(keys, rand)).join(''))
}

const isLetter = (c: string) => /[a-z]/.test(c)

/** Attach a punctuation mark the way it appears in text: "/" between two parts, others after the word. */
function punctuate(word: string, mark: string): string {
  if (mark === '/') {
    const cut = Math.max(1, Math.floor(word.length / 2))
    return word.slice(0, cut) + '/' + word.slice(cut)
  }
  return word + mark
}

/** Letter groups mixing new and known letters; new punctuation marks are attached to some groups. */
function mix(freshLetters: string[], knownLetters: string[], marks: string[], rand: () => number): string {
  const fresh = freshLetters.length > 0 ? freshLetters : knownLetters
  const pool = knownLetters.length > 0 ? knownLetters : fresh
  return fill(() => {
    const length = 2 + Math.floor(rand() * 3)
    const group = Array.from({ length }, () => (rand() < 0.5 ? pick(fresh, rand) : pick(pool, rand))).join('')
    return marks.length > 0 && rand() < 0.5 ? punctuate(group, pick(marks, rand)) : group
  })
}

/** Words typable with `allowed`; when new letters exist, only words that use at least one of them. */
function wordsFrom(words: readonly string[], allowed: Set<string>, freshLetters: string[]): string[] {
  const typable = words.filter((w) => [...w].every((c) => allowed.has(c)))
  return freshLetters.length > 0 ? typable.filter((w) => freshLetters.some((k) => w.includes(k))) : typable
}

/** Real words that use the new letters when the word list has enough of them, otherwise letter combos that do. */
function wordPhase(
  candidates: string[],
  letters: string[],
  freshLetters: string[],
  marks: string[],
  rand: () => number,
): string {
  const word = (): string => {
    if (candidates.length >= 3) return pick(candidates, rand)
    const length = 3 + Math.floor(rand() * 2)
    const chars = Array.from({ length }, () => pick(letters, rand))
    if (freshLetters.length > 0) chars[Math.floor(rand() * length)] = pick(freshLetters, rand)
    return chars.join('')
  }
  return fill(() => (marks.length > 0 && rand() < 0.4 ? punctuate(word(), pick(marks, rand)) : word()))
}

const capitalize = (w: string) => w[0].toUpperCase() + w.slice(1)

function decorate(word: string, symbol: string): string {
  const close = WRAP_PAIRS[symbol]
  if (close) return symbol + word + close
  if (symbol === ')') return '(' + word + ')'
  return word + symbol
}

/** The three phases of a lesson, built from its new keys, the keys already learned and the course word list. */
export function buildLesson(lesson: LessonDef, known: readonly string[], words: readonly string[]): Phase[] {
  const rand = seededRandom(lesson.id)
  const fresh = [...lesson.keys]
  const freshLetters = lesson.review ? [] : fresh.filter(isLetter)
  const freshMarks = lesson.review ? [] : fresh.filter((k) => !isLetter(k) && !/[0-9]/.test(k))
  const letters = [...new Set([...known, ...fresh])].filter(isLetter)
  const knownLetters = known.filter(isLetter)
  const allowed = new Set([...known, ...fresh])
  const vocab = wordsFrom(words, allowed, freshLetters)
  const allWords = wordsFrom(words, allowed, [])

  let texts: string[]
  if (lesson.shift) {
    const sample = allWords.filter((w) => w.length >= 3)
    texts = [
      fill(() => {
        const c = pick(letters, rand)
        return c.toUpperCase() + c
      }),
      fill(() => capitalize(pick(sample, rand))),
      fill(() => capitalize(pick(sample, rand)) + ' ' + pick(sample, rand) + '.'),
    ]
  } else if (fresh.length > 0 && fresh.every((k) => /[0-9]/.test(k))) {
    const digitGroup = (length: number) => Array.from({ length }, () => pick(fresh, rand)).join('')
    texts = [
      drill(fresh, rand),
      fill(() => digitGroup(2 + Math.floor(rand() * 3))),
      fill(() => digitGroup(1 + Math.floor(rand() * 2)) + ' ' + pick(allWords, rand)),
    ]
  } else if (fresh.includes('-') || fresh.includes('=')) {
    // Minus and equals: simple sums with known digits, then hyphenated word pairs.
    const digits = known.filter((k) => /[1-9]/.test(k)).map(Number)
    texts = [
      drill(fresh, rand),
      fill(() => {
        const a = pick(digits, rand)
        const b = pick(digits.filter((d) => d <= a), rand)
        return `${a}-${b}=${a - b}`
      }),
      fill(() => pick(allWords, rand) + '-' + pick(allWords, rand)),
    ]
  } else if (fresh.length > 0 && fresh.every((k) => !isLetter(k))) {
    // Quotes, question and exclamation marks, colons, brackets: drill them, then use them on real words.
    texts = [
      drill(fresh, rand),
      fill(() => decorate(pick(allWords, rand), pick(fresh, rand))),
      fill(() => pick(allWords, rand) + ' ' + decorate(pick(allWords, rand), pick(fresh, rand))),
    ]
  } else {
    texts = [
      drill(fresh, rand),
      mix(freshLetters, lesson.review ? fresh.filter(isLetter) : knownLetters, freshMarks, rand),
      wordPhase(lesson.review ? allWords : vocab, letters, freshLetters, freshMarks, rand),
    ]
  }
  return texts.map((text, i) => ({ name: PHASE_NAMES[i], text }))
}

export type PressOutcome =
  | { kind: 'correct' }
  | { kind: 'wrong'; expected: string; actual: string }
  | { kind: 'wrong-shift'; expected: string; shiftSide: Hand }

export interface FingerHint {
  hand: Hand
  finger: Finger
}

export function fingerFor(char: string): FingerHint | undefined {
  const k = keyForChar(char)?.key
  return k ? { hand: k.hand, finger: k.finger } : undefined
}

/** One play of a lesson: tracks position, mistakes and timing. */
export class KeysSession {
  phase = 0
  index = 0
  correct = 0
  mistakes = 0
  readonly phases: readonly Phase[]
  private readonly now: () => number
  private startedAt: number | undefined
  private finishedAt: number | undefined

  constructor(phases: readonly Phase[], now: () => number = () => performance.now()) {
    this.phases = phases
    this.now = now
  }

  get finished(): boolean {
    return this.phase >= this.phases.length
  }

  get target(): string | undefined {
    return this.phases[this.phase]?.text[this.index]
  }

  /** The next few characters after the target within the current phase. */
  upcoming(count = 4): string[] {
    const text = this.phases[this.phase]?.text ?? ''
    return [...text.slice(this.index + 1, this.index + 1 + count)]
  }

  /** `shiftHeld` reports which Shift keys are down, so capitals can require the opposite-hand Shift. */
  press(char: string, shiftHeld: (side: Hand) => boolean = () => true): PressOutcome | undefined {
    const target = this.target
    if (target === undefined) return undefined
    this.startedAt ??= this.now()
    if (char !== target) {
      this.mistakes++
      return { kind: 'wrong', expected: target, actual: char }
    }
    const mapping = keyForChar(target)
    if (mapping?.shift && !shiftHeld(shiftSideFor(mapping.key))) {
      this.mistakes++
      return { kind: 'wrong-shift', expected: target, shiftSide: shiftSideFor(mapping.key) }
    }
    this.correct++
    this.index++
    if (this.index >= this.phases[this.phase].text.length) {
      this.phase++
      this.index = 0
      if (this.finished) this.finishedAt = this.now()
    }
    return { kind: 'correct' }
  }

  get accuracy(): number {
    const total = this.correct + this.mistakes
    return total === 0 ? 100 : Math.round((this.correct / total) * 1000) / 10
  }

  get wpm(): number {
    if (this.startedAt === undefined) return 0
    const minutes = ((this.finishedAt ?? this.now()) - this.startedAt) / 60000
    return minutes <= 0 ? 0 : Math.round(this.correct / 5 / minutes)
  }

  result(): PlayResult {
    return { completed: this.finished ? 1 : 0, accuracy: this.accuracy, wpm: this.wpm, mistakes: this.mistakes }
  }
}
