// Timed passage: type the whole text before time runs out. The limit allows for 60% of the target speed, so
// finishing is the first star and reaching the target speed the second.

import type { PlayResult } from '../stars'
import { TextTrack, TypingStats, type Clock, type ErrorMode, type Hit } from '../typing'

const LIMIT_SHARE_OF_TARGET = 0.6

export function passageLimitMs(text: string, targetWpm: number): number {
  const charsPerMs = (targetWpm * LIMIT_SHARE_OF_TARGET * 5) / 60000
  return Math.ceil(text.length / charsPerMs / 5000) * 5000
}

export class PassageSession {
  readonly track: TextTrack
  readonly stats: TypingStats
  readonly limitMs: number
  finished = false
  private readonly now: Clock
  private startedAt: number | undefined

  constructor(text: string, targetWpm: number, now: Clock, mode: ErrorMode = 'strict') {
    this.track = new TextTrack(text, mode)
    this.stats = new TypingStats(now)
    this.limitMs = passageLimitMs(text, targetWpm)
    this.now = now
  }

  /** The clock starts with the first keystroke. */
  get leftMs(): number {
    return this.startedAt === undefined ? this.limitMs : Math.max(0, this.startedAt + this.limitMs - this.now())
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
    return { completed: this.track.done ? 1 : 0, accuracy: this.stats.accuracy, wpm: this.stats.wpm, mistakes: this.stats.mistakes }
  }
}
