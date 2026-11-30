<script setup lang="ts">
import { isBackKey } from '../ui/back'
import { play as sound } from '../audio/sfx'
import { computed, nextTick, ref, shallowRef, watch, type Component } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import StarStrip from '../components/StarStrip.vue'
import XpGain from '../components/XpGain.vue'
import DefenseGame from '../components/games/DefenseGame.vue'
import KeysGame from '../components/games/KeysGame.vue'
import PassageGame from '../components/games/PassageGame.vue'
import RaceGame from '../components/games/RaceGame.vue'
import SpellGame from '../components/games/SpellGame.vue'
import WordGame from '../components/games/WordGame.vue'
import { levelNumber, MODE_NAMES, starTexts, worldById, worlds, worldStatus, type AdventureLevel, type AdventureWorld } from '../content/adventure'
import { keyZones, practiceLevel, practiceModes } from '../content/practice'
import type { Mode } from '../content/types'
import { useKeyHandler } from '../game/input'
import { starsFor, type PlayResult, type StarRules } from '../game/stars'
import { totalXp } from '../progress/growth'
import { useProgress } from '../progress/useProgress'
import { useScreen } from '../ui/screen'

export interface GameHandle {
  onKey(e: KeyboardEvent): boolean
}

const GAMES: Record<Mode, Component> = { keys: KeysGame, words: WordGame, defense: DefenseGame, spell: SpellGame, race: RaceGame, passage: PassageGame }
const SHELLS: Record<Mode, string> = { keys: '', words: 'word-shell', defense: 'defense-shell', spell: 'spell-shell', passage: 'passage-shell', race: 'race-shell' }

const route = useRoute()
const router = useRouter()
const { progress, record } = useProgress()

/** What this screen plays: an adventure level, or a free practice mode whose level is rebuilt for every run. */
interface Entry {
  mode: Mode
  theme: string
  stage: string
  chip: string
  title: string
  goal: string
  readyGoal: string
  back: { to: string; label: string }
  world?: AdventureWorld
  level?: AdventureLevel
}

const practice = computed(() => route.name === 'practice-play')
// The training ground is drawn at 1200×360, the world stages at 1200×640.
const sceneBox = computed(() =>
  entry.value?.stage === 'training-stage'
    ? { desktop: '0 0 1200 360', mobile: '300 0 600 360', height: 360 }
    : { desktop: '0 0 1200 640', mobile: '400 0 600 640', height: 640 },
)
const zone = ref<string>(keyZones[0].id)

const entry = computed<Entry | undefined>(() => {
  if (practice.value) {
    const m = practiceModes.find((p) => p.mode === route.params.mode)
    if (!m) return undefined
    return {
      mode: m.mode,
      theme: m.theme,
      stage: m.stage,
      chip: `自由练习 · ${m.section}`,
      title: m.name,
      goal: m.description,
      readyGoal: m.goal,
      back: { to: '/practice', label: '自由练习' },
    }
  }
  const world = worldById(String(route.params.worldId))
  const level = world?.levels.find((l) => l.id === route.params.levelId)
  if (!world || !level) return undefined
  return {
    mode: level.mode,
    theme: world.theme,
    stage: `${world.id}-stage`,
    chip: `${world.name} · 第 ${levelNumber(world, level)} 关`,
    title: level.title,
    goal: level.goal,
    readyGoal: starTexts(level)[0],
    back: { to: `/adventure/${world.id}`, label: world.name },
    world,
    level,
  }
})

type Stage = 'ready' | 'playing' | 'result'
const stage = ref<Stage>('ready')
const paused = ref(false)
const runId = ref(0)
const playing = shallowRef<AdventureLevel | null>(null)
const gameRef = shallowRef<GameHandle | null>(null)
const pauseDialog = ref<HTMLDialogElement | null>(null)
const result = ref<{ stars: number; play: PlayResult; previous?: PlayResult; xp: [number, number] } | null>(null)

// Clock that stops while paused, so pauses change neither speed nor timers.
let pausedTotal = 0
let pausedAt: number | null = null
const clock = () => performance.now() - pausedTotal - (pausedAt === null ? 0 : performance.now() - pausedAt)

useScreen(() => {
  const e = entry.value
  const theme = e?.theme ?? ''
  if (stage.value === 'playing') {
    if (!e || e.mode === 'keys') return {}
    return { screen: `${theme} extension-screen`, main: `game-shell ${SHELLS[e.mode]}${e.level?.params.boss ? ' boss-shell' : ''}` }
  }
  return { screen: `${theme} ${stage.value === 'ready' ? 'ready-screen' : 'result-screen'}` }
})

watch(
  () => route.fullPath,
  () => {
    const e = entry.value
    if (!e) {
      router.replace(practice.value ? '/practice' : '/adventure')
      return
    }
    if (e.world && e.level && worldStatus(e.world, progress.value).states[e.world.levels.indexOf(e.level)] === 'locked') {
      router.replace(`/adventure/${e.world.id}`)
      return
    }
    stage.value = 'ready'
    result.value = null
  },
  { immediate: true },
)

