<script setup lang="ts">
import { computed, nextTick, ref, shallowRef, watch, type Component } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import StarStrip from '../components/StarStrip.vue'
import DefenseGame from '../components/games/DefenseGame.vue'
import PassageGame from '../components/games/PassageGame.vue'
import RaceGame from '../components/games/RaceGame.vue'
import SpellGame from '../components/games/SpellGame.vue'
import WordGame from '../components/games/WordGame.vue'
import { levelNumber, MODE_NAMES, starTexts, worldById, worlds, worldStatus, type AdventureLevel } from '../content/adventure'
import type { Mode } from '../content/types'
import { useKeyHandler } from '../game/input'
import { starsFor, type PlayResult, type StarRules } from '../game/stars'
import { useProgress } from '../progress/useProgress'
import { useScreen } from '../ui/screen'

export interface GameHandle {
  onKey(e: KeyboardEvent): boolean
}

const GAMES: Partial<Record<Mode, Component>> = { words: WordGame, defense: DefenseGame, spell: SpellGame, race: RaceGame, passage: PassageGame }
const SHELLS: Record<Mode, string> = { keys: '', words: 'word-shell', defense: 'defense-shell', spell: 'spell-shell', passage: 'passage-shell', race: 'race-shell' }

const route = useRoute()
const router = useRouter()
const { progress, record } = useProgress()

const world = computed(() => worldById(String(route.params.worldId)))
const level = computed(() => world.value?.levels.find((l) => l.id === route.params.levelId))
const game = computed(() => (level.value ? GAMES[level.value.mode] : undefined))

type Stage = 'ready' | 'playing' | 'result'
const stage = ref<Stage>('ready')
const paused = ref(false)
const runId = ref(0)
const gameRef = shallowRef<GameHandle | null>(null)
const pauseDialog = ref<HTMLDialogElement | null>(null)
const result = ref<{ stars: number; play: PlayResult; previous?: PlayResult } | null>(null)

// Clock that stops while paused, so pauses change neither speed nor timers.
let pausedTotal = 0
let pausedAt: number | null = null
const clock = () => performance.now() - pausedTotal - (pausedAt === null ? 0 : performance.now() - pausedAt)

useScreen(() => {
  const theme = world.value?.theme ?? ''
  if (stage.value === 'playing') return { screen: `${theme} extension-screen`, main: `game-shell ${level.value ? SHELLS[level.value.mode] : ''}${level.value?.params.boss ? ' boss-shell' : ''}` }
  return { screen: `${theme} ${stage.value === 'ready' ? 'ready-screen' : 'result-screen'}` }
})

watch(
  () => route.params.levelId,
  () => {
    const w = world.value
    const l = level.value
    const states = w ? worldStatus(w, progress.value).states : []
    if (!w || !l || states[w.levels.indexOf(l)] === 'locked') {
      router.replace(w ? `/adventure/${w.id}` : '/adventure')
      return
    }
    stage.value = 'ready'
    result.value = null
  },
  { immediate: true },
)

function start() {
  if (!game.value) return
  pausedTotal = 0
  pausedAt = null
  paused.value = false
  result.value = null
  runId.value++
  stage.value = 'playing'
}

