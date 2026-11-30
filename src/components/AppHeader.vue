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
    <div class="header-side">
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
      <RouterLink class="header-tool" to="/leaderboard" aria-label="排行榜" title="排行榜" :class="{ active: inSection('/leaderboard') }">
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-ranking" /></svg>
      </RouterLink>
      <RouterLink class="header-tool" to="/settings" aria-label="设置" title="设置" :class="{ active: inSection('/settings') }">
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-settings" /></svg>
      </RouterLink>
      <component
        :is="account ? RouterLink : 'div'"
        class="user-card"
        v-bind="account ? { to: '/settings' } : {}"
        :title="`${account ? account.name : '游客'} · Lv.${level.level} ${level.into} / ${level.need} 经验 · ${status}`"
      >
        <span v-if="account" class="user-avatar">{{ displayName.slice(0, 1) }}</span>
        <svg v-else class="player-avatar" viewBox="0 0 72 82" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><use href="#player-avatar" /></svg>
        <span class="user-info">
          <span class="user-name">{{ account ? displayName : '游客' }}<small>{{ status }}</small></span>
          <span class="user-level">
            <strong>Lv.{{ level.level }}</strong>
            <span class="experience-track"><span :style="{ width: `${(level.into / level.need) * 100}%` }" /></span>
            <small>{{ level.into }} / {{ level.need }}</small>
          </span>
        </span>
        <span class="rank-status" :title="rank ? `段位 ${rank.name}：最好 ${rank.wpm} WPM（准确率 ≥ 95%）` : '准确率 95% 以上完成一局后定段位'">
          <svg viewBox="0 0 70 80" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><use href="#rank-badge" /></svg>
          <span>{{ rank?.name ?? '未定段' }}</span>
        </span>
      </component>
      <button v-if="!account" class="sign-in-button" type="button" title="登录后进度保存到账号" @click="signIn()">登录</button>
    </div>
  </header>
</template>

<style>
/* Header layout: brand and sections on the left; resources, tools and the player's card on the right. */
.app-header .brand {
  flex: 0 0 auto;
  gap: 0.45rem;
  font-size: 1.15rem;
}
.app-header .brand svg {
  width: 1.75rem;
  height: 2.15rem;
}
.header-side {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  flex: 1 1 100%;
  min-width: 0;
}
.header-side .hud-resources {
  margin-left: auto;
}
/* Below the one-row desktop layout, brand and sections share the first row. */
.app-header .primary-nav {
  flex: 1 1 0;
  max-width: 24rem;
  margin-left: auto;
}
.header-side .header-tool {
  min-width: 2.5rem;
  border-radius: var(--radius-sm);
}
.header-side .header-tool.active {
  background: #dce9f4;
}
.user-card {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  min-width: 0;
  min-height: var(--touch-size);
  padding: 0.2rem 0.5rem 0.2rem 0.25rem;
  border: 2px solid #c9d4dc;
  border-radius: 0.8rem;
  background: #f3f6f2;
  color: var(--ink);
}
a.user-card:hover {
  border-color: #8fa3b5;
}
.user-avatar {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 2rem;
  height: 2rem;
  border: 2px solid #2d4c68;
  border-radius: 50%;
  background: #f9d77d;
  font-weight: 700;
  font-size: 0.875rem;
}
.user-info {
  display: grid;
  gap: 0.15rem;
  min-width: 0;
}
.user-name {
  display: flex;
  align-items: baseline;
  gap: 0.35rem;
  font-size: 0.8125rem;
  font-weight: 600;
  white-space: nowrap;
}
.user-name small {
  display: none;
  font-weight: 400;
  font-size: 0.6875rem;
  color: var(--muted);
}
.user-level {
  display: flex;
  align-items: center;
  gap: 0.35rem;
}
.user-level strong {
  font: 400 0.75rem var(--font-display);
}
.user-level .experience-track {
  width: 3rem;
  margin-top: 0;
}
.user-level small {
  display: none;
  font-size: 0.625rem;
  color: var(--muted);
  white-space: nowrap;
}
.sign-in-button {
  flex-shrink: 0;
  min-height: var(--touch-size);
  padding: 0.35rem 0.9rem;
  border: 2px solid #a4813e;
  border-radius: 0.6rem;
  background: linear-gradient(#f7d679, #e8b947);
  box-shadow: #bc8d42 0 3px 0;
  color: #594932;
  font: inherit;
  font-size: 0.875rem;
  font-weight: 700;
  cursor: pointer;
}
@media (min-width: 768px) {
  .user-name small,
  .user-level small {
    display: inline;
  }
  .user-level .experience-track {
    width: 5.5rem;
  }
}
@media (min-width: 1280px) {
  .app-header .brand {
    font-size: 1.45rem;
  }
  .app-header .brand svg {
    width: 2.1rem;
    height: 2.6rem;
  }
  .app-header .primary-nav {
    flex: 0 0 15rem;
    margin-left: 1rem;
  }
  .header-side {
    flex: 1;
    gap: 0.6rem;
  }
}
</style>
