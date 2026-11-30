<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useAccount } from '../account/auth'
import { practiceModes } from '../content/practice'
import type { Mode } from '../content/types'
import { loadBoard, type Board } from '../progress/cloud'
import { RANK_MIN_ACCURACY, weekRange } from '../progress/leaderboard'
import { useKeyHandler } from '../game/input'
import { goBack, isBackKey } from '../ui/back'
import { useScreen } from '../ui/screen'

useScreen(() => ({ screen: 'extension-screen', main: 'lobby-shell leaderboard-shell' }))

const { account, ready, signIn } = useAccount()
const router = useRouter()
const ICONS: Record<Mode, string> = { keys: 'i-keyboard', words: 'i-word', defense: 'i-sprout', spell: 'i-magic', passage: 'i-passage', race: 'i-car' }
const mode = ref<Mode>('words')
const board = ref<Board | null>(null)
const state = ref<'idle' | 'loading' | 'error'>('idle')

const [monday, sunday] = weekRange(new Date())
const weekLabel = `${monday.getMonth() + 1}/${monday.getDate()}–${sunday.getMonth() + 1}/${sunday.getDate()}`

async function load() {
  const me = account.value
  if (!me) return
  state.value = 'loading'
  try {
    board.value = await loadBoard(mode.value, me.id)
    state.value = 'idle'
  } catch (error) {
    console.warn('Leaderboard did not load', error)
    state.value = 'error'
  }
}
watch([mode, () => account.value?.id], load, { immediate: true })

useKeyHandler((e) => {
  const i = practiceModes.findIndex((m) => m.mode === mode.value)
  if (e.key === 'ArrowLeft') mode.value = practiceModes[(i + practiceModes.length - 1) % practiceModes.length].mode
  else if (e.key === 'ArrowRight') mode.value = practiceModes[(i + 1) % practiceModes.length].mode
  else if (isBackKey(e)) goBack(router)
  else return false
  return true
})

const ownInTop = computed(() => !!board.value?.own && board.value.rows.some((r) => r.id === board.value!.own!.id))
const gap = computed(() => {
  const b = board.value
  if (!b?.own || !b.place || b.place === 1) return ''
  const above = b.rows[b.place - 2]
  return above ? `距前一名还差 ${Math.max(1, Math.ceil(above.wpm - b.own.wpm))} WPM` : ''
})

function when(iso: string): string {
  const d = new Date(iso)
  const today = new Date()
  const days = Math.round((new Date(today.toDateString()).getTime() - new Date(d.toDateString()).getTime()) / 86400000)
  const time = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
  return days === 0 ? `今天 ${time}` : days === 1 ? `昨天 ${time}` : `${d.getMonth() + 1}/${d.getDate()} ${time}`
}
</script>

