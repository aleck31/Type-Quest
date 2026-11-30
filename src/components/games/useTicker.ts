import { onUnmounted, ref } from 'vue'

/** A counter that advances every `ms`, for live readouts such as speed that change without input. */
export function useTicker(ms: number) {
  const tick = ref(0)
  const timer = window.setInterval(() => tick.value++, ms)
  onUnmounted(() => window.clearInterval(timer))
  return tick
}
