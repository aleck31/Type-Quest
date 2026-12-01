<script setup lang="ts">
import { isBackKey } from '../ui/back'
import { play as sound } from '../audio/sfx'
import { computed, onUnmounted, ref, shallowRef, triggerRef, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import HandsGuide from '../components/HandsGuide.vue'
import ScreenKeyboard from '../components/ScreenKeyboard.vue'
import StarStrip from '../components/StarStrip.vue'
import XpGain from '../components/XpGain.vue'
import { lessonById, lessonNumber, lessonPhases, lessons, lessonStars, unitOf } from '../content/course'
import { shiftKeys, useKeyHandler } from '../game/input'
import { charFromEvent, directionFrom, fingerName, keyForChar, shiftSideFor } from '../game/keyboard'
import { keysBefore, KeysSession, PHASE_NAMES, type PressOutcome } from '../game/modes/keys'
import { levelStates } from '../game/progression'
import { starsFor, type PlayResult } from '../game/stars'
import { units } from '../content/course'
import { totalXp } from '../progress/growth'
import { useProgress } from '../progress/useProgress'

const route = useRoute()
const router = useRouter()
const { progress, record } = useProgress()
const hints = computed(() => progress.value.settings.keyboardHints !== false)

const lesson = computed(() => lessonById(String(route.params.lessonId)))

// Clock that stops while paused, so pauses do not lower the measured speed.
let pausedTotal = 0
let pausedAt: number | null = null
const clock = () => performance.now() - pausedTotal - (pausedAt === null ? 0 : performance.now() - pausedAt)

const session = shallowRef<KeysSession | null>(null)
const feedback = ref<PressOutcome | null>(null)
const paused = ref(false)
const tick = ref(0)
const result = ref<{ stars: number; play: PlayResult; previousWpm?: number; xp: [number, number] } | null>(null)
const pauseDialog = ref<HTMLDialogElement | null>(null)

const timer = window.setInterval(() => tick.value++, 500)
onUnmounted(() => window.clearInterval(timer))

function start() {
  const l = lesson.value
  if (!l) return
  pausedTotal = 0
  pausedAt = null
  paused.value = false
  feedback.value = null
  result.value = null
  session.value = new KeysSession(lessonPhases(l), clock)
}

watch(
  () => route.params.lessonId,
  () => {
    const l = lesson.value
    const states = levelStates(lessons.map((x) => x.id), progress.value)
    if (!l || states[lessons.indexOf(l)] === 'locked') {
      router.replace('/teaching')
      return
    }
    start()
  },
  { immediate: true },
)

function setPaused(value: boolean) {
  if (value === paused.value || result.value) return
  paused.value = value
  if (value) {
    pausedAt = performance.now()
    pauseDialog.value?.showModal()
  } else {
    if (pausedAt !== null) pausedTotal += performance.now() - pausedAt
    pausedAt = null
    pauseDialog.value?.close()
  }
}

function finish(s: KeysSession) {
  const l = lesson.value!
  const play = s.result()
  const stars = starsFor(play, lessonStars)
  const previousWpm = progress.value.levels[l.id]?.best.wpm
  const xpBefore = totalXp(progress.value)
  record(l.id, stars, play, 'keys')
  sound('win')
  result.value = { stars, play, previousWpm, xp: [xpBefore, totalXp(progress.value)] }
}

const nextLesson = computed(() => {
  const l = lesson.value
  return l ? lessons[lessons.indexOf(l) + 1] : undefined
})
const nextOpen = computed(() => !!nextLesson.value && (progress.value.levels[lesson.value!.id]?.stars ?? 0) >= 1)

function goNext() {
  if (nextLesson.value && nextOpen.value) router.push(`/teaching/${nextLesson.value.id}`)
}

useKeyHandler((e) => {
  if (result.value) {
    if (e.key === 'Enter') goNext()
    else if (e.key.toLowerCase() === 'r') start()
    else if (isBackKey(e)) router.push('/teaching')
    else return false
    return true
  }
  if (e.key === 'Escape') {
    setPaused(!paused.value)
    return true
  }
  if (paused.value) {
    if (e.key.toLowerCase() === 'r') {
      pauseDialog.value?.close()
      start()
    } else if (e.key.toLowerCase() === 'q') {
      pauseDialog.value?.close()
      router.push('/teaching')
    }
    return true
  }
  const s = session.value
  const char = charFromEvent(e)
  if (!s || char === null) return false
  if (e.repeat) return true
  feedback.value = s.press(char, (side) => shiftKeys.isHeld(side)) ?? null
  if (feedback.value) sound(feedback.value.kind === 'correct' ? 'key' : 'miss')
  triggerRef(session)
  if (s.finished) finish(s)
  return true
})

// Display helpers
const label = (c: string) => (c === ' ' ? '空格' : /[a-z]/.test(c) ? c.toUpperCase() : c)
const target = computed(() => session.value?.target)
const targetKey = computed(() => (target.value ? keyForChar(target.value) : undefined))
const finger = computed(() => (targetKey.value ? fingerName(targetKey.value.key) : ''))
const shiftHint = computed(() => {
  const t = targetKey.value
  if (!t?.shift) return ''
  return `按住${shiftSideFor(t.key) === 'right' ? '右' : '左'} Shift，再按 ${label(target.value!)}`
})
const learned = computed(() => {
  const l = lesson.value
  return new Set(l ? [...keysBefore(units, l.id), ...l.keys] : [])
})
const phase = computed(() => session.value?.phases[session.value.phase])
const phaseProgress = computed(() => {
  const s = session.value
  if (!s || !phase.value) return 0
  return Math.round((s.index / phase.value.text.length) * 100)
})
const accuracy = computed(() => session.value?.accuracy ?? 100)
const wpm = computed(() => (tick.value, session.value?.wpm ?? 0))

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

const conditions = computed(() => {
  const r = result.value
  if (!r) return []
  const acc = r.play.accuracy ?? 0
  return [
    { title: '完成三个小阶段', detail: '全部完成', stars: 1, met: r.stars >= 1 },
    { title: '准确率达到 90%', detail: `本次准确率 ${acc}%`, stars: 2, met: r.stars >= 2 },
    { title: '准确率达到 97%', detail: `本次按错 ${r.play.mistakes} 次`, stars: 3, met: r.stars >= 3 },
  ]
})
const nextStarHint = computed(() => {
  const r = result.value
  if (!r || r.stars >= 3) return ''
  return r.stars === 2 ? '准确率达到 97% 可得 3 星。' : '准确率达到 90% 可得 2 星。'
})
const isRecord = computed(() => {
  const r = result.value
  return !!r && r.previousWpm !== undefined && (r.play.wpm ?? 0) > r.previousWpm
})
</script>

<template>
  <template v-if="lesson && session">
    <template v-if="!result">
      <div class="lesson-header">
        <div>
          <RouterLink class="back-link" to="/teaching">
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-back" /></svg>返回教学
          </RouterLink>
          <h1>第 {{ lessonNumber(lesson) }} 课 · {{ lesson.title }}</h1>
        </div>
        <button class="pause-label" type="button" @click="setPaused(true)">暂停 <kbd>Esc</kbd></button>
      </div>

      <div class="lesson-performance panel">
        <div class="lesson-stage">
          <p>
            <strong>第{{ ['一', '二', '三'][session.phase] }}阶段 · {{ phase?.name }}</strong>
            <span>{{ session.index }} / {{ phase?.text.length }}</span>
          </p>
          <div class="progress-track"><span :style="{ width: `${phaseProgress}%` }" /></div>
          <div class="stage-markers">
            <span
              v-for="(_, i) in PHASE_NAMES"
              :key="i"
              class="stage-marker"
              :class="{ complete: i < session.phase, active: i === session.phase }"
            />
          </div>
        </div>
        <div class="performance-stat">
          <strong class="numeric">{{ accuracy }}%</strong>
          <span>准确率</span>
        </div>
        <div class="performance-stat">
          <strong class="numeric">{{ wpm }}</strong>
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
          <h3>本课路线</h3>
          <ol>
            <li v-for="(name, i) in PHASE_NAMES" :key="name" :class="{ active: i === session.phase }">
              {{ name }}
              <span>{{ i < session.phase ? '已完成' : i === session.phase ? `${session.index} / ${phase?.text.length}` : '待开始' }}</span>
            </li>
          </ol>
        </aside>
        <div class="target-summary">
          <div class="target-key" :class="{ 'is-word': !!target && label(target).length > 1 }">{{ target ? label(target) : '' }}</div>
          <div class="target-information">
            <h2>{{ finger }}</h2>
            <p>接下来</p>
            <div class="upcoming-keys">
              <kbd v-for="(c, i) in session.upcoming()" :key="i">{{ c === ' ' ? '␣' : label(c) }}</kbd>
            </div>
          </div>
        </div>
        <aside v-if="hints" class="hand-guide">
          <HandsGuide :hand="targetKey?.key.finger === 'thumb' ? undefined : targetKey?.key.hand" :finger="targetKey?.key.finger" />
          <div>
            <strong>{{ finger }}</strong>
            <p>{{ shiftHint || (target ? `按 ${label(target)}` : '') }}</p>
          </div>
        </aside>
        <div v-if="hints" class="lesson-input-area">
          <div class="keyboard-training">
            <ScreenKeyboard :learned="learned" :target="target" :wrong="error && feedback?.kind === 'wrong' ? feedback.actual : undefined" legend />
          </div>
        </div>
      </section>
    </template>

    <template v-else>
      <RouterLink class="back-link" to="/teaching">
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-back" /></svg>返回教学<kbd>Q</kbd>
      </RouterLink>
      <div class="result-layout">
        <section class="result-summary panel">
          <span class="chip">教学 · {{ unitOf(lesson).name }}</span>
          <h1>第 {{ lessonNumber(lesson) }} 课完成</h1>
          <StarStrip :stars="result.stars" large />
          <p>{{ lesson.title }}</p>
          <div class="result-metrics">
            <div class="result-metric">
              <p>准确率</p>
              <strong class="numeric">{{ Math.round(result.play.accuracy ?? 0) }}</strong><span class="unit">%</span>
              <p>按错 {{ result.play.mistakes }} 次</p>
            </div>
            <div class="result-metric">
              <p>速度</p>
              <strong class="numeric">{{ result.play.wpm }}</strong><span class="unit">WPM</span>
              <div v-if="isRecord" class="record-display">
                <svg viewBox="0 0 96 112" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><use href="#record-medal" /></svg>
                <span class="chip record">新纪录</span>
              </div>
              <p v-if="isRecord" class="record-comparison">比个人最好快 {{ (result.play.wpm ?? 0) - (result.previousWpm ?? 0) }} WPM</p>
            </div>
          </div>
          <XpGain :before="result.xp[0]" :after="result.xp[1]" />
          <p v-if="nextStarHint" class="next-star-hint">{{ nextStarHint }}</p>
        </section>
        <section class="result-detail panel">
          <h2>星级条件</h2>
          <ul class="result-condition-list">
            <li v-for="c in conditions" :key="c.title" :class="{ missed: !c.met }">
              <svg class="status-icon" viewBox="0 0 24 24" aria-hidden="true"><use :href="c.met ? '#i-check' : '#i-circle'" /></svg>
              <div>
                <strong>{{ c.title }}</strong>
                <p>{{ c.detail }}</p>
              </div>
              <StarStrip :stars="c.met ? c.stars : 0" :total="c.stars" />
            </li>
          </ul>
          <div v-if="nextLesson && nextOpen" class="unlock-notice">
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-unlock" /></svg>
            <div>
              <strong>下一课已开放</strong>
              <span>第 {{ lessonNumber(nextLesson) }} 课 · {{ nextLesson.title }}</span>
            </div>
          </div>
          <div class="result-actions">
            <button v-if="nextLesson && nextOpen" class="button" type="button" @click="goNext">下一课<kbd>Enter</kbd></button>
            <button class="button secondary" type="button" @click="start">再练一次<kbd>R</kbd></button>
          </div>
          <div class="result-return">
            <RouterLink class="text-link" to="/teaching">返回教学<kbd>Q</kbd></RouterLink>
          </div>
        </section>
      </div>
    </template>

    <dialog ref="pauseDialog" class="pause-dialog" aria-label="暂停菜单" @cancel.prevent="setPaused(false)">
      <section class="pause-panel panel">
        <div class="pause-medallion">
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-pause" /></svg>
        </div>
        <span class="match-kicker">{{ lesson.title }} · 第 {{ lessonNumber(lesson) }} 课</span>
        <h1>已暂停</h1>
        <p>计时已停止</p>
        <div class="pause-actions">
          <button class="button" type="button" @click="setPaused(false)">继续 <kbd>Esc</kbd></button>
          <button class="button secondary" type="button" @click="pauseDialog?.close(); start()">重新开始 <kbd>R</kbd></button>
          <RouterLink class="text-link" to="/teaching">返回教学<kbd>Q</kbd></RouterLink>
        </div>
      </section>
    </dialog>
  </template>
</template>
