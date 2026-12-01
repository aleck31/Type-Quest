import { HIGHER_IS_BETTER, type Metric, type PlayResult } from '../game/stars'
import type { ErrorMode } from '../game/typing'
import { RANK_MIN_ACCURACY } from './leaderboard'

export interface LevelRecord {
  stars: number
  best: PlayResult
  /** Finished plays, which earn experience. */
  plays?: number
  /** Best speed among plays at the leaderboard accuracy or better, which sets the rank. */
  rankWpm?: number
}

export interface Settings {
  sound: boolean
  /** Sound effect volume, 0–100. */
  volume?: number
  /** How adventure and practice treat a wrong key; teaching and defense always use strict. */
  errorMode?: ErrorMode
  /** Shows the on-screen keyboard and the hand diagram in lessons and key practice; on unless turned off. */
  keyboardHints?: boolean
  /** Name shown on the leaderboard; falls back to the account name. */
  nickname?: string
}

export interface Progress {
  version: 1
  levels: Record<string, LevelRecord>
  settings: Settings
  /** Local dates (YYYY-MM-DD) with at least one finished play, oldest first, for the daily streak. */
  days?: string[]
}

const KEPT_DAYS = 120

/** Local calendar date as YYYY-MM-DD. */
export function dayKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function mergeDays(a: string[] = [], b: string[] = []): string[] {
  return [...new Set([...a, ...b])].sort().slice(-KEPT_DAYS)
}

/** Minimal storage interface, satisfied by window.localStorage. */
export interface KeyValueStore {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

export function emptyProgress(): Progress {
  return { version: 1, levels: {}, settings: { sound: true } }
}

/** Guests share one local slot; each signed-in user has their own cache. */
export function storageKey(userId?: string): string {
  return `typequest:v3:${userId ?? 'guest'}`
}

function better(metric: Metric, a: number | undefined, b: number | undefined): number | undefined {
  if (a === undefined) return b
  if (b === undefined) return a
  return HIGHER_IS_BETTER[metric] ? Math.max(a, b) : Math.min(a, b)
}

function mergeBest(a: PlayResult, b: PlayResult): PlayResult {
  const merged: PlayResult = {}
  for (const metric of new Set([...Object.keys(a), ...Object.keys(b)]) as Set<Metric>) {
    const value = better(metric, a[metric], b[metric])
    if (value !== undefined) merged[metric] = value
  }
  return merged
}

const maxOf = (a: number | undefined, b: number | undefined) => (a === undefined ? b : b === undefined ? a : Math.max(a, b))

/** Combines two copies of one level's record (cache, cloud, guest), keeping the better of each value. */
function mergeRecord(a: LevelRecord | undefined, b: LevelRecord): LevelRecord {
  if (!a) return b
  const merged: LevelRecord = { stars: Math.max(a.stars, b.stars), best: mergeBest(a.best, b.best) }
  const plays = maxOf(a.plays, b.plays)
  const rankWpm = maxOf(a.rankWpm, b.rankWpm)
  if (plays !== undefined) merged.plays = plays
  if (rankWpm !== undefined) merged.rankWpm = rankWpm
  return merged
}

/** Records one finished play: keeps the most stars and the best value of each metric, counts the play and the day. */
export function recordResult(progress: Progress, levelId: string, stars: number, result: PlayResult, now = new Date()): Progress {
  const previous = progress.levels[levelId]
  const qualified = result.wpm !== undefined && (result.accuracy ?? 0) >= RANK_MIN_ACCURACY ? result.wpm : undefined
  const record = mergeRecord(previous, { stars, best: { ...result } })
  record.plays = (previous?.plays ?? (previous ? 1 : 0)) + 1
  const rankWpm = maxOf(previous?.rankWpm, qualified)
  if (rankWpm !== undefined) record.rankWpm = rankWpm
  return { ...progress, levels: { ...progress.levels, [levelId]: record }, days: mergeDays(progress.days, [dayKey(now)]) }
}

/** Merges `other` into `base` level by level, keeping the better record; settings come from `base`. */
export function mergeProgress(base: Progress, other: Progress): Progress {
  const levels = { ...base.levels }
  for (const [id, record] of Object.entries(other.levels)) levels[id] = mergeRecord(levels[id], record)
  const days = mergeDays(base.days, other.days)
  return { ...base, levels, ...(days.length ? { days } : {}) }
}

/** Parses stored data; anything unreadable or from an unknown version starts fresh. */
export function migrate(raw: unknown): Progress {
  if (typeof raw !== 'object' || raw === null || (raw as { version?: unknown }).version !== 1) return emptyProgress()
  const data = raw as Partial<Progress>
  const progress: Progress = {
    version: 1,
    levels: typeof data.levels === 'object' && data.levels !== null ? data.levels : {},
    settings: { ...emptyProgress().settings, ...data.settings },
  }
  if (Array.isArray(data.days)) progress.days = data.days.filter((d): d is string => typeof d === 'string')
  return progress
}

export function loadProgress(store: KeyValueStore, userId?: string): Progress {
  const text = store.getItem(storageKey(userId))
  if (text === null) return emptyProgress()
  try {
    return migrate(JSON.parse(text))
  } catch {
    return emptyProgress()
  }
}

export function saveProgress(store: KeyValueStore, progress: Progress, userId?: string): void {
  store.setItem(storageKey(userId), JSON.stringify(progress))
}
