<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { currentLevel, levelNumber, MODE_NAMES, worlds, worldStatus, type AdventureWorld } from '../content/adventure'
import { useKeyHandler } from '../game/input'
import { useProgress } from '../progress/useProgress'
import { useScreen } from '../ui/screen'

const router = useRouter()
const { progress } = useProgress()

const current = computed(() => currentLevel(progress.value))
const statuses = computed(() => worlds.map((w) => worldStatus(w, progress.value)))
const picked = ref(current.value.world.id)

useScreen(() => ({ screen: `${current.value.world.theme} adventure-screen` }))

const levelIds = new Set(worlds.flatMap((w) => w.levels.map((l) => l.id)))
const passedTotal = computed(() => statuses.value.reduce((sum, s) => sum + s.passed, 0))
const starsTotal = computed(() => statuses.value.reduce((sum, s) => sum + s.stars, 0))
const bestWpm = computed(() =>
  Math.max(0, ...Object.entries(progress.value.levels).filter(([id]) => levelIds.has(id)).map(([, r]) => r.best.wpm ?? 0)),
)

const CARD = { plant: 'plant-card', magic: 'magic-card', race: 'race-card' } as Record<string, string>
const EMBLEM = { plant: 'mode-defense', magic: 'mode-spell', race: 'mode-race' } as Record<string, string>
const STAGE = { plant: 'plant-stage', magic: 'magic-stage', race: 'race-stage' } as Record<string, string>
// Thumbnails are wide bands across each scene, placed on its subject: the greenhouse, the castle, the curve with the car.
const THUMB_VIEW = { plant: '0 60 1200 400', magic: '0 0 1200 400', race: '0 20 1200 400' } as Record<string, string>
// Narrow screens show near-square thumbnails, so they crop around the subject instead of the scene's middle.
const THUMB_VIEW_NARROW = { plant: '520 70 500 450', magic: '470 10 500 450', race: '420 30 560 450' } as Record<string, string>

function chip(i: number): string {
  const s = statuses.value[i]
  if (!s.unlocked) return '待解锁'
  if (s.passed === worlds[i].levels.length) return '已通关'
  return s.passed > 0 ? '进行中' : '可开始'
}

function previousName(world: AdventureWorld): string {
  return worlds[worlds.indexOf(world) - 1]?.name ?? ''
}

function play() {
  const { world, level } = current.value
  router.push(`/adventure/${world.id}/${level.id}`)
}

useKeyHandler((e) => {
  if (e.key !== 'Enter') return false
  play()
  return true
})
</script>

<template>
  <div class="adventure-overview">
    <section class="current-stage panel">
      <p class="eyeline">{{ current.world.name }} · 当前关卡</p>
      <h1>第 {{ levelNumber(current.world, current.level) }} 关 · {{ current.level.title }}</h1>
      <div class="stage-meta">
        <span class="chip">{{ MODE_NAMES[current.level.mode] }}</span>
        <p>{{ current.level.goal }}</p>
      </div>
      <button class="button" type="button" @click="play">继续<kbd>Enter</kbd></button>
    </section>
    <aside class="personal-panel panel">
      <h2>我的冒险</h2>
      <div class="personal-stats">
        <div class="personal-stat">
          <p>已通过</p>
          <strong class="numeric">{{ passedTotal }}</strong><span class="unit">/ 30 关</span>
        </div>
        <div class="personal-stat">
          <p>最好速度</p>
          <strong class="numeric">{{ bestWpm }}</strong><span class="unit">WPM</span>
        </div>
      </div>
      <div class="friend-position">
        <span>累计星星</span><strong>{{ starsTotal }} / 90</strong>
      </div>
    </aside>
  </div>

  <div class="world-grid">
    <input v-for="w in worlds" :id="`realm-${w.id}`" :key="w.id" v-model="picked" class="realm-picker" type="radio" name="realm" :value="w.id" />
    <article v-for="(w, i) in worlds" :key="w.id" class="world-card" :class="CARD[w.id]">
      <svg class="world-art desktop-scene" viewBox="0 0 1200 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <use :href="`#${w.id}-poster`" width="1200" height="640" />
      </svg>
      <svg class="world-art mobile-scene" viewBox="400 0 600 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <use :href="`#${w.id}-poster`" width="1200" height="640" />
      </svg>
      <div class="world-card-body">
        <div class="world-card-heading">
          <h3>{{ w.name }}</h3>
          <span class="chip">{{ chip(i) }}</span>
        </div>
        <p>{{ w.modesLabel }}</p>
        <div class="world-card-progress">
          <span><strong>{{ statuses[i].passed }}</strong> / {{ w.levels.length }} 关</span>
          <span>★ {{ statuses[i].stars }} / {{ w.levels.length * 3 }}</span>
        </div>
        <div class="progress-track"><span :style="{ width: `${(statuses[i].passed / w.levels.length) * 100}%` }" /></div>
        <div class="world-card-bottom">
          <RouterLink v-if="statuses[i].unlocked" class="text-link" :to="`/adventure/${w.id}`">
            进入世界<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-arrow" /></svg>
          </RouterLink>
          <span v-else><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-lock" /></svg>通过{{ previousName(w) }}解锁</span>
        </div>
      </div>
    </article>
    <div class="realm-switcher" role="group" aria-label="切换冒险世界">
      <label v-for="(w, i) in worlds" :key="w.id" :for="`realm-${w.id}`">
        <div class="realm-thumb">
          <svg class="desktop-scene" :viewBox="THUMB_VIEW[w.id]" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><use :href="`#${STAGE[w.id]}`" width="1200" height="640" /></svg>
          <svg class="mobile-scene" :viewBox="THUMB_VIEW_NARROW[w.id]" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><use :href="`#${STAGE[w.id]}`" width="1200" height="640" /></svg>
          <svg class="realm-emblem" viewBox="0 0 96 92" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><use :href="`#${EMBLEM[w.id]}`" /></svg>
        </div>
        <span class="realm-name">{{ w.name }}</span>
        <span class="realm-progress">{{ statuses[i].unlocked ? `${statuses[i].passed} / ${w.levels.length} 关 · ${statuses[i].stars} 星` : `${statuses[i].passed} / ${w.levels.length} 关 · 待解锁` }}</span>
      </label>
    </div>
  </div>
</template>
