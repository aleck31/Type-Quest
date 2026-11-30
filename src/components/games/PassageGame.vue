<script setup lang="ts">
import { play } from '../../audio/sfx'
import { computed, onMounted, onUnmounted, ref } from 'vue'
import type { AdventureLevel } from '../../content/adventure'
import { charFromEvent } from '../../game/keyboard'
import { PassageSession } from '../../game/modes/passage'
import type { PlayResult } from '../../game/stars'
import TypedText from './TypedText.vue'
import { errorMode } from './errorMode'

const props = defineProps<{ level: AdventureLevel; kicker: string; clock: () => number; paused: boolean }>()
const emit = defineEmits<{ finish: [result: PlayResult]; pause: [] }>()

const params = props.level.params as { text: string; targetWpm: number }
const session = new PassageSession(params.text, params.targetWpm, props.clock, errorMode())
const frame = ref(0)

let raf = 0
function loop() {
  session.update()
  frame.value++
  if (session.finished) {
    emit('finish', session.result())
    return
  }
  raf = requestAnimationFrame(loop)
}
onMounted(() => (raf = requestAnimationFrame(loop)))
onUnmounted(() => cancelAnimationFrame(raf))

const clockText = (ms: number) => {
  const secs = Math.ceil(ms / 1000)
  return `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`
}

const view = computed(() => {
  void frame.value
  const typed = session.track.index
  const total = session.track.text.length
  const wpm = session.stats.wpm
  const started = session.stats.elapsedMs > 0
  const diff = wpm - params.targetWpm
  // The pace car drives at the target speed from the first keystroke; staying ahead of it means meeting the target.
  const paceChars = (session.stats.elapsedMs * params.targetWpm * 5) / 60000
  return {
    progress: typed / total,
    paceProgress: Math.min(1, paceChars / total),
    left: clockText(session.leftMs),
    wpm,
    accuracy: session.stats.accuracy,
    typed,
    total,
    percent: Math.round((typed / total) * 100),
    // Speed is noisy over the first few seconds, so the pace readout waits for them.
    pace: !started || session.stats.elapsedMs < 4000 ? null : diff >= 0 ? `高于目标 ${diff} WPM` : `低于目标 ${-diff} WPM`,
    ahead: diff >= 0,
  }
})

function onKey(e: KeyboardEvent): boolean {
  if (e.key === 'Backspace' && !props.paused) {
    if (session.track.backspace()) frame.value++
    return true
  }
  const char = charFromEvent(e)
  if (char === null || props.paused) return false
  if (e.repeat) return true
  const hit = session.press(char)
  if (hit) play(hit === 'wrong' ? 'miss' : 'key')
  frame.value++
  return true
}

defineExpose({ onKey })
</script>

