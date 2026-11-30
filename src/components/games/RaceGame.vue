<script setup lang="ts">
import { play } from '../../audio/sfx'
import { computed, onMounted, onUnmounted, ref } from 'vue'
import type { AdventureLevel } from '../../content/adventure'
import { charFromEvent } from '../../game/keyboard'
import { RaceSession } from '../../game/modes/race'
import type { PlayResult } from '../../game/stars'
import TypedText from './TypedText.vue'
import { errorMode } from './errorMode'

const props = defineProps<{ level: AdventureLevel; kicker: string; clock: () => number; paused: boolean }>()
const emit = defineEmits<{ finish: [result: PlayResult]; pause: [] }>()

const params = props.level.params as { text: string; ai: number[] }
const race = new RaceSession(params.text, params.ai, props.clock, errorMode())
const frame = ref(0)
const RACE_METRES = 1000
const CAR_CLASSES = ['player-car', 'ai-car-one', 'ai-car-two', 'ai-car-three']
// Each car keeps its own lane, left to right across the road.
const LANES = [0.38, 0.12, 0.64, 0.88]

let raf = 0
function loop() {
  frame.value++
  if (race.finished) {
    emit('finish', race.result())
    return
  }
  raf = requestAnimationFrame(loop)
}
onMounted(() => (raf = requestAnimationFrame(loop)))
onUnmounted(() => cancelAnimationFrame(raf))

// The road runs in perspective from the bottom edge (x 14%–86%) to the finish line near the top (x 40%–60%).
function carStyle(progress: number, lane: number) {
  const y = 84 - progress * 56
  const depth = (84 - y) / 56
  const left = 14 + 26 * depth
  const right = 86 - 26 * depth
  return { '--car-x': `${left + (right - left) * lane}%`, '--car-y': `${y}%`, scale: `${1 - 0.45 * depth}`, zIndex: Math.round(100 - depth * 50) }
}

const view = computed(() => {
  void frame.value
  const racers = race.racers()
  const order = [...racers].sort((a, b) => b.progress - a.progress)
  const rank = race.rank
  const me = racers[0]
  const leader = order.find((r) => !r.player)!
  const gap = Math.round(Math.abs(leader.progress - me.progress) * RACE_METRES)
  const secs = Math.floor(race.elapsedMs / 1000)
  return {
    racers: racers.map((r, i) => ({ ...r, cls: CAR_CLASSES[i], place: order.indexOf(r) + 1, style: carStyle(r.progress, LANES[i]) })),
    rank,
    gapText: rank === 1 ? `领先 ${order[1].name}` : `距第 1 名`,
    gap: rank === 1 ? Math.round((me.progress - order[1].progress) * RACE_METRES) : gap,
    time: `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`,
    countdown: Math.ceil(race.countdownMs / 1000),
    wpm: race.stats.wpm,
    accuracy: race.stats.accuracy,
  }
})

function onKey(e: KeyboardEvent): boolean {
  if (e.key === 'Backspace' && !props.paused) {
    if (race.track.backspace()) frame.value++
    return true
  }
  const char = charFromEvent(e)
  if (char === null || props.paused) return false
  if (e.repeat) return true
  const hit = race.press(char)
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
      <span class="match-kicker">{{ kicker }} · 赛车追逐</span>
      <h1>{{ level.title }}</h1>
    </div>
    <div class="match-metrics">
      <div class="match-stat"><span>当前名次</span><strong class="numeric">{{ view.rank }}</strong><small>/ 4</small></div>
      <div class="match-stat"><span>用时</span><strong class="numeric">{{ view.time }}</strong></div>
      <div class="match-stat"><span>速度</span><strong class="numeric">{{ view.wpm }}</strong><small>WPM</small></div>
    </div>
    <button class="pause-trigger" type="button" aria-label="暂停游戏" @click="emit('pause')">
      <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-pause" /></svg><kbd>Esc</kbd>
    </button>
  </div>
  <div class="race-stage-field">
    <svg class="track-art" viewBox="0 0 1200 430" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="chase-sky" x2="0" y2="1"><stop stop-color="#75bad6" /><stop offset="1" stop-color="#e1edcc" /></linearGradient></defs><path fill="url(#chase-sky)" d="M0 0h1200v430H0z" /><path d="M0 145 180 64l180 84 220-65 260 35 200-60 160 85v287H0Z" fill="#639278" /><path d="M0 184q230-73 480-15T1200 146v284H0Z" fill="#8eae5a" /><path d="M452 110h296l346 320H106Z" fill="#e9e4cd" stroke="#35475b" stroke-width="5" /><path d="M465 110h270l332 320H133Z" fill="#ca5441" /><path d="M480 110h240l309 320H171Z" fill="#465768" /><path d="m540 112-154 318m214-318v318m60-318 154 318" stroke="#d4dbc9" stroke-width="5" stroke-dasharray="25 20" /><path d="m452 110-22 21h33l21-21m-74 40-30 29h35l28-29m-99 63-39 37h44l36-37m-113 74-57 55h49l54-55m639-176 22 21h-33l-21-21m74 40 30 29h-35l-28-29m99 63 39 37h-44l-36-37m113 74 57 55h-49l-54-55" fill="#f6edd2" /><path d="M480 116h240" stroke="#253d50" stroke-width="10" /><path d="M480 116h240" stroke="#fff8e5" stroke-width="10" stroke-dasharray="10 10" /><path d="m30 275 103-22m967 6 70 18M0 341l85-25m1016 24 99 24" stroke="#d5dfab" stroke-width="6" stroke-linecap="round" /></svg>
    <div class="finish-label">终点</div>
    <div v-for="r in view.racers" :key="r.name" class="track-car" :class="r.cls" :style="r.style">
      <span class="car-label">{{ r.place }} · {{ r.name }}</span>
      <svg class="car-sprite" viewBox="0 0 100 160" aria-hidden="true"><use href="#race-car-body" /></svg>
    </div>
    <div class="race-gap">{{ view.gapText }} <strong class="numeric">{{ view.gap }} m</strong></div>
    <div v-if="view.countdown > 0" class="race-countdown" aria-live="assertive">{{ view.countdown }}</div>
  </div>
  <section class="typing-console race-console">
    <div class="console-heading">
      <strong>{{ view.countdown > 0 ? '准备起步' : '输入文字，驱动赛车' }}</strong>
      <span>打对一个字符，赛车前进一步</span>
    </div>
    <div class="race-type-text" lang="en"><TypedText :track="race.track" :version="frame" /></div>
    <div class="race-input-footer">
      <span>准确率 <b>{{ view.accuracy }}%</b></span>
      <span>{{ race.track.mode === 'free' ? '打错可继续，按退格修正' : '按错时赛车停下，打对才能继续' }}</span>
    </div>
  </section>
  <div class="game-foot"><span>争取第 1 名获得 3 星</span><span><kbd>Esc</kbd> 暂停</span></div>
</template>

<style scoped>
.race-countdown {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  font: 400 6rem var(--font-display);
  color: #fff7db;
  text-shadow: 0 6px 0 #20344f;
  background: #20344f44;
  z-index: 200;
}
</style>