function setPaused(value: boolean) {
  if (stage.value !== 'playing' || value === paused.value) return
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

function restart() {
  if (paused.value) setPaused(false)
  start()
}

function finish(play: PlayResult) {
  const l = level.value!
  const stars = starsFor(play, l.stars as StarRules)
  const previous = progress.value.levels[l.id]?.best
  record(l.id, stars, play, l.mode)
  result.value = { stars, play, previous }
  stage.value = 'result'
}

// The level the result screen's "下一关" opens: the next one in this world, then the first of the next world.
const next = computed(() => {
  const w = world.value
  const l = level.value
  if (!w || !l || (progress.value.levels[l.id]?.stars ?? 0) < 1) return undefined
  const i = w.levels.indexOf(l)
  if (i + 1 < w.levels.length) return { world: w, level: w.levels[i + 1] }
  const nw = worlds[worlds.indexOf(w) + 1]
  return nw ? { world: nw, level: nw.levels[0] } : undefined
})

function goNext() {
  if (next.value) router.push(`/adventure/${next.value.world.id}/${next.value.level.id}`)
}

useKeyHandler((e) => {
  if (stage.value === 'ready') {
    if (e.key !== ' ' && e.key !== 'Enter') return false
    start()
    return true
  }
  if (stage.value === 'result') {
    if (e.key === 'Enter') goNext()
    else if (e.key.toLowerCase() === 'r') start()
    else return false
    return true
  }
  if (e.key === 'Escape') {
    setPaused(!paused.value)
    return true
  }
  if (paused.value) {
    if (e.key.toLowerCase() === 'r') restart()
    return true
  }
  return gameRef.value?.onKey(e) ?? false
})

watch(stage, async (s) => {
  if (s === 'result') {
    await nextTick()
    window.scrollTo({ top: 0 })
  }
})

const readyGoal = computed(() => {
  const l = level.value
  if (!l) return ''
  return starTexts(l)[0]
})

const conditions = computed(() => {
  const l = level.value
  const r = result.value
  if (!l || !r) return []
  return starTexts(l).map((text, i) => ({ text, stars: i + 1, met: r.stars > i }))
})

const metrics = computed(() => {
  const r = result.value
  const l = level.value
  if (!r || !l) return []
  const p = r.play
  const out: { label: string; value: string; unit: string; note?: string }[] = []
  if (l.mode === 'race') out.push({ label: '名次', value: `${p.rank ?? '-'}`, unit: '名' })
  if (l.mode === 'defense') out.push({ label: '植物血量', value: `${p.hpPercent ?? 0}`, unit: '%' })
  if (l.mode === 'spell') out.push({ label: '剩余血量', value: `${p.hpPercent ?? 0}`, unit: '%' })
  out.push({ label: '准确率', value: `${Math.floor(p.accuracy ?? 0)}`, unit: '%', note: `按错 ${p.mistakes ?? 0} 次` })
  out.push({ label: '速度', value: `${p.wpm ?? 0}`, unit: 'WPM' })
  return out
})

const isRecord = computed(() => {
  const r = result.value
  return !!r && r.previous?.wpm !== undefined && (r.play.wpm ?? 0) > r.previous.wpm
})

const headline = computed(() => {
  const r = result.value
  const l = level.value
  if (!r || !l) return ''
  if (r.stars > 0) return l.mode === 'spell' ? '对决胜利' : l.mode === 'defense' ? '守住了花园' : '关卡完成'
  if (l.mode === 'race') return '这次没有进入前三'
  if (l.mode === 'passage') return '时间到了'
  return l.mode === 'spell' ? '对决失败' : l.mode === 'defense' ? '花园失守' : '没有完成'
})

const nextStarHint = computed(() => {
  const r = result.value
  const l = level.value
  if (!r || !l || r.stars >= 3) return ''
  return `${starTexts(l)[r.stars]}可得 ${r.stars + 1} 星。`
})

const kicker = (l: AdventureLevel) => `${world.value?.name} · 第 ${levelNumber(world.value!, l)} 关`
</script>

<template>
  <template v-if="world && level">
    <div v-if="stage === 'ready'" class="ready-views">
      <div class="ready-view default-ready" :class="`${world.id}-ready`">
        <svg class="scene-background desktop-scene" viewBox="0 0 1200 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <use :href="`#${world.id}-stage`" width="1200" height="640" />
        </svg>
        <svg class="scene-background mobile-scene" viewBox="400 0 600 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <use :href="`#${world.id}-stage`" width="1200" height="640" />
        </svg>
        <section class="ready-shell panel">
          <span class="chip">{{ kicker(level) }}</span>
          <h1>{{ level.title }}</h1>
          <p>{{ level.goal }}</p>
          <div class="ready-summary">
            <div>目标<strong>{{ readyGoal }}</strong></div>
            <div>玩法<strong>{{ MODE_NAMES[level.mode] }}</strong></div>
            <div>暂停<strong>Esc</strong></div>
          </div>
          <button v-if="game" class="ready-prompt" type="button" @click="start">按 <kbd>空格</kbd> 开始 <span class="muted">或 Enter</span></button>
          <p v-else class="ready-prompt">{{ MODE_NAMES[level.mode] }}即将开放</p>
          <RouterLink class="text-link" :to="`/adventure/${world.id}`">返回世界挑关</RouterLink>
        </section>
      </div>
    </div>

    <component
      :is="game"
      v-else-if="stage === 'playing' && game"
      :key="runId"
      ref="gameRef"
      :level="level"
      :kicker="kicker(level)"
      :clock="clock"
      :paused="paused"
      @finish="finish"
      @pause="setPaused(true)"
    />

    <template v-else-if="stage === 'result' && result">
      <RouterLink class="back-link" :to="`/adventure/${world.id}`">
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-back" /></svg>返回{{ world.name }}
      </RouterLink>
      <div class="result-layout">
        <section class="result-summary panel">
          <span class="chip">{{ kicker(level) }} · {{ MODE_NAMES[level.mode] }}</span>
          <h1>{{ headline }}</h1>
          <StarStrip :stars="result.stars" large />
          <p>{{ level.title }}</p>
          <div class="result-metrics">
            <div v-for="m in metrics" :key="m.label" class="result-metric">
              <p>{{ m.label }}</p>
              <strong class="numeric">{{ m.value }}</strong><span class="unit">{{ m.unit }}</span>
              <p v-if="m.note">{{ m.note }}</p>
              <template v-if="m.label === '速度' && isRecord">
                <div class="record-display">
                  <svg viewBox="0 0 96 112" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><use href="#record-medal" /></svg>
                  <span class="chip record">新纪录</span>
                </div>
                <p class="record-comparison">比个人最好快 {{ (result.play.wpm ?? 0) - (result.previous?.wpm ?? 0) }} WPM</p>
              </template>
            </div>
          </div>
          <p v-if="nextStarHint" class="next-star-hint">{{ nextStarHint }}</p>
        </section>
        <section class="result-detail panel">
          <h2>星级条件</h2>
          <ul class="result-condition-list">
            <li v-for="c in conditions" :key="c.stars" :class="{ missed: !c.met }">
              <svg class="status-icon" viewBox="0 0 24 24" aria-hidden="true"><use :href="c.met ? '#i-check' : '#i-circle'" /></svg>
              <div><strong>{{ c.text }}</strong></div>
              <StarStrip :stars="c.met ? c.stars : 0" :total="c.stars" />
            </li>
          </ul>
          <div v-if="next" class="unlock-notice">
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-unlock" /></svg>
            <div>
              <strong>{{ next.world === world ? '下一关已开放' : `${next.world.name}已开放` }}</strong>
              <span>第 {{ levelNumber(next.world, next.level) }} 关 · {{ next.level.title }}</span>
            </div>
          </div>
          <div class="result-actions">
            <button v-if="next" class="button" type="button" @click="goNext">下一关<kbd>Enter</kbd></button>
            <button class="button secondary" type="button" @click="start">再玩一次<kbd>R</kbd></button>
          </div>
          <div class="result-return">
            <RouterLink class="text-link" :to="`/adventure/${world.id}`">返回世界</RouterLink>
          </div>
        </section>
      </div>
    </template>

    <dialog ref="pauseDialog" class="pause-dialog" aria-label="暂停菜单" @cancel.prevent="setPaused(false)">
      <section class="pause-panel panel">
        <div class="pause-medallion">
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-pause" /></svg>
        </div>
        <span class="match-kicker">{{ level.title }} · 第 {{ levelNumber(world, level) }} 关</span>
        <h1>已暂停</h1>
        <p>计时已停止</p>
        <div class="pause-actions">
          <button class="button" type="button" @click="setPaused(false)">继续 <kbd>Esc</kbd></button>
          <button class="button secondary" type="button" @click="restart">重新开始 <kbd>R</kbd></button>
          <RouterLink class="text-link" :to="`/adventure/${world.id}`">返回世界</RouterLink>
        </div>
      </section>
    </dialog>
  </template>
</template>
