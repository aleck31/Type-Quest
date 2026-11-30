<script setup lang="ts">
import { isBackKey } from '../ui/back'
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import StarStrip from '../components/StarStrip.vue'
import { isBoss, levelNumber, MODE_NAMES, starTexts, worldById, worlds, worldStatus } from '../content/adventure'
import { useKeyHandler } from '../game/input'
import { useProgress } from '../progress/useProgress'
import { useScreen } from '../ui/screen'

const route = useRoute()
const router = useRouter()
const { progress } = useProgress()

const world = computed(() => worldById(String(route.params.worldId)))
const status = computed(() => (world.value ? worldStatus(world.value, progress.value) : undefined))
const selected = ref(0)

useScreen(() => ({ screen: world.value ? `${world.value.theme} ${world.value.id}-world` : '' }))

watch(
  world,
  (w) => {
    if (!w || !status.value?.unlocked) {
      router.replace('/adventure')
      return
    }
    const i = status.value.states.indexOf('current')
    selected.value = i >= 0 ? i : w.levels.length - 1
  },
  { immediate: true },
)

// Node positions on the shared winding route: --x/--y on desktop, --mx/--my on the stacked mobile route.
const NODES = [
  [7.89, 79.17, 23.61, 13.23],
  [21.05, 65.62, 75.0, 13.23],
  [34.21, 83.33, 75.0, 31.45],
  [44.74, 62.5, 23.61, 31.45],
  [55.26, 73.96, 23.61, 50.0],
  [63.16, 47.92, 75.0, 50.0],
  [79.61, 77.08, 75.0, 68.55],
  [92.11, 58.33, 23.61, 68.55],
  [77.63, 39.58, 23.61, 87.1],
  [92.11, 18.75, 75.0, 91.13],
]
const nodeStyle = (i: number) => {
  const [x, y, mx, my] = NODES[i]
  return { '--x': `${x}%`, '--y': `${y}%`, '--mx': `${mx}%`, '--my': `${my}%` }
}
const DESKTOP_ROAD = 'M60 380Q70 320 160 315T260 400Q315 425 340 300Q365 265 420 355Q455 400 480 230Q535 245 605 370Q635 395 700 280Q725 245 590 190Q570 145 700 90'
const MOBILE_ROAD = 'M85 82H230Q270 82 270 122V155Q270 195 230 195H125Q85 195 85 235V270Q85 310 125 310H230Q270 310 270 350V385Q270 425 230 425H125Q85 425 85 465V500Q85 540 125 540H245Q270 540 270 565'

const level = computed(() => world.value?.levels[selected.value])
const levelState = computed(() => status.value?.states[selected.value])
const record = computed(() => (level.value ? progress.value.levels[level.value.id] : undefined))
const nextWorld = computed(() => (world.value ? worlds[worlds.indexOf(world.value) + 1] : undefined))

const bestValues = computed(() => {
  const best = record.value?.best
  if (!best || !level.value) return []
  const values: { label: string; value: string }[] = []
  if (level.value.mode === 'race' && best.rank !== undefined) values.push({ label: '最好名次', value: `第 ${best.rank} 名` })
  if (level.value.mode === 'defense' && best.hpPercent !== undefined) values.push({ label: '植物血量', value: `${best.hpPercent}%` })
  if (level.value.mode === 'spell' && best.hpPercent !== undefined) values.push({ label: '剩余血量', value: `${best.hpPercent}%` })
  if (best.wpm !== undefined) values.push({ label: '最好速度', value: `${best.wpm} WPM` })
  if (best.accuracy !== undefined) values.push({ label: '准确率', value: `${Math.round(best.accuracy)}%` })
  return values
})

function select(i: number) {
  if (status.value?.states[i] !== 'locked') selected.value = i
}

function play() {
  if (!world.value || !level.value || levelState.value === 'locked') return
  router.push(`/adventure/${world.value.id}/${level.value.id}`)
}

useKeyHandler((e) => {
  if (e.key === ' ' || e.key === 'Enter') play()
  else if (isBackKey(e)) router.push('/adventure')
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') select(Math.max(0, selected.value - 1))
  else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') select(Math.min(9, selected.value + 1))
  else return false
  return true
})
</script>

