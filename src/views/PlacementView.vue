<script setup lang="ts">
import { isBackKey } from '../ui/back'
import { play } from '../audio/sfx'
import { computed, onUnmounted, ref, shallowRef } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import TypedText from '../components/games/TypedText.vue'
import { lessonNumber, lessons, units } from '../content/course'
import words from '../content/course-words.json'
import { useKeyHandler } from '../game/input'
import { charFromEvent } from '../game/keyboard'
import { assess, PLACEMENT_ID, PlacementSession, placementText, type Placement } from '../game/modes/placement'
import { useProgress } from '../progress/useProgress'
import { useScreen } from '../ui/screen'

const router = useRouter()
const { record, markPassed } = useProgress()

type Stage = 'ready' | 'testing' | 'result'
const stage = ref<Stage>('ready')
const session = shallowRef<PlacementSession | null>(null)
const frame = ref(0)
const outcome = ref<{ placement: Placement; wpm: number; accuracy: number } | null>(null)

// The result keeps the teaching background; the prototype's result-screen class is the magic world's.
useScreen(() => ({ screen: stage.value === 'ready' ? 'ready-screen' : '' }))

let raf = 0
function loop() {
  const s = session.value
  if (!s) return
  s.update()
  frame.value++
  if (s.finished) return finish(s)
  raf = requestAnimationFrame(loop)
}
onUnmounted(() => cancelAnimationFrame(raf))

function start() {
  session.value = new PlacementSession(placementText(units, words), () => performance.now())
  stage.value = 'testing'
  raf = requestAnimationFrame(loop)
}

function finish(s: PlacementSession) {
  const placement = assess(s.track, units)
  const play = s.result()
  record(PLACEMENT_ID, 0, play, 'placement')
  markPassed(placement.passed)
  outcome.value = { placement, wpm: play.wpm ?? 0, accuracy: play.accuracy ?? 0 }
  stage.value = 'result'
}

const recommended = computed(() => {
  const o = outcome.value
  if (!o) return undefined
  return lessons.find((l) => !o.placement.passed.includes(l.id))
})

function goRecommended() {
  if (recommended.value) router.push(`/teaching/${recommended.value.id}`)
  else router.push('/teaching')
}

useKeyHandler((e) => {
  if (stage.value === 'ready') {
    if (isBackKey(e)) router.push('/teaching')
    else if (e.key === ' ' || e.key === 'Enter') start()
    else return false
    return true
  }
  if (stage.value === 'result') {
    if (e.key === 'Enter') goRecommended()
    else if (e.key.toLowerCase() === 'r') start()
    else if (isBackKey(e)) router.push('/teaching')
    else return false
    return true
  }
  const s = session.value
  if (e.key === 'Escape') {
    cancelAnimationFrame(raf)
    session.value = null
    stage.value = 'ready'
    return true
  }
  const char = charFromEvent(e)
  if (!s || char === null) return false
  if (e.repeat) return true
  const hit = s.press(char)
  if (hit) play(hit === 'wrong' ? 'miss' : 'key')
  frame.value++
  return true
})

const view = computed(() => {
  void frame.value
  const s = session.value
  if (!s) return null
  const secs = Math.ceil(s.leftMs / 1000)
  return {
    left: `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`,
    share: (s.leftMs / 60000) * 100,
    accuracy: s.stats.accuracy,
    wpm: s.stats.wpm,
    typed: s.track.index,
  }
})

const unitRows = computed(() => {
  const o = outcome.value
  if (!o) return []
  return units.map((u) => {
    const passed = u.lessons.filter((l) => o.placement.passed.includes(l.id)).length
    const accuracy = o.placement.unitAccuracy[u.id]
    return { name: u.name, accuracy, passed, total: u.lessons.length }
  })
})
</script>

