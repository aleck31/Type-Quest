import type { WorldDef } from '../content/types'
import type { Progress } from '../progress/progress'

export type LevelState = 'passed' | 'current' | 'locked'

function passed(progress: Progress, levelId: string): boolean {
  return (progress.levels[levelId]?.stars ?? 0) >= 1
}

/** Levels unlock in order: one star passes a level and opens the next. */
export function levelStates(levelIds: readonly string[], progress: Progress): LevelState[] {
  let currentAssigned = false
  return levelIds.map((id) => {
    if (passed(progress, id)) return 'passed'
    if (currentAssigned) return 'locked'
    currentAssigned = true
    return 'current'
  })
}

/** The first world is always open; each later world opens once the previous world's last level is passed. */
export function worldUnlocked(worlds: readonly WorldDef[], index: number, progress: Progress): boolean {
  if (index === 0) return true
  const previous = worlds[index - 1]
  const last = previous?.levels.at(-1)
  return last !== undefined && passed(progress, last.id)
}
