// Spell duel: each round shows one spell; typing it in time casts it, a clean spell is a critical hit and mistakes
// weaken it. If the round timer runs out, the opponent attacks instead and the next round begins.

import type { PlayResult } from '../stars'
import { TextTrack, TypingStats, type Clock, type ErrorMode, type Hit } from '../typing'

const PLAYER_HP = 100
const ENEMY_ATTACK = 34
const CRIT = 1.5
const MIN_ROUND_MS = 6000

export interface SpellParams {
  enemy: string
  enemyHp: number
  /** Typing speed in WPM that the round timer allows for, so slower players still have time. */
  pace: number
  spells: string[]
  boss?: boolean
}

export interface Cast {
  at: number
  damage: number
  crit: boolean
}

export class SpellDuel {
  readonly params: SpellParams
  readonly stats: TypingStats
  readonly maxEnemyHp: number
  playerHp = PLAYER_HP
  enemyHp: number
  round = 0
  track: TextTrack
  roundStartedAt: number
  lastCast: Cast | undefined
  /** When the opponent last attacked. */
  lastAttackAt = -Infinity
  finished = false
  private readonly now: Clock
  private readonly mode: ErrorMode

  constructor(params: SpellParams, now: Clock, mode: ErrorMode = 'strict') {
    this.params = params
    this.now = now
    this.mode = mode
    this.stats = new TypingStats(now)
    this.maxEnemyHp = params.enemyHp
    this.enemyHp = params.enemyHp
    this.track = new TextTrack(params.spells[0], mode)
    this.roundStartedAt = now()
  }

  /** A clean spell deals a quarter of a regular opponent's health, an eighth of a boss's, before the critical bonus. */
  get baseDamage(): number {
    return this.maxEnemyHp / (this.params.boss ? 8 : 4)
  }

  get roundMs(): number {
    const charsPerMs = (this.params.pace * 5) / 60000
    return Math.max(MIN_ROUND_MS, Math.round(this.track.text.length / charsPerMs))
  }

  get roundLeftMs(): number {
    return Math.max(0, this.roundStartedAt + this.roundMs - this.now())
  }

  /** Boss stage 1–3 by the share of health left. */
  get phase(): number {
    const share = this.enemyHp / this.maxEnemyHp
    return share > 2 / 3 ? 1 : share > 1 / 3 ? 2 : 3
  }

  update(): void {
    if (this.finished || this.roundLeftMs > 0) return
    this.lastAttackAt = this.now()
    this.playerHp = Math.max(0, this.playerHp - ENEMY_ATTACK)
    if (this.playerHp === 0) return this.end()
    this.nextRound()
  }

  press(char: string): Hit | undefined {
    if (this.finished) return undefined
    const hit = this.track.press(char)
    if (hit === undefined) return undefined
    this.stats.hit(hit === 'correct')
    if (this.track.done) this.cast()
    return hit
  }

  private cast(): void {
    const mistakes = this.track.mistakes
    const crit = mistakes === 0
    const factor = crit ? CRIT : Math.max(0.4, 1 - 0.15 * mistakes)
    const damage = Math.round(this.baseDamage * factor)
    this.enemyHp = Math.max(0, this.enemyHp - damage)
    this.lastCast = { at: this.now(), damage, crit }
    if (this.enemyHp === 0) return this.end()
    this.nextRound()
  }

  private nextRound(): void {
    this.round++
    this.track = new TextTrack(this.params.spells[this.round % this.params.spells.length], this.mode)
    this.roundStartedAt = this.now()
  }

  private end(): void {
    this.finished = true
    this.stats.finish()
  }

  result(): PlayResult {
    return {
      completed: this.enemyHp === 0 ? 1 : 0,
      hpPercent: Math.round((this.playerHp / PLAYER_HP) * 100),
      accuracy: this.stats.accuracy,
      wpm: this.stats.wpm,
      mistakes: this.stats.mistakes,
    }
  }
}
