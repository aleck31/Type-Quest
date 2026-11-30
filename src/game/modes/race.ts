// Race: the player's car advances with each correct character of the text; three AI cars drive at fixed speeds.
// The race starts after a countdown and ends when the player crosses the line.

import type { PlayResult } from '../stars'
import { TextTrack, TypingStats, type Clock, type ErrorMode, type Hit } from '../typing'

export const COUNTDOWN_MS = 3000
const AI_NAMES = ['追风', '闪电', '飞轮']

export interface Racer {
  name: string
  progress: number
  player: boolean
}

export class RaceSession {
  readonly track: TextTrack
  readonly stats: TypingStats
  /** AI speeds in characters per millisecond. */
  private readonly aiSpeeds: number[]
  private readonly now: Clock
  private readonly createdAt: number
  private playerFinishedAt: number | undefined
  finished = false

  constructor(text: string, aiWpm: number[], now: Clock, mode: ErrorMode = 'strict') {
    this.track = new TextTrack(text, mode)
    this.stats = new TypingStats(now)
    this.aiSpeeds = aiWpm.map((wpm) => (wpm * 5) / 60000)
    this.now = now
    this.createdAt = now()
  }

  get countdownMs(): number {
    return Math.max(0, this.createdAt + COUNTDOWN_MS - this.now())
  }

  private raceMs(at = this.now()): number {
    return Math.max(0, at - this.createdAt - COUNTDOWN_MS)
  }

  /** Time since the start signal, frozen at the finish. */
  get elapsedMs(): number {
    return this.raceMs(this.playerFinishedAt)
  }

  private aiProgress(i: number, at = this.now()): number {
    return Math.min(1, (this.aiSpeeds[i] * this.raceMs(at)) / this.track.text.length)
  }

  racers(): Racer[] {
    const at = this.playerFinishedAt ?? this.now()
    return [
      { name: '你', progress: this.track.index / this.track.text.length, player: true },
      ...AI_NAMES.slice(0, this.aiSpeeds.length).map((name, i) => ({ name, progress: this.aiProgress(i, at), player: false })),
    ]
  }

  /** 1-based place: AI cars that finished earlier, or are ahead right now, rank above the player. */
  get rank(): number {
    const racers = this.racers()
    const me = racers[0]
    return 1 + racers.slice(1).filter((r) => r.progress > me.progress || (r.progress === 1 && me.progress === 1 && this.aiFinishedFirst(r))).length
  }

  private aiFinishedFirst(r: Racer): boolean {
    const i = AI_NAMES.indexOf(r.name)
    const finishMs = this.track.text.length / this.aiSpeeds[i]
    return finishMs < this.elapsedMs
  }

  press(char: string): Hit | undefined {
    if (this.finished || this.countdownMs > 0) return undefined
    const hit = this.track.press(char)
    if (hit === undefined) return undefined
    this.stats.hit(hit === 'correct')
    if (this.track.done) {
      this.playerFinishedAt = this.now()
      this.finished = true
      this.stats.finish()
    }
    return hit
  }

  result(): PlayResult {
    return { completed: this.finished ? 1 : 0, rank: this.rank, accuracy: this.stats.accuracy, wpm: this.stats.wpm, mistakes: this.stats.mistakes }
  }
}