function start() {
  const e = entry.value
  if (!e) return
  playing.value = e.level ?? practiceLevel(e.mode, progress.value, zone.value)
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

function quit() {
  if (paused.value) setPaused(false)
  router.push(entry.value!.back.to)
}

function restart() {
  if (paused.value) setPaused(false)
  start()
}

function finish(play: PlayResult) {
  const l = playing.value!
  const stars = practice.value ? 0 : starsFor(play, l.stars as StarRules)
  const previous = progress.value.levels[l.id]?.best
  const xpBefore = totalXp(progress.value)
  record(l.id, stars, play, l.mode)
  result.value = { stars, play, previous, xp: [xpBefore, totalXp(progress.value)] }
  sound(stars > 0 || (practice.value && (play.completed ?? 0) >= 1 && (play.rank ?? 1) <= 3) ? 'win' : 'lose')
  stage.value = 'result'
}

// The level the result screen's "下一关" opens: the next one in this world, then the first of the next world.
const next = computed(() => {
  const w = entry.value?.world
  const l = entry.value?.level
  if (!w || !l || (progress.value.levels[l.id]?.stars ?? 0) < 1) return undefined
  const i = w.levels.indexOf(l)
  if (i + 1 < w.levels.length) return { world: w, level: w.levels[i + 1] }
  const nw = worlds[worlds.indexOf(w) + 1]
  return nw ? { world: nw, level: nw.levels[0] } : undefined
})

function goNext() {
  if (next.value) router.push(`/adventure/${next.value.world.id}/${next.value.level.id}`)
  else if (practice.value) start()
}

useKeyHandler((e) => {
  if (stage.value === 'ready') {
    if (entry.value?.mode === 'keys' && /^[1-5]$/.test(e.key)) {
      zone.value = keyZones[Number(e.key) - 1].id
      return true
    }
    if (isBackKey(e)) router.push(entry.value!.back.to)
    else if (e.key === ' ' || e.key === 'Enter') start()
    else return false
    return true
  }
  if (stage.value === 'result') {
    if (e.key === 'Enter') goNext()
    else if (e.key.toLowerCase() === 'r') start()
    else if (isBackKey(e)) router.push(entry.value!.back.to)
    else return false
    return true
  }
  if (e.key === 'Escape') {
    setPaused(!paused.value)
    return true
  }
  if (paused.value) {
    if (e.key.toLowerCase() === 'r') restart()
    else if (e.key.toLowerCase() === 'q') quit()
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

const conditions = computed(() => {
  const l = entry.value?.level
  const r = result.value
  if (!l || !r) return []
  return starTexts(l).map((text, i) => ({ text, stars: i + 1, met: r.stars > i }))
})

const metrics = computed(() => {
  const r = result.value
  const mode = entry.value?.mode
  if (!r || !mode) return []
  const p = r.play
  const out: { label: string; value: string; unit: string; note?: string }[] = []
  if (mode === 'race') out.push({ label: '名次', value: `${p.rank ?? '-'}`, unit: '名' })
  if (mode === 'defense') out.push({ label: '植物血量', value: `${p.hpPercent ?? 0}`, unit: '%' })
  if (mode === 'spell') out.push({ label: '剩余血量', value: `${p.hpPercent ?? 0}`, unit: '%' })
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
  const mode = entry.value?.mode
  if (!r || !mode) return ''
  const done = (r.play.completed ?? 0) >= 1 && (mode !== 'race' || (r.play.rank ?? 4) <= 3)
  if (practice.value && done) return mode === 'race' ? `第 ${r.play.rank} 名` : '练习完成'
  if (done && r.stars > 0) return mode === 'spell' ? '对决胜利' : mode === 'defense' ? '守住了花园' : '关卡完成'
  if (mode === 'race') return practice.value ? `第 ${r.play.rank} 名` : '这次没有进入前三'
  if (mode === 'passage') return '时间到了'
  return mode === 'spell' ? '对决失败' : mode === 'defense' ? '花园失守' : '没有完成'
})

const nextStarHint = computed(() => {
  const r = result.value
  const l = entry.value?.level
  if (!r || !l || r.stars >= 3) return ''
  return `${starTexts(l)[r.stars]}可得 ${r.stars + 1} 星。`
})

const bestText = computed(() => {
  const b = playing.value ? progress.value.levels[playing.value.id]?.best : undefined
  if (!b) return ''
  return [b.rank !== undefined && `最好第 ${b.rank} 名`, b.wpm !== undefined && `${b.wpm} WPM`, b.accuracy !== undefined && `${Math.floor(b.accuracy)}%`]
    .filter(Boolean)
    .join(' · ')
})
</script>

<template>
  <template v-if="entry">
    <div v-if="stage === 'ready'" class="ready-views">
      <div class="ready-view default-ready" :class="entry.world ? `${entry.world.id}-ready` : entry.mode === 'keys' ? 'teaching-ready' : `${entry.theme === 'racing' ? 'race' : entry.theme}-ready`">
        <svg class="scene-background desktop-scene" :viewBox="sceneBox.desktop" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <use :href="`#${entry.stage}`" width="1200" :height="sceneBox.height" />
        </svg>
        <svg class="scene-background mobile-scene" :viewBox="sceneBox.mobile" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <use :href="`#${entry.stage}`" width="1200" :height="sceneBox.height" />
        </svg>
        <section class="ready-shell panel">
          <span class="chip">{{ entry.chip }}</span>
          <h1>{{ entry.title }}</h1>
          <p>{{ entry.goal }}</p>
          <div v-if="entry.mode === 'keys'" class="zone-picker" role="radiogroup" aria-label="键区">
            <button
              v-for="(z, i) in keyZones"
              :key="z.id"
              type="button"
              role="radio"
              :aria-checked="zone === z.id"
              class="zone-option"
              :class="{ active: zone === z.id }"
              @click="zone = z.id"
            >
              <kbd>{{ i + 1 }}</kbd>{{ z.name }}
            </button>
          </div>
          <div class="ready-summary">
            <div>目标<strong>{{ entry.readyGoal }}</strong></div>
            <div>玩法<strong>{{ MODE_NAMES[entry.mode] }}</strong></div>
            <div>游戏中暂停<strong>Esc</strong></div>
          </div>
          <button class="ready-prompt" type="button" @click="start">按 <kbd>空格</kbd> 开始 <span class="muted">或 Enter</span></button>
          <RouterLink class="text-link" :to="entry.back.to">{{ entry.world ? '返回世界挑关' : '返回自由练习' }}<kbd>Q</kbd></RouterLink>
        </section>
      </div>
    </div>

    <component
      :is="GAMES[playing.mode]"
      v-else-if="stage === 'playing' && playing"
      :key="runId"
      ref="gameRef"
      :level="playing"
      :kicker="entry.chip"
      :clock="clock"
      :paused="paused"
      @finish="finish"
      @pause="setPaused(true)"
    />

    <template v-else-if="stage === 'result' && result">
      <RouterLink class="back-link" :to="entry.back.to">
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-back" /></svg>返回{{ entry.back.label }}<kbd>Q</kbd>
      </RouterLink>
      <div class="result-layout">
        <section class="result-summary panel">
          <span class="chip">{{ entry.chip }} · {{ MODE_NAMES[entry.mode] }}</span>
          <h1>{{ headline }}</h1>
          <StarStrip v-if="!practice" :stars="result.stars" large />
          <p>{{ playing?.title }}</p>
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
          <XpGain :before="result.xp[0]" :after="result.xp[1]" />
          <p v-if="nextStarHint" class="next-star-hint">{{ nextStarHint }}</p>
        </section>
        <section class="result-detail panel">
          <template v-if="!practice">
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
                <strong>{{ next.world === entry.world ? '下一关已开放' : `${next.world.name}已开放` }}</strong>
                <span>第 {{ levelNumber(next.world, next.level) }} 关 · {{ next.level.title }}</span>
              </div>
            </div>
          </template>
          <template v-else>
            <h2>本机最好</h2>
            <p class="practice-best-line">{{ bestText }}</p>
          </template>
          <div class="result-actions">
            <button v-if="next" class="button" type="button" @click="goNext">下一关<kbd>Enter</kbd></button>
            <button class="button" :class="{ secondary: next }" type="button" @click="start">再玩一次<kbd>{{ practice ? 'Enter' : 'R' }}</kbd></button>
          </div>
          <div class="result-return">
            <RouterLink class="text-link" :to="entry.back.to">返回{{ entry.back.label }}<kbd>Q</kbd></RouterLink>
          </div>
        </section>
      </div>
    </template>

    <dialog ref="pauseDialog" class="pause-dialog" aria-label="暂停菜单" @cancel.prevent="setPaused(false)">
      <section class="pause-panel panel">
        <div class="pause-medallion">
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-pause" /></svg>
        </div>
        <span class="match-kicker">{{ entry.chip }} · {{ entry.title }}</span>
        <h1>已暂停</h1>
        <p>计时已停止</p>
        <div class="pause-actions">
          <button class="button" type="button" @click="setPaused(false)">继续 <kbd>Esc</kbd></button>
          <button class="button secondary" type="button" @click="restart">重新开始 <kbd>R</kbd></button>
          <button class="text-link" type="button" @click="quit">返回{{ entry.back.label }}<kbd>Q</kbd></button>
        </div>
      </section>
    </dialog>
  </template>
</template>

<style scoped>
.zone-picker {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 1.25rem;
}
.zone-option {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  min-height: 2.75rem;
  padding: 0.4rem 0.8rem;
  border: 2px solid #a9ad9b;
  border-radius: 0.6rem;
  background: #fffdf5;
  color: var(--ink);
  font: inherit;
  cursor: pointer;
}
.zone-option.active {
  border-color: var(--blue);
  background: #dce9f4;
  font-weight: 600;
}
.practice-best-line {
  margin: 0.75rem 0 1.25rem;
  color: var(--muted);
}
</style>