<template>
  <svg class="scene-background" viewBox="0 0 1200 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><use href="#race-stage" /></svg>
  <div class="match-top">
    <div class="match-heading">
      <span class="match-kicker">{{ kicker }} · 限时短文</span>
      <h1>{{ level.title }}</h1>
    </div>
    <div class="match-metrics">
      <div class="match-stat"><span>剩余时间</span><strong class="numeric">{{ view.left }}</strong></div>
      <div class="match-stat"><span>速度</span><strong class="numeric">{{ view.wpm }}</strong><small>WPM</small></div>
      <div class="match-stat"><span>准确率</span><strong class="numeric">{{ view.accuracy }}</strong><small>%</small></div>
    </div>
    <button class="pause-trigger" type="button" aria-label="暂停游戏" @click="emit('pause')">
      <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-pause" /></svg><kbd>Esc</kbd>
    </button>
  </div>
  <div class="passage-goal">
    <span><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-passage" /></svg> 在时限内打完短文</span>
    <span>目标 <b>{{ params.targetWpm }} WPM</b> · 准确率 <b>95%</b></span>
  </div>
  <div class="pace-track" aria-hidden="true">
    <span class="pace-start">起点</span>
    <span class="pace-finish">终点</span>
    <div class="pace-lane">
      <div class="pace-car ghost" :style="{ left: `calc(3% + ${view.paceProgress} * 86%)` }">
        <svg viewBox="0 0 100 160"><use href="#race-car-body" /></svg>
        <span>配速车 {{ params.targetWpm }} WPM</span>
      </div>
    </div>
    <div class="pace-lane">
      <div class="pace-car player" :style="{ left: `calc(3% + ${view.progress} * 86%)` }">
        <svg viewBox="0 0 100 160"><use href="#race-car-body" /></svg>
        <span>你</span>
      </div>
    </div>
  </div>
  <section class="typing-console passage-console">
    <div class="console-heading">
      <strong>{{ view.typed === 0 ? '打出第一个字母开始计时' : '保持节奏，继续输入' }}</strong>
      <span>已完成 <b class="numeric">{{ view.percent }}%</b></span>
    </div>
    <div class="passage-text" lang="en"><TypedText :track="session.track" :version="frame" /></div>
    <div class="passage-scale">
      <div class="progress-track"><span :style="{ width: `${view.percent}%` }" /></div>
      <span>{{ view.typed }} / {{ view.total }} 字符</span>
    </div>
  </section>
  <div class="pace-marker">
    <span class="pace-flag"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-car" /></svg> 当前节奏</span>
    <strong>{{ view.pace ?? '起步中' }}</strong>
    <span>{{ view.ahead ? '保持准确率可拿 3 星' : `达到 ${params.targetWpm} WPM 可拿 2 星` }}</span>
  </div>
  <div class="game-foot"><span>绿底为已打 · 下划线为当前 · 红框为错误{{ session.track.mode === 'free' ? ' · 打错可继续，按退格修正' : '' }}</span><span><kbd>Esc</kbd> 暂停</span></div>
</template>

<style scoped>
.pace-track {
  position: relative;
  display: grid;
  gap: 0.35rem;
  margin: 1rem 0 1.25rem;
  padding: 0.55rem 0;
  border: 3px solid #344c65;
  border-radius: 0.8rem;
  background:
    repeating-linear-gradient(90deg, #ca5441 0 18px, #f6edd2 18px 36px) top / 100% 6px no-repeat,
    repeating-linear-gradient(90deg, #ca5441 0 18px, #f6edd2 18px 36px) bottom / 100% 6px no-repeat,
    #465768;
  box-shadow: 0 6px 0 #263e54;
  overflow: hidden;
}
.pace-lane {
  position: relative;
  height: 2.4rem;
  border-bottom: 2px dashed #d4dbc966;
}
.pace-lane:last-child {
  border-bottom: 0;
}
.pace-start,
.pace-finish {
  position: absolute;
  top: 0;
  bottom: 0;
  display: grid;
  place-items: center;
  width: 2.2rem;
  font-size: 0.6875rem;
  font-weight: 700;
  writing-mode: vertical-rl;
  color: #20344f;
  z-index: 1;
}
.pace-start {
  left: 0;
  background: #fff7db;
}
.pace-finish {
  right: 0;
  background: repeating-conic-gradient(#20344f 0 25%, #fff7db 0 50%) 0 0 / 12px 12px;
  color: transparent;
}
.pace-car {
  position: absolute;
  top: 50%;
  display: flex;
  align-items: center;
  gap: 0.35rem;
  transform: translate(0, -50%);
  transition: left 0.15s linear;
  white-space: nowrap;
  z-index: 2;
}
.pace-car svg {
  width: 2.1rem;
  height: 3.4rem;
  transform: rotate(90deg);
  margin: 0 0.6rem;
}
.pace-car span {
  padding: 0.1rem 0.4rem;
  border: 1px solid #526278;
  border-radius: 0.35rem;
  background: #fff8e4;
  color: #20344f;
  font-size: 0.75rem;
  font-weight: 600;
}
.pace-car.player {
  --car-color: #d64f3c;
}
.pace-car.player span {
  background: #f9d77d;
  border: 2px solid #6e4d2b;
}
.pace-car.ghost {
  --car-color: #e7b64e;
  opacity: 0.75;
}
@media (prefers-reduced-motion: reduce) {
  .pace-car {
    transition: none;
  }
}
</style>
