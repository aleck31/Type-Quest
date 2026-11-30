import type { Router } from 'vue-router'

/** Returns to the previous page in the app, or to the adventure home when the page was opened directly. */
export function goBack(router: Router): void {
  if (window.history.state?.back) router.back()
  else router.push('/adventure')
}
