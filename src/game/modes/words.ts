// Word levels: type a list of words one after another; each finished word advances automatically.

import type { PlayResult } from '../stars'
import { TextTrack, TypingStats, type Clock, type ErrorMode, type Hit } from '../typing'

export interface WordEntry {
  w: string
  zh: string
}

export class WordsSession {
  readonly words: readonly WordEntry[]
  readonly stats: TypingStats
  index = 0
  track: TextTrack
  /** Words finished in a row without a wrong key. */
  combo = 0
  bestCombo = 0

  readonly mode: ErrorMode

  constructor(words: readonly WordEntry[], now: Clock, mode: ErrorMode = 'strict') {
    this.words = words
    this.mode = mode
    this.stats = new TypingStats(now)
    this.track = new TextTrack(words[0]?.w ?? '', mode)
  }

  get finished(): boolean {
    return this.index >= this.words.length
  }

  get current(): WordEntry | undefined {
    return this.words[this.index]
  }

  upcoming(count = 3): WordEntry[] {
    return this.words.slice(this.index + 1, this.index + 1 + count)
  }

  press(char: string): Hit | undefined {
    if (this.finished) return undefined
    const hit = this.track.press(char)
    if (hit === undefined) return undefined
    this.stats.hit(hit === 'correct')
    if (hit === 'wrong') this.combo = 0
    if (this.track.done) {
      if (this.track.mistakes === 0) this.bestCombo = Math.max(this.bestCombo, ++this.combo)
      this.index++
      if (this.finished) this.stats.finish()
      else this.track = new TextTrack(this.words[this.index].w, this.mode)
    }
    return hit
  }

  result(): PlayResult {
    return { completed: this.finished ? 1 : 0, accuracy: this.stats.accuracy, wpm: this.stats.wpm, mistakes: this.stats.mistakes }
  }
}
