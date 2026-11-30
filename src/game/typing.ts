// Shared keystroke accounting for the adventure modes: a wrong key is counted and the cursor waits for the right one.

export type Clock = () => number

/** Accuracy and speed over every keystroke of one play. Speed counts correct characters, five per word. */
export class TypingStats {
  correct = 0
  mistakes = 0
  private readonly now: Clock
  private startedAt: number | undefined
  private finishedAt: number | undefined

  constructor(now: Clock) {
    this.now = now
  }

  hit(correct: boolean): void {
    this.startedAt ??= this.now()
    if (correct) this.correct++
    else this.mistakes++
  }

  finish(): void {
    this.finishedAt ??= this.now()
  }

  get elapsedMs(): number {
    return this.startedAt === undefined ? 0 : (this.finishedAt ?? this.now()) - this.startedAt
  }

  get accuracy(): number {
    const total = this.correct + this.mistakes
    return total === 0 ? 100 : Math.round((this.correct / total) * 1000) / 10
  }

  get wpm(): number {
    const minutes = this.elapsedMs / 60000
    return minutes <= 0 ? 0 : Math.round(this.correct / 5 / minutes)
  }
}

export type Hit = 'correct' | 'wrong'

/**
 * How a wrong key is handled: `strict` keeps the cursor until the right key arrives; `free` leaves the wrong character
 * in the text and moves on, and Backspace steps back to fix it.
 */
export type ErrorMode = 'strict' | 'free'

/** Progress through one piece of text, remembering which positions were mistyped on the way. */
export class TextTrack {
  readonly text: string
  readonly mode: ErrorMode
  index = 0
  /** Positions that took more than one attempt, with the first wrong key, shown as past errors. */
  readonly missed = new Map<number, string>()
  /** Strict mode: the wrong key pressed at the current position, cleared once the right key arrives. */
  wrongKey: string | undefined
  /** Free mode: wrong characters left in the text, by position, until Backspace removes them. */
  readonly entered = new Map<number, string>()

  constructor(text: string, mode: ErrorMode = 'strict') {
    this.text = text
    this.mode = mode
  }

  get done(): boolean {
    return this.index >= this.text.length
  }

  get target(): string | undefined {
    return this.text[this.index]
  }

  get mistakes(): number {
    return this.missed.size
  }

  press(char: string): Hit | undefined {
    if (this.done) return undefined
    if (char !== this.target) {
      if (!this.missed.has(this.index)) this.missed.set(this.index, char)
      if (this.mode === 'free') this.entered.set(this.index++, char)
      else this.wrongKey = char
      return 'wrong'
    }
    this.wrongKey = undefined
    this.entered.delete(this.index)
    this.index++
    return 'correct'
  }

  /** Free mode: steps back one character so it can be typed again. Returns whether anything moved. */
  backspace(): boolean {
    if (this.mode !== 'free' || this.index === 0) return false
    this.index--
    this.entered.delete(this.index)
    return true
  }
}

/** Splits a track into display runs: typed, mistyped (with the wrong key), current and pending. */
export interface TextSegment {
  kind: 'typed' | 'mistyped' | 'current' | 'pending'
  text: string
  wrong?: string
}

export function segments(track: TextTrack): TextSegment[] {
  const out: TextSegment[] = []
  const push = (kind: TextSegment['kind'], text: string, wrong?: string) => {
    const last = out.at(-1)
    if (last && last.kind === kind && kind !== 'mistyped' && kind !== 'current') last.text += text
    else out.push(wrong === undefined ? { kind, text } : { kind, text, wrong })
  }
  for (let i = 0; i < track.index; i++) {
    // Free mode marks only the errors still in the text; strict mode keeps every past error marked.
    const wrong = track.mode === 'free' ? track.entered.get(i) : track.missed.get(i)
    push(wrong === undefined ? 'typed' : 'mistyped', track.text[i], wrong)
  }
  if (!track.done) {
    push('current', track.text[track.index], track.wrongKey)
    if (track.index + 1 < track.text.length) push('pending', track.text.slice(track.index + 1))
  }
  return out
}
