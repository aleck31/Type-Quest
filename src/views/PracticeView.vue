<script setup lang="ts">
import { RouterLink, useRouter } from 'vue-router'
import { practiceId, practiceModes } from '../content/practice'
import type { Mode } from '../content/types'
import { useKeyHandler } from '../game/input'
import { useProgress } from '../progress/useProgress'

const { progress } = useProgress()
const router = useRouter()

useKeyHandler((e) => {
  const i = Number(e.key) - 1
  if (!(i >= 0 && i < practiceModes.length)) return false
  router.push(`/practice/${practiceModes[i].mode}`)
  return true
})

const ART: Record<Mode, string> = {
  keys: 'mode-keys',
  words: 'mode-word',
  defense: 'mode-defense',
  spell: 'mode-spell',
  passage: 'mode-passage',
  race: 'mode-race',
}

// The training ground is drawn at 1200×360, the world stages at 1200×640; each fills the card in its own frame.
const sceneHeight = (stage: string) => (stage === 'training-stage' ? 360 : 640)

function best(mode: Mode): string {
  const b = progress.value.levels[practiceId(mode)]?.best
  if (!b) return '还没有成绩'
  if (mode === 'race' && b.rank !== undefined) return `第 ${b.rank} 名 · ${b.wpm ?? 0} WPM`
  if (mode === 'defense' && b.hpPercent !== undefined) return `植物血量 ${b.hpPercent}%`
  return `${b.wpm ?? 0} WPM · ${Math.floor(b.accuracy ?? 0)}%`
}
</script>

<template>
  <div class="page-heading practice-intro">
    <p>六种玩法，按 <kbd>1</kbd>–<kbd>6</kbd> 直接开始。</p>
    <span class="chip">游客可玩</span>
  </div>
  <div class="practice-grid">
    <RouterLink v-for="m in practiceModes" :key="m.mode" class="practice-mode" :class="m.card" :to="`/practice/${m.mode}`" :aria-label="m.name">
      <div class="practice-thumbnail">
        <svg :viewBox="`0 0 1200 ${sceneHeight(m.stage)}`" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <use :href="`#${m.stage}`" width="1200" :height="sceneHeight(m.stage)" />
        </svg>
        <span class="practice-world">{{ m.section }}</span>
        <svg class="mode-emblem" viewBox="0 0 96 92" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><use :href="`#${ART[m.mode]}`" /></svg>
      </div>
      <div class="practice-mode-body">
        <h3><kbd>{{ practiceModes.indexOf(m) + 1 }}</kbd> {{ m.name }}</h3>
        <p>{{ m.description }}</p>
        <div class="practice-best">
          <span>本机最好</span><strong>{{ best(m.mode) }}</strong>
        </div>
      </div>
    </RouterLink>
  </div>
  <p class="practice-meta">
    <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-person" /></svg>游客成绩保存在本机，登录后并入账号。
  </p>
</template>

<style scoped>
.practice-intro {
  align-items: center;
}
.practice-intro p {
  margin: 0;
}
</style>
