// Player growth shown in the header: experience and level, rank and daily streak, all derived from the progress
// document so they merge across guest, cache and cloud copies like the level records do.

import { dayKey, type Progress } from './progress'

export const XP_PER_PLAY = 10
export const XP_PER_STAR = 10

export function totalXp(progress: Progress): number {
  return Object.values(progress.levels).reduce((sum, r) => sum + (r.plays ?? 1) * XP_PER_PLAY + r.stars * XP_PER_STAR, 0)
}

export interface LevelInfo {
  level: number
  /** Experience earned within the current level. */
  into: number
  /** Experience the current level takes in total. */
  need: number
}

/** Level n takes 100 × n experience to complete, so reaching level n takes 50 × n × (n − 1) in total. */
export function levelFor(xp: number): LevelInfo {
  let level = 1
  while (50 * (level + 1) * level <= xp) level++
  return { level, into: xp - 50 * level * (level - 1), need: 100 * level }
}

const RANKS: [number, string][] = [
  [45, '钻石'],
  [35, '铂金'],
  [25, '黄金'],
  [15, '白银'],
  [0, '青铜'],
]

/** Rank from the best speed at leaderboard accuracy in any mode; undefined before the first such play. */
export function rankFor(progress: Progress): { name: string; wpm: number } | undefined {
  const speeds = Object.values(progress.levels).map((r) => r.rankWpm).filter((w): w is number => w !== undefined)
  if (speeds.length === 0) return undefined
  const wpm = Math.max(...speeds)
  return { name: RANKS.find(([min]) => wpm >= min)![1], wpm }
}

/** Days in a row with a finished play, ending today, or yesterday if today has no play yet. */
export function streak(progress: Progress, today = new Date()): number {
  const days = new Set(progress.days ?? [])
  const d = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1)
  let count = 0
  while (days.has(dayKey(d))) {
    count++
    d.setDate(d.getDate() - 1)
  }
  return count
}
