import { onUnmounted, reactive, watchEffect } from 'vue'

// Classes on the app's .screen and main elements; the prototype themes each page through them (plant, magic-world, game-shell…).
export const screen = reactive({ screen: '', main: 'content' })

export function useScreen(classes: () => { screen?: string; main?: string }): void {
  const owner = {}
  let current: object | null = null
  watchEffect(() => {
    const c = classes()
    screen.screen = c.screen ?? ''
    screen.main = c.main ?? 'content'
    current = owner
  })
  onUnmounted(() => {
    if (current !== owner) return
    screen.screen = ''
    screen.main = 'content'
  })
}