<template>
  <template v-if="world && status && level">
    <svg class="world-scene-background desktop-scene" viewBox="0 0 1200 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <use :href="world.id === 'race' ? '#race-stage' : `#${world.id}-world-stage`" width="1200" height="640" />
    </svg>
    <svg class="world-scene-background mobile-scene" viewBox="400 0 600 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <use :href="`#${world.id}-poster`" width="1200" height="640" />
    </svg>
    <RouterLink class="back-link" to="/adventure">
      <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-back" /></svg>返回冒险<kbd>Q</kbd>
    </RouterLink>
    <div class="world-banner panel">
      <div class="world-banner-info">
        <p class="eyeline">{{ world.summary }}</p>
        <h1>{{ world.name }}</h1>
        <p>已通过 {{ status.passed }} / {{ world.levels.length }} 关　★ {{ status.stars }} / {{ world.levels.length * 3 }}</p>
        <div class="progress-track"><span :style="{ width: `${(status.passed / world.levels.length) * 100}%` }" /></div>
      </div>
      <svg class="world-banner-art" viewBox="0 0 1200 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <use :href="`#${world.id}-poster`" />
      </svg>
    </div>

    <div class="world-layout">
      <div class="route-panel panel">
        <div class="section-heading">
          <h2>关卡路线</h2>
          <span>← → 选择关卡</span>
        </div>
        <div class="level-grid">
          <svg class="map-road desktop-scene" viewBox="0 0 760 480" preserveAspectRatio="none" aria-hidden="true">
            <path :d="DESKTOP_ROAD" fill="none" stroke="#26334f" stroke-width="31" stroke-linecap="round" opacity=".55" transform="translate(0 6)" />
            <path :d="DESKTOP_ROAD" fill="none" stroke="#676875" stroke-width="28" stroke-linecap="round" />
            <path :d="DESKTOP_ROAD" fill="none" stroke="#d3c6a0" stroke-width="21" stroke-linecap="round" />
            <path :d="DESKTOP_ROAD" fill="none" stroke="#f1e8c9" stroke-width="2" stroke-dasharray="3 17" stroke-linecap="round" />
          </svg>
          <svg class="map-road mobile-scene" viewBox="0 0 360 620" preserveAspectRatio="none" aria-hidden="true">
            <path :d="MOBILE_ROAD" fill="none" stroke="#26334f" stroke-width="31" stroke-linecap="round" opacity=".55" transform="translate(0 6)" />
            <path :d="MOBILE_ROAD" fill="none" stroke="#676875" stroke-width="28" stroke-linecap="round" />
            <path :d="MOBILE_ROAD" fill="none" stroke="#d3c6a0" stroke-width="21" stroke-linecap="round" />
            <path :d="MOBILE_ROAD" fill="none" stroke="#f1e8c9" stroke-width="2" stroke-dasharray="3 17" stroke-linecap="round" />
          </svg>
          <button
            v-for="(l, i) in world.levels"
            :key="l.id"
            type="button"
            class="level-node"
            :class="{ selected: i === selected, locked: status.states[i] === 'locked', 'boss-node': isBoss(l) }"
            :style="nodeStyle(i)"
            :aria-pressed="i === selected"
            :aria-label="`第 ${i + 1} 关 ${l.title}`"
            :disabled="status.states[i] === 'locked'"
            @click="select(i)"
            @dblclick="play"
          >
            <svg v-if="isBoss(l)" class="boss-emblem" viewBox="0 0 96 106" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><use href="#boss-sigil" /></svg>
            <svg v-if="status.states[i] === 'locked'" class="node-lock" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-lock" /></svg>
            <strong>{{ String(i + 1).padStart(2, '0') }}</strong>
            <span class="level-mode">{{ isBoss(l) ? 'Boss' : MODE_NAMES[l.mode] }}</span>
            <StarStrip v-if="status.states[i] === 'passed'" :stars="progress.levels[l.id]?.stars ?? 0" />
            <span v-else class="node-status">{{ status.states[i] === 'current' ? '可开始' : '待解锁' }}</span>
          </button>
        </div>
        <p v-if="nextWorld" class="route-footer">
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use :href="status.states[9] === 'passed' ? '#i-unlock' : '#i-lock'" /></svg>
          {{ status.states[9] === 'passed' ? `${nextWorld.name}已解锁` : `通过第 10 关解锁${nextWorld.name}` }}
        </p>
      </div>

      <aside class="level-detail panel">
        <span class="chip">第 {{ levelNumber(world, level) }} 关 · {{ isBoss(level) ? 'Boss' : MODE_NAMES[level.mode] }}</span>
        <h2>{{ level.title }}</h2>
        <p class="goal-copy">{{ level.goal }}</p>
        <div class="skill-list">
          <span v-for="s in level.skills" :key="s" class="skill-tag">{{ s }}</span>
        </div>
        <ul class="star-conditions">
          <li v-for="(text, i) in starTexts(level)" :key="i">
            <span class="star-condition-icons"><StarStrip :stars="i + 1" :total="i + 1" /></span>
            <span>{{ text }}</span>
          </li>
        </ul>
        <div class="best-score">
          <p class="best-score-heading">个人最好成绩</p>
          <div v-if="bestValues.length" class="best-score-values">
            <span v-for="v in bestValues" :key="v.label"><strong>{{ v.value }}</strong>{{ v.label }}</span>
          </div>
          <p v-else class="best-score-values">还没有成绩</p>
        </div>
        <button class="button" type="button" @click="play">{{ levelState === 'passed' ? '再玩一次' : '开始' }}<kbd>空格</kbd></button>
        <p class="action-hint">也可按 Enter 开始</p>
      </aside>
    </div>
  </template>
</template>

<style scoped>
button.level-node {
  font: inherit;
  cursor: pointer;
}
button.level-node:disabled {
  cursor: default;
}
</style>