<template>
  <div v-if="stage === 'ready'" class="ready-views">
    <div class="ready-view default-ready teaching-ready">
      <svg class="scene-background desktop-scene" viewBox="0 0 1200 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <use href="#training-stage" width="1200" height="360" />
      </svg>
      <svg class="scene-background mobile-scene" viewBox="300 0 600 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <use href="#training-stage" width="1200" height="360" />
      </svg>
      <section class="ready-shell panel">
        <span class="chip">教学 · 定级测验</span>
        <h1>1 分钟定级测验</h1>
        <p>文字按课程顺序出现：基准行、上排、下排、Shift 与标点、数字。打得准的课会直接计为通过，结束后推荐你从哪一课开始。</p>
        <div class="ready-summary">
          <div>时长<strong>1 分钟</strong></div>
          <div>看重<strong>准确率</strong></div>
          <div>测验中放弃<strong>Esc</strong></div>
        </div>
        <button class="ready-prompt" type="button" @click="start">按 <kbd>空格</kbd> 开始 <span class="muted">第一个按键开始计时</span></button>
        <RouterLink class="text-link" to="/teaching">跳过测验，返回课程<kbd>Q</kbd></RouterLink>
      </section>
    </div>
  </div>

  <template v-else-if="stage === 'testing' && session && view">
    <div class="lesson-header">
      <div>
        <span class="match-kicker">教学 · 定级测验</span>
        <h1>打得越准，跳过的课越多</h1>
      </div>
      <span class="pause-label">放弃 <kbd>Esc</kbd></span>
    </div>
    <div class="lesson-performance panel">
      <div class="lesson-stage">
        <p>
          <strong>剩余时间 {{ view.left }}</strong>
          <span>{{ view.typed }} / {{ session.track.text.length }} 字符</span>
        </p>
        <div class="progress-track"><span :style="{ width: `${view.share}%` }" /></div>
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
    <section class="typing-console passage-console placement-console">
      <div class="console-heading">
        <strong>{{ view.typed === 0 ? '打出第一个字母开始计时' : '保持准确，继续输入' }}</strong>
        <span>按错停在原处，打对才继续</span>
      </div>
      <div class="passage-text" lang="en"><TypedText :track="session.track" :version="frame" /></div>
    </section>
  </template>

  <template v-else-if="stage === 'result' && outcome">
    <RouterLink class="back-link" to="/teaching">
      <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-back" /></svg>返回教学<kbd>Q</kbd>
    </RouterLink>
    <div class="result-layout">
      <section class="result-summary panel">
        <span class="chip">教学 · 定级测验</span>
        <h1>{{ outcome.placement.passed.length > 0 ? `${outcome.placement.passed.length} 课计为通过` : '从第一课开始' }}</h1>
        <div class="result-metrics">
          <div class="result-metric">
            <p>准确率</p>
            <strong class="numeric">{{ Math.floor(outcome.accuracy) }}</strong><span class="unit">%</span>
          </div>
          <div class="result-metric">
            <p>速度</p>
            <strong class="numeric">{{ outcome.wpm }}</strong><span class="unit">WPM</span>
          </div>
        </div>
        <p class="next-star-hint">没测到的课不会跳过；推荐课之后的课程照常一课一课解锁。</p>
      </section>
      <section class="result-detail panel">
        <h2>各单元</h2>
        <ul class="result-condition-list">
          <li v-for="u in unitRows" :key="u.name" :class="{ missed: u.passed < u.total }">
            <svg class="status-icon" viewBox="0 0 24 24" aria-hidden="true"><use :href="u.passed === u.total ? '#i-check' : '#i-circle'" /></svg>
            <div>
              <strong>{{ u.name }}</strong>
              <p>{{ u.accuracy === undefined ? '这次没有测到' : `准确率 ${u.accuracy}%` }} · 通过 {{ u.passed }} / {{ u.total }} 课</p>
            </div>
          </li>
        </ul>
        <div v-if="recommended" class="unlock-notice">
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-unlock" /></svg>
          <div>
            <strong>推荐从这一课开始</strong>
            <span>第 {{ lessonNumber(recommended) }} 课 · {{ recommended.title }}</span>
          </div>
        </div>
        <div class="result-actions">
          <button class="button" type="button" @click="goRecommended">{{ recommended ? '开始这一课' : '返回课程' }}<kbd>Enter</kbd></button>
          <button class="button secondary" type="button" @click="start">重新测验<kbd>R</kbd></button>
        </div>
        <div class="result-return">
          <RouterLink class="text-link" to="/teaching">返回教学<kbd>Q</kbd></RouterLink>
        </div>
      </section>
    </div>
  </template>
</template>

<style scoped>
.placement-console {
  margin-top: 1.25rem;
}
</style>
