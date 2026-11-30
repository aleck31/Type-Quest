<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { requireSignIn, useAccount } from '../account/auth'
import { levelFor, rankFor, streak, totalXp } from '../progress/growth'
import { useProgress } from '../progress/useProgress'

const { progress, totalStars, syncState, displayName } = useProgress()
const level = computed(() => levelFor(totalXp(progress.value)))
const rank = computed(() => rankFor(progress.value))
const streakDays = computed(() => streak(progress.value))
const route = useRoute()
// Routes are flat, so a section stays highlighted on its sub-pages by path prefix.
const inSection = (to: string) => route.path === to || route.path.startsWith(`${to}/`)
const { account, signIn } = useAccount()

const status = computed(() => {
  if (!account.value) return requireSignIn ? '请先登录' : '进度存在本机'
  return { local: '进度存在本机', syncing: '正在同步…', synced: '进度已同步', offline: '暂未同步，已存本机' }[syncState.value]
})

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
      <RouterLink v-for="s in sections" :key="s.to" :to="s.to" :class="{ active: inSection(s.to) }" :aria-current="inSection(s.to) ? 'page' : undefined">{{ s.label }}</RouterLink>
    </nav>
    <div class="player-hud">
      <div class="player-badge">
        <svg class="player-avatar" viewBox="0 0 72 82" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
          <use href="#player-avatar" />
        </svg>
        <div class="player-status" :title="`Lv.${level.level} · ${level.into} / ${level.need} 经验 · ${status}`">
          <div class="player-level">
            <strong>Lv.{{ level.level }}</strong>
            <span>{{ level.into }} / {{ level.need }} XP</span>
          </div>
          <div class="experience-track"><span :style="{ width: `${(level.into / level.need) * 100}%` }" /></div>
        </div>
      </div>
      <div class="rank-status" :title="rank ? `段位 ${rank.name}：最好 ${rank.wpm} WPM（准确率 ≥ 95%）` : '准确率 95% 以上完成一局后定段位'">
        <svg viewBox="0 0 70 80" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><use href="#rank-badge" /></svg>
        <span>{{ rank?.name ?? '未定段' }}</span>
      </div>
      <div class="hud-resources">
        <div class="hud-resource" :title="`${totalStars} 星`">
          <svg class="star-icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-star" /></svg>
          <strong>{{ totalStars }}</strong>
          <span>星</span>
        </div>
        <div class="hud-resource" :title="`连续练习 ${streakDays} 天`">
          <svg viewBox="0 0 48 64" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><use href="#streak-flame" /></svg>
          <strong>{{ streakDays }}</strong>
          <span>天</span>
        </div>
      </div>
    </div>
    <div class="header-tools">
      <RouterLink class="header-tool" to="/leaderboard" aria-label="排行榜" :class="{ active: inSection('/leaderboard') }">
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-ranking" /></svg><span class="tool-label">排行榜</span>
      </RouterLink>
      <RouterLink class="header-tool" to="/settings" aria-label="设置" :class="{ active: inSection('/settings') }">
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-settings" /></svg><span class="tool-label">设置</span>
      </RouterLink>
      <button v-if="!account" class="account" type="button" title="登录后进度保存到账号" @click="signIn()">
        <span class="account-avatar">登</span>
        <span>登录</span>
      </button>
      <RouterLink v-else class="account" to="/settings" :title="`${account.name} · ${status}`">
        <span class="account-avatar">{{ displayName.slice(0, 1) }}</span>
        <span>{{ displayName }}</span>
      </RouterLink>
    </div>
  </header>
</template>
