import { HIGHER_IS_BETTER, type Metric, type PlayResult } from '../game/stars'

export interface LevelRecord {
  stars: number
  best: PlayResult
}

export interface Settings {
  sound: boolean
  /** Name shown on the leaderboard; falls back to the account name. */
  nickname?: string
}

export interface Progress {
  version: 1
  levels: Record<string, LevelRecord>
  settings: Settings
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

function mergeRecord(a: LevelRecord | undefined, b: LevelRecord): LevelRecord {
  if (!a) return b
  return { stars: Math.max(a.stars, b.stars), best: mergeBest(a.best, b.best) }
}

/** Records one play, keeping the most stars and the best value of each metric. */
export function recordResult(progress: Progress, levelId: string, stars: number, result: PlayResult): Progress {
  return {
    ...progress,
    levels: { ...progress.levels, [levelId]: mergeRecord(progress.levels[levelId], { stars, best: { ...result } }) },
  }
}

/** Merges `other` into `base` level by level, keeping the better record; settings come from `base`. */
export function mergeProgress(base: Progress, other: Progress): Progress {
  const levels = { ...base.levels }
  for (const [id, record] of Object.entries(other.levels)) levels[id] = mergeRecord(levels[id], record)
  return { ...base, levels }
}

/** Parses stored data; anything unreadable or from an unknown version starts fresh. */
export function migrate(raw: unknown): Progress {
  if (typeof raw !== 'object' || raw === null || (raw as { version?: unknown }).version !== 1) return emptyProgress()
  const data = raw as Partial<Progress>
  return {
    version: 1,
    levels: typeof data.levels === 'object' && data.levels !== null ? data.levels : {},
    settings: { ...emptyProgress().settings, ...data.settings },
  }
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
