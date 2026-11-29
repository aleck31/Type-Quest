<script setup lang="ts">
import { computed } from 'vue'
import { KEYS, keyForChar, shiftSideFor, type Hand, type PhysicalKey } from '../game/keyboard'

const props = defineProps<{
  /** Characters the player has learned; their keys show in full finger colour. */
  learned: ReadonlySet<string>
  target?: string
  /** Character the player just pressed by mistake. */
  wrong?: string
  legend?: boolean
}>()

const byCode = new Map(KEYS.map((k) => [k.code, k]))
const row = (codes: string[]) => codes.map((c) => byCode.get(c)!)
const rows = [
  row(['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal']),
  row(['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP', 'BracketLeft', 'BracketRight']),
  row(['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote']),
  row(['KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'Comma', 'Period', 'Slash']),
]

const targetKey = computed(() => (props.target ? keyForChar(props.target) : undefined))
const wrongKey = computed(() => (props.wrong ? keyForChar(props.wrong)?.key : undefined))
const targetShift = computed<Hand | undefined>(() =>
  targetKey.value?.shift ? shiftSideFor(targetKey.value.key) : undefined,
)

function classes(key: PhysicalKey) {
  return [
    key.finger,
    {
      learned: props.learned.has(key.base),
      target: targetKey.value?.key.code === key.code,
      'error-key': wrongKey.value?.code === key.code && targetKey.value?.key.code !== key.code,
    },
  ]
}

const label = (key: PhysicalKey) => key.base.toUpperCase()
const fingers = [
  ['pinky', '小指'],
  ['ring', '无名指'],
  ['middle', '中指'],
  ['index', '食指'],
  ['thumb', '拇指'],
] as const
</script>

<template>
  <div class="keyboard" role="img" :aria-label="target ? `屏幕键盘，目标 ${target === ' ' ? '空格' : target}` : '屏幕键盘'">
    <div class="key-row">
      <span v-for="k in rows[0]" :key="k.code" class="key" :class="classes(k)">{{ label(k) }}</span>
    </div>
    <div class="key-row">
      <span class="key pinky control">Tab</span>
      <span v-for="k in rows[1]" :key="k.code" class="key" :class="classes(k)">{{ label(k) }}</span>
    </div>
    <div class="key-row">
      <span class="key pinky control">Caps</span>
      <span v-for="k in rows[2]" :key="k.code" class="key" :class="classes(k)">{{ label(k) }}</span>
      <span class="key pinky control">Enter</span>
    </div>
    <div class="key-row">
      <span class="key pinky shift" :class="{ target: targetShift === 'left' }">Shift</span>
      <span v-for="k in rows[3]" :key="k.code" class="key" :class="classes(k)">{{ label(k) }}</span>
      <span class="key pinky shift" :class="{ target: targetShift === 'right' }">Shift</span>
    </div>
    <div class="key-row">
      <span class="key spacer" />
      <span class="key thumb space" :class="{ learned: true, target: target === ' ' }">空格</span>
      <span class="key spacer" />
    </div>
  </div>
  <div v-if="legend" class="finger-legend">
    <span v-for="[id, name] in fingers" :key="id"><i class="finger-dot" :style="{ '--finger': `var(--${id})` }" />{{ name }}</span>
  </div>
</template>
