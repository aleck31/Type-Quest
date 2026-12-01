<script setup lang="ts">
import { play } from '../../audio/sfx'
import { computed, ref } from 'vue'
import type { AdventureLevel } from '../../content/adventure'
import { keyZonePhases, keyZones } from '../../content/practice'
import { shiftKeys } from '../../game/input'
import { charFromEvent, directionFrom, fingerName, keyForChar, shiftSideFor } from '../../game/keyboard'
import { KeysSession, PHASE_NAMES, type PressOutcome } from '../../game/modes/keys'
import type { PlayResult } from '../../game/stars'
import HandsGuide from '../HandsGuide.vue'
import ScreenKeyboard from '../ScreenKeyboard.vue'
import { useTicker } from './useTicker'
import { useProgress } from '../../progress/useProgress'

const props = defineProps<{ level: AdventureLevel; kicker: string; clock: () => number; paused: boolean }>()
const emit = defineEmits<{ finish: [result: PlayResult]; pause: [] }>()

const zone = keyZones.find((z) => z.id === props.level.params.zone) ?? keyZones[0]
const session = new KeysSession(keyZonePhases(zone.id), props.clock)
const version = ref(0)
const feedback = ref<PressOutcome | null>(null)
const tick = useTicker(500)
const learned = new Set([...zone.known, ...zone.lesson.keys])
const hints = useProgress().progress.value.settings.keyboardHints !== false

const label = (c: string) => (c === ' ' ? '空格' : /[a-z]/.test(c) ? c.toUpperCase() : c)

const view = computed(() => {
  void version.value
  void tick.value
  const target = session.target
  const key = target ? keyForChar(target) : undefined
  const phase = session.phases[session.phase]
  return {
    target,
    key,
    finger: key ? fingerName(key.key) : '',
    shiftHint: key?.shift ? `按住${shiftSideFor(key.key) === 'right' ? '右' : '左'} Shift，再按 ${label(target!)}` : '',
    phase,
    progress: phase ? Math.round((session.index / phase.text.length) * 100) : 100,
    upcoming: session.upcoming(),
    accuracy: session.accuracy,
    wpm: session.wpm,
  }
})

const error = computed(() => {
  const f = feedback.value
  if (!f || f.kind === 'correct') return null
  const t = f.expected
  const key = keyForChar(t)!.key
  if (f.kind === 'wrong-shift') {
    const side = f.shiftSide === 'right' ? '右' : '左'
    return { title: `大写要用对侧的 Shift：按住${side} Shift，再按 ${label(t)}。`, detail: `${side}手小指按 Shift，${fingerName(key)}按 ${label(t)}。` }
  }
  const dir = directionFrom(f.actual, t)
  if (!dir) return { title: `这里要大写 ${t}。`, detail: `按住${shiftSideFor(key) === 'right' ? '右' : '左'} Shift，再按 ${label(t)}。` }
  return { title: `刚才按的是 ${label(f.actual)}。${label(t)} 在 ${label(f.actual)} 的${dir}。`, detail: `用${fingerName(key)}按 ${label(t)}。` }
})

function onKey(e: KeyboardEvent): boolean {
  const char = charFromEvent(e)
  if (char === null || props.paused) return false
  if (e.repeat) return true
  feedback.value = session.press(char, (side) => shiftKeys.isHeld(side)) ?? null
  if (feedback.value) play(feedback.value.kind === 'correct' ? 'key' : 'miss')
  version.value++
  if (session.finished) emit('finish', session.result())
  return true
}

defineExpose({ onKey })
</script>

<template>
  <div class="lesson-header">
    <div>
      <span class="match-kicker">{{ kicker }}</span>
      <h1>{{ level.title }}</h1>
    </div>
    <button class="pause-label" type="button" @click="emit('pause')">暂停 <kbd>Esc</kbd></button>
  </div>

  <div class="lesson-performance panel">
    <div class="lesson-stage">
      <p>
        <strong>第{{ ['一', '二', '三'][session.phase] }}阶段 · {{ view.phase?.name }}</strong>
        <span>{{ session.index }} / {{ view.phase?.text.length }}</span>
      </p>
      <div class="progress-track"><span :style="{ width: `${view.progress}%` }" /></div>
      <div class="stage-markers">
        <span v-for="(_, i) in PHASE_NAMES" :key="i" class="stage-marker" :class="{ complete: i < session.phase, active: i === session.phase }" />
      </div>
    </div>
    <div class="performance-stat">
      <strong class="numeric">{{ view.accuracy }}%</strong>
      <span>准确率</span>
    </div>
    <div class="performance-stat">
      <strong class="numeric">{{ view.wpm }}</strong>
      <span>WPM</span>
    </div>
  </div>

  <div v-if="error" class="error-banner" role="status">
    <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-hint" /></svg>
    <div>
      <strong>{{ error.title }}</strong>
      <p>{{ error.detail }}</p>
    </div>
  </div>

  <section class="lesson-workspace panel" :class="{ 'no-hints': !hints }">
    <aside class="lesson-route">
      <h3>本次练习</h3>
      <ol>
        <li v-for="(name, i) in PHASE_NAMES" :key="name" :class="{ active: i === session.phase }">
          {{ name }}
          <span>{{ i < session.phase ? '已完成' : i === session.phase ? `${session.index} / ${view.phase?.text.length}` : '待开始' }}</span>
        </li>
      </ol>
    </aside>
    <div class="target-summary">
      <div class="target-key" :class="{ 'is-word': !!view.target && label(view.target).length > 1 }">{{ view.target ? label(view.target) : '' }}</div>
      <div class="target-information">
        <h2>{{ view.finger }}</h2>
        <p>接下来</p>
        <div class="upcoming-keys">
          <kbd v-for="(c, i) in view.upcoming" :key="i">{{ c === ' ' ? '␣' : label(c) }}</kbd>
        </div>
      </div>
    </div>
    <aside v-if="hints" class="hand-guide">
      <HandsGuide :hand="view.key?.key.finger === 'thumb' ? undefined : view.key?.key.hand" :finger="view.key?.key.finger" />
      <div>
        <strong>{{ view.finger }}</strong>
        <p>{{ view.shiftHint || (view.target ? `按 ${label(view.target)}` : '') }}</p>
      </div>
    </aside>
    <div v-if="hints" class="lesson-input-area">
      <div class="keyboard-training">
        <ScreenKeyboard :learned="learned" :target="view.target" :wrong="error && feedback?.kind === 'wrong' ? feedback.actual : undefined" legend />
      </div>
    </div>
  </section>
</template>
