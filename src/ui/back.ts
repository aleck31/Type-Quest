import type { Router } from 'vue-router'

/** Q goes back on every screen outside play; Esc does too there, while in play Esc pauses. */
export function isBackKey(e: KeyboardEvent): boolean {
  if (e.ctrlKey || e.metaKey || e.altKey) return false
  return e.key === 'Escape' || e.key.toLowerCase() === 'q'
}

/** Returns to the previous page in the app, or to the adventure home when the page was opened directly. */
export function goBack(router: Router): void {
  if (window.history.state?.back) router.back()
  else router.push('/adventure')
}
