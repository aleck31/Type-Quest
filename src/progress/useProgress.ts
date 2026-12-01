import { computed, ref, shallowRef } from 'vue'
import { onAccountChange, type Account } from '../account/auth'
import type { PlayResult } from '../game/stars'
import { loadCloudProgress, saveCloudProgress, submitScore } from './cloud'
import { emptyProgress, loadProgress, mergeProgress, recordResult, saveProgress, type Progress, type Settings } from './progress'

// One progress instance for the whole app: the guest slot until someone signs in, then that account's progress.
const progress = shallowRef<Progress>(loadProgress(localStorage))
const current = shallowRef<Account | null>(null)
const syncState = ref<'local' | 'syncing' | 'synced' | 'offline'>('local')
let recordId: string | undefined
// Writing before the cloud copy is loaded would create a second record, so pushes wait for a successful load.
let cloudLoaded = false
let pushing: Promise<void> = Promise.resolve()

function pushCloud(): Promise<void> {
  // Serialized so two quick results cannot both create the first record.
  pushing = pushing.then(async () => {
    if (!current.value || !cloudLoaded) return
    try {
      recordId = await saveCloudProgress(recordId, progress.value)
      syncState.value = 'synced'
    } catch (error) {
      // The local cache keeps the result; the next push sends it again.
      console.warn('Progress sync failed', error)
      syncState.value = 'offline'
    }
  })
  return pushing
}

async function attach(account: Account): Promise<void> {
  current.value = account
  syncState.value = 'syncing'
  const cached = loadProgress(localStorage, account.id)
  const guest = loadProgress(localStorage)
  let merged = mergeProgress(cached, guest)
  try {
    const cloud = await loadCloudProgress(account.id)
    recordId = cloud.recordId
    cloudLoaded = true
    merged = mergeProgress(mergeProgress(cloud.progress, cached), guest)
  } catch (error) {
    // The next recorded result retries the load.
    console.warn('Could not load cloud progress', error)
    syncState.value = 'offline'
  }
  progress.value = merged
  saveProgress(localStorage, merged, account.id)
  // Guest progress now belongs to this account; clear it so another account does not absorb it too.
  saveProgress(localStorage, emptyProgress())
  await pushCloud()
}

onAccountChange((account) => {
  if (account && account.id !== current.value?.id) void attach(account)
  if (!account && current.value) {
    current.value = null
    recordId = undefined
    cloudLoaded = false
    progress.value = loadProgress(localStorage)
    syncState.value = 'local'
  }
})

function updateSettings(change: Partial<Settings>): void {
  progress.value = { ...progress.value, settings: { ...progress.value.settings, ...change } }
  saveProgress(localStorage, progress.value, current.value?.id)
  void pushCloud()
}

/** The name shown on the leaderboard: the player's nickname, else their account name. */
const displayName = computed(() => progress.value.settings.nickname || current.value?.name || '')

/** How the header and settings describe where the signed-in player's progress stands. */
export const SAVE_STATUS: Record<'local' | 'syncing' | 'synced' | 'offline', string> = {
  local: '进度存在本机',
  syncing: '正在保存…',
  synced: '进度已保存',
  offline: '暂未保存，已存本机',
}

export function useProgress() {
  return {
    displayName,
    progress: computed(() => progress.value),
    syncState: computed(() => syncState.value),
    totalStars: computed(() => Object.values(progress.value.levels).reduce((sum, r) => sum + r.stars, 0)),
    record(levelId: string, stars: number, result: PlayResult, mode: string): void {
      progress.value = recordResult(progress.value, levelId, stars, result)
      saveProgress(localStorage, progress.value, current.value?.id)
      const account = current.value
      if (!account) return
      if (cloudLoaded) void pushCloud()
      else void attach(account)
      if (result.wpm === undefined || result.accuracy === undefined) return
      void submitScore(account.id, { mode, displayName: displayName.value, wpm: result.wpm, accuracy: result.accuracy }).catch((error) =>
        console.warn('Score was not submitted', error),
      )
    },
    /** Marks lessons as passed with one star, keeping any better record; used by the placement test. */
    markPassed(levelIds: string[]): void {
      for (const id of levelIds) {
        if ((progress.value.levels[id]?.stars ?? 0) < 1) progress.value = recordResult(progress.value, id, 1, { completed: 1 })
      }
      saveProgress(localStorage, progress.value, current.value?.id)
      void pushCloud()
    },
    setNickname: (nickname: string) => updateSettings({ nickname }),
    updateSettings,
  }
}
