import { onMounted, onUnmounted, ref } from 'vue'
import { ShiftTracker } from './keyboard'

/** Returns true when it consumed the key, so the browser default (scrolling, button activation) is prevented. */
export type KeyHandler = (e: KeyboardEvent) => boolean

// The app has a single keydown listener; the active screen claims it with useKeyHandler.
let active: KeyHandler | null = null
export const shiftKeys = new ShiftTracker()
/** Set once a keystroke arrives from a physical keyboard; soft keyboards report no key code or keyCode 229. */
export const physicalKeyboard = ref(false)

export function installKeyboardInput(target: Window = window): void {
  target.addEventListener('keydown', (e) => {
    if (e.code && e.code !== 'Unidentified' && e.keyCode !== 229) physicalKeyboard.value = true
    shiftKeys.handle({ code: e.code, type: 'keydown' })
    if (active?.(e)) e.preventDefault()
  })
  target.addEventListener('keyup', (e) => shiftKeys.handle({ code: e.code, type: 'keyup' }))
  target.addEventListener('blur', () => shiftKeys.reset())
}

export function useKeyHandler(handler: KeyHandler): void {
  onMounted(() => {
    active = handler
  })
  onUnmounted(() => {
    if (active === handler) active = null
  })
}
