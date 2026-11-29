// Star rules live in the level data; this module only evaluates them.

export type Metric = 'completed' | 'accuracy' | 'wpm' | 'mistakes' | 'hpPercent' | 'rank'

/** Measured outcome of one play. `completed` is 1 or 0. */
export type PlayResult = Partial<Record<Metric, number>>

export interface Condition {
  metric: Metric
  min?: number
  max?: number
}

/** Conditions for the first, second and third star. Each star also requires the stars before it. */
export type StarRules = [Condition[], Condition[], Condition[]]

/** Whether a larger value of the metric is better, used when keeping a personal best. */
export const HIGHER_IS_BETTER: Record<Metric, boolean> = {
  completed: true,
  accuracy: true,
  wpm: true,
  hpPercent: true,
  mistakes: false,
  rank: false,
}

function meets(result: PlayResult, c: Condition): boolean {
  const value = result[c.metric]
  if (value === undefined) return false
  if (c.min !== undefined && value < c.min) return false
  if (c.max !== undefined && value > c.max) return false
  return true
}

export function starsFor(result: PlayResult, rules: StarRules): 0 | 1 | 2 | 3 {
  let stars = 0
  for (const conditions of rules) {
    if (!conditions.every((c) => meets(result, c))) break
    stars++
  }
  return stars as 0 | 1 | 2 | 3
}
