<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { useProgress } from '../progress/useProgress'

const { totalStars } = useProgress()

const sections = [
  { to: '/teaching', label: '教学' },
  { to: '/adventure', label: '冒险' },
  { to: '/practice', label: '自由练习' },
]
</script>

<template>
  <header class="app-header">
    <RouterLink class="brand" to="/adventure">
      <svg viewBox="0 0 120 144" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><use href="#acorn" /></svg>
      <span>TypeQuest</span>
    </RouterLink>
    <nav class="primary-nav" aria-label="板块导航">
      <RouterLink v-for="s in sections" :key="s.to" :to="s.to" active-class="active">{{ s.label }}</RouterLink>
    </nav>
    <div class="player-hud">
      <div class="player-badge">
        <svg class="player-avatar" viewBox="0 0 72 82" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
          <use href="#player-avatar" />
        </svg>
        <div class="player-status">
          <div class="player-level">
            <strong>游客</strong>
            <span>进度存在本机</span>
          </div>
        </div>
      </div>
      <div class="hud-resources">
        <div class="hud-resource" :title="`${totalStars} 星`">
          <svg class="star-icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-star" /></svg>
          <strong>{{ totalStars }}</strong>
          <span>星</span>
        </div>
      </div>
    </div>
  </header>
</template>
