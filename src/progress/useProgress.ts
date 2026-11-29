import { computed, shallowRef } from 'vue'
import type { PlayResult } from '../game/stars'
import { loadProgress, recordResult, saveProgress, type Progress } from './progress'

// One progress instance for the whole app. Signed-in sync replaces the guest slot once auth lands.
const progress = shallowRef<Progress>(loadProgress(localStorage))

export function useProgress() {
  return {
    progress: computed(() => progress.value),
    totalStars: computed(() => Object.values(progress.value.levels).reduce((sum, r) => sum + r.stars, 0)),
    record(levelId: string, stars: number, result: PlayResult): void {
      progress.value = recordResult(progress.value, levelId, stars, result)
      saveProgress(localStorage, progress.value)
    },
  }
}
