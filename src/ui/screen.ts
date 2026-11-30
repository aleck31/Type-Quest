import { onUnmounted, reactive, watchEffect } from 'vue'

// Classes on the app's .screen and main elements; the prototype themes each page through them (plant, magic-world, game-shell…).
export const screen = reactive({ screen: '', main: 'content' })

// On navigation the incoming view sets its classes before the outgoing view unmounts, so only the view that set the
// current classes may reset them.
let owner: object | null = null

export function useScreen(classes: () => { screen?: string; main?: string }): void {
  const self = {}
  watchEffect(() => {
    const c = classes()
    screen.screen = c.screen ?? ''
    screen.main = c.main ?? 'content'
    owner = self
  })
  onUnmounted(() => {
    if (owner !== self) return
    owner = null
    screen.screen = ''
    screen.main = 'content'
  })
}
