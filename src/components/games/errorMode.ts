import { useProgress } from '../../progress/useProgress'
import type { ErrorMode } from '../../game/typing'

/** The player's choice for wrong keys in adventure and practice, read when a play starts. */
export function errorMode(): ErrorMode {
  return useProgress().progress.value.settings.errorMode ?? 'strict'
}
