<script setup lang="ts">
import { play } from '../../audio/sfx'
import { computed, onMounted, onUnmounted, ref } from 'vue'
import type { AdventureLevel } from '../../content/adventure'
import { charFromEvent } from '../../game/keyboard'
import { PassageSession } from '../../game/modes/passage'
import type { PlayResult } from '../../game/stars'
import TypedText from './TypedText.vue'

const props = defineProps<{ level: AdventureLevel; kicker: string; clock: () => number; paused: boolean }>()
const emit = defineEmits<{ finish: [result: PlayResult]; pause: [] }>()

const params = props.level.params as { text: string; targetWpm: number }
const session = new PassageSession(params.text, params.targetWpm, props.clock)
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
  return {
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
  <div class="game-foot"><span>绿底为已打 · 下划线为当前 · 红框为错误</span><span><kbd>Esc</kbd> 暂停</span></div>
</template>