<template>
  <svg class="scene-background" viewBox="0 0 1200 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><use href="#training-stage" /></svg>
  <div class="lobby-title">
    <div>
      <span class="lobby-label">刷新纪录，向前一名</span>
      <h1>排行榜</h1>
    </div>
    <div class="leader-trophy">
      <svg viewBox="0 0 70 80" aria-hidden="true"><use href="#rank-badge" /></svg>
      <span>本周榜 {{ weekLabel }}</span>
    </div>
  </div>
  <section class="leaderboard-panel panel">
    <div class="mode-tabs" role="tablist" aria-label="排行榜玩法">
      <button
        v-for="m in practiceModes"
        :key="m.mode"
        class="mode-tab"
        :class="{ selected: mode === m.mode }"
        role="tab"
        type="button"
        :aria-selected="mode === m.mode"
        @click="mode = m.mode"
      >
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use :href="`#${ICONS[m.mode]}`" /></svg>{{ m.name }}
      </button>
    </div>
    <div class="leaderboard-toolbar">
      <span>全部玩家 · 冒险与自由练习都计入</span>
      <span>按速度排名 · 准确率 ≥ {{ RANK_MIN_ACCURACY }}% · <kbd>←</kbd><kbd>→</kbd> 切换玩法 · <kbd>Q</kbd> 返回</span>
    </div>

    <div v-if="!ready" class="leaderboard-empty">正在确认登录状态…</div>
    <div v-else-if="!account" class="leaderboard-empty">
      <strong>登录后查看本周排行榜</strong>
      <p>游客成绩只保存在本机，登录后你的成绩也会参加排名。</p>
      <button class="button" type="button" @click="signIn()">登录</button>
    </div>
    <div v-else-if="state === 'error'" class="leaderboard-empty">
      <strong>排行榜暂时没有加载出来</strong>
      <p>请检查网络后重试。</p>
      <button class="button secondary" type="button" @click="load">重试</button>
    </div>
    <template v-else>
      <div class="ranking-head"><span>名次</span><span>玩家</span><span>成绩</span><span>时间</span></div>
      <div v-if="state === 'loading' && !board" class="leaderboard-empty">正在加载…</div>
      <div v-else-if="board && board.rows.length === 0" class="leaderboard-empty">
        <strong>本周还没有人上榜</strong>
        <p>准确率达到 {{ RANK_MIN_ACCURACY }}% 的成绩会自动上榜。</p>
      </div>
      <div v-else-if="board">
        <div v-for="(r, i) in board.rows" :key="r.id" class="ranking-row" :class="{ 'own-ranking': r.id === board.own?.id }">
          <span class="ranking-place numeric" :class="i < 5 ? `place-${i + 1}` : ''">{{ i + 1 }}</span>
          <div class="ranking-player">
            <span class="ranking-avatar" :class="r.id === board.own?.id ? 'own-avatar' : `avatar-${(i % 5) + 1}`">{{ r.displayName.slice(0, 1) }}</span>
            <strong>{{ r.displayName }} <em v-if="r.id === board.own?.id">你</em></strong>
          </div>
          <div class="ranking-score"><strong class="numeric">{{ Math.round(r.wpm) }}</strong><span>WPM</span><small>{{ r.accuracy.toFixed(1) }}%</small></div>
          <time :datetime="r.updatedAt">{{ when(r.updatedAt) }}</time>
        </div>
        <template v-if="board.own && !ownInTop">
          <div class="ranking-separator">···</div>
          <div class="ranking-row own-ranking">
            <span class="ranking-place numeric">{{ board.place }}</span>
            <div class="ranking-player">
              <span class="ranking-avatar own-avatar">{{ board.own.displayName.slice(0, 1) }}</span>
              <strong>{{ board.own.displayName }} <em>你</em></strong>
            </div>
            <div class="ranking-score"><strong class="numeric">{{ Math.round(board.own.wpm) }}</strong><span>WPM</span><small>{{ board.own.accuracy.toFixed(1) }}%</small></div>
            <time :datetime="board.own.updatedAt">{{ when(board.own.updatedAt) }}</time>
          </div>
        </template>
      </div>
      <div class="leaderboard-note">
        <span>
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-ranking" /></svg>
          <span>{{ board?.own ? gap || '你是本周第一名' : `本周还没有你的成绩，准确率 ≥ ${RANK_MIN_ACCURACY}% 即可上榜` }}</span>
        </span>
        <RouterLink class="text-link" :to="`/practice/${mode}`">
          挑战纪录 <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-arrow" /></svg>
        </RouterLink>
      </div>
    </template>
  </section>
</template>

<style scoped>
.leaderboard-empty {
  display: grid;
  justify-items: center;
  gap: 0.6rem;
  padding: 2.5rem 1rem;
  text-align: center;
  color: var(--muted);
}
.leaderboard-empty strong {
  color: var(--ink);
  font-size: 1.1rem;
}
.leaderboard-toolbar > span:first-child {
  font-weight: 600;
  color: var(--ink);
}
</style>
