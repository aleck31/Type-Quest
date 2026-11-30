// Plant defense: zombies walk down three lanes, each carrying a word; typing a word's first letter locks the nearest
// zombie with that word, finishing the word hits it, and a zombie that reaches the plants costs garden health.

import type { PlayResult } from '../stars'
import { TextTrack, TypingStats, type Clock, type Hit } from '../typing'

export const LANES = 3
const GARDEN_HP = 100
const HIT_DAMAGE = 20
const TOUGH_HIT_DAMAGE = 30
const WAVE_BREAK_MS = 2500
/** Zombies spawn at the right edge (1) and reach the plants at 0. */
const SPAWN_X = 1

export interface DefenseParams {
  /** Zombies per wave. */
  waves: number[]
  /** Seconds a zombie takes to cross the lane. */
  walkSeconds: number
  /** Seconds between spawns within a wave. */
  spawnSeconds: number
  /** Share of zombies that need two words. */
  toughShare: number
}

export interface Zombie {
  id: number
  lane: number
  x: number
  words: string[]
  hits: number
  tough: boolean
}

export interface Shot {
  lane: number
  x: number
  at: number
}

export class DefenseGame {
  readonly params: DefenseParams
  readonly stats: TypingStats
  readonly zombies: Zombie[] = []
  readonly shots: Shot[] = []
  hp = GARDEN_HP
  wave = 0
  spawnedInWave = 0
  defeated = 0
  locked: Zombie | undefined
  track: TextTrack | undefined
  /** Last time the garden was hit, for a flash. */
  hitAt = -Infinity
  /** A key that matched no zombie, shown until the next keystroke. */
  strayKey: string | undefined
  finished = false
  private readonly now: Clock
  private readonly nextWord: (avoid: Set<string>) => string
  private readonly rand: () => number
  private lastUpdate: number | undefined
  private nextSpawnAt: number
  private nextId = 1

  constructor(params: DefenseParams, nextWord: (avoid: Set<string>) => string, now: Clock, rand: () => number = Math.random) {
    this.params = params
    this.nextWord = nextWord
    this.now = now
    this.rand = rand
    this.stats = new TypingStats(now)
    this.nextSpawnAt = now() + 1200
  }

  get waveCount(): number {
    return this.params.waves.length
  }

  /** Zombies still to come in the current wave plus those on the field. */
  get remainingInWave(): number {
    return (this.params.waves[this.wave] ?? 0) - this.spawnedInWave + this.zombies.length
  }

  get hpPercent(): number {
    return Math.round((this.hp / GARDEN_HP) * 100)
  }

  /** The word the zombie shows now; a tough zombie shows its second word after the first hit. */
  wordOf(z: Zombie): string {
    return z.words[z.hits]
  }

  update(): void {
    if (this.finished) return
    const t = this.now()
    const dt = this.lastUpdate === undefined ? 0 : t - this.lastUpdate
    this.lastUpdate = t
    const step = dt / 1000 / this.params.walkSeconds
    for (const z of [...this.zombies]) {
      z.x -= step
      if (z.x <= 0) this.reach(z, t)
    }
    while (this.shots.length && t - this.shots[0].at > 350) this.shots.shift()
    if (this.hp <= 0) return this.end()
    if (t >= this.nextSpawnAt) this.spawnNext(t)
  }

  private spawnNext(t: number): void {
    const total = this.params.waves[this.wave]
    if (total === undefined) return
    if (this.spawnedInWave < total) {
      this.spawn()
      this.spawnedInWave++
      this.nextSpawnAt = t + this.params.spawnSeconds * 1000
      return
    }
    // Wave fully spawned: wait for the field to clear, then break before the next wave.
    if (this.zombies.length > 0) return
    if (this.wave + 1 >= this.params.waves.length) return this.end()
    this.wave++
    this.spawnedInWave = 0
    this.nextSpawnAt = t + WAVE_BREAK_MS
  }

  private spawn(): void {
    // Prefer a lane whose spawn point is clear, and a word whose first letter no visible zombie shares.
    const open = [0, 1, 2].filter((lane) => !this.zombies.some((z) => z.lane === lane && z.x > 0.85))
    const lanes = open.length ? open : [0, 1, 2]
    const lane = lanes[Math.floor(this.rand() * lanes.length)]
    const tough = this.rand() < this.params.toughShare
    const avoid = new Set(this.zombies.map((z) => this.wordOf(z)[0]))
    const first = this.nextWord(avoid)
    const words = tough ? [first, this.nextWord(new Set([...avoid, first[0]]))] : [first]
    this.zombies.push({ id: this.nextId++, lane, x: SPAWN_X, words, hits: 0, tough })
  }

  private reach(z: Zombie, t: number): void {
    this.remove(z)
    this.hp = Math.max(0, this.hp - (z.tough ? TOUGH_HIT_DAMAGE : HIT_DAMAGE))
    this.hitAt = t
  }

  private remove(z: Zombie): void {
    this.zombies.splice(this.zombies.indexOf(z), 1)
    if (this.locked === z) {
      this.locked = undefined
      this.track = undefined
    }
  }

  press(char: string): Hit | undefined {
    if (this.finished) return undefined
    this.strayKey = undefined
    if (!this.locked) {
      const candidates = this.zombies.filter((z) => this.wordOf(z)[0] === char).sort((a, b) => a.x - b.x)
      if (!candidates.length) {
        this.stats.hit(false)
        this.strayKey = char
        return 'wrong'
      }
      this.locked = candidates[0]
      this.track = new TextTrack(this.wordOf(this.locked))
    }
    const hit = this.track!.press(char)!
    this.stats.hit(hit === 'correct')
    if (this.track!.done) this.strike(this.locked!)
    return hit
  }

  /** Lets go of the current target so another zombie can be picked. */
  release(): void {
    this.locked = undefined
    this.track = undefined
  }

  private strike(z: Zombie): void {
    this.shots.push({ lane: z.lane, x: z.x, at: this.now() })
    z.hits++
    if (z.hits < z.words.length) {
      this.track = new TextTrack(this.wordOf(z))
      return
    }
    this.remove(z)
    this.defeated++
  }

  private end(): void {
    this.finished = true
    this.stats.finish()
  }

  result(): PlayResult {
    return {
      completed: this.hp > 0 ? 1 : 0,
      hpPercent: this.hpPercent,
      accuracy: this.stats.accuracy,
      wpm: this.stats.wpm,
      mistakes: this.stats.mistakes,
    }
  }
}
