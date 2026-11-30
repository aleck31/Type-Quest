<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useAccount } from '../account/auth'
import { useProgress } from '../progress/useProgress'
import { useScreen } from '../ui/screen'

useScreen(() => ({ screen: 'extension-screen', main: 'lobby-shell settings-shell' }))

const { account, signIn, signOut } = useAccount()
const { progress, displayName, syncState, setNickname } = useProgress()

const MAX_LENGTH = 12
const draft = ref('')
const saved = ref(false)
watch(displayName, (name) => (draft.value = name), { immediate: true })

const trimmed = computed(() => draft.value.trim())
const problem = computed(() => {
  if (!trimmed.value) return '昵称不能为空'
  if ([...trimmed.value].length > MAX_LENGTH) return `昵称最多 ${MAX_LENGTH} 个字`
  return ''
})
const changed = computed(() => trimmed.value !== (progress.value.settings.nickname || account.value?.name || ''))

function save() {
  if (problem.value || !changed.value) return
  setNickname(trimmed.value)
  saved.value = true
  window.setTimeout(() => (saved.value = false), 2000)
}

const SYNC_TEXT = { local: '进度存在本机', syncing: '正在同步…', synced: '进度已同步', offline: '暂未同步，已存本机' }
</script>

<template>
  <svg class="scene-background" viewBox="0 0 1200 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><use href="#training-stage" /></svg>
  <div class="lobby-title">
    <div>
      <span class="lobby-label">调整你的训练方式</span>
      <h1>设置</h1>
    </div>
    <span v-if="saved" class="settings-saved" role="status">
      <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-check" /></svg> 已保存
    </span>
  </div>
  <div class="settings-body panel">
    <section id="settings-account" class="settings-group">
      <h2>账号</h2>
      <template v-if="account">
        <div class="setting-row">
          <div class="settings-identity">
            <span class="ranking-avatar own-avatar">{{ displayName.slice(0, 1) }}</span>
            <span><strong>{{ account.name }}</strong><small>已登录 · {{ SYNC_TEXT[syncState] }}</small></span>
          </div>
          <button class="logout-link" type="button" @click="signOut()">退出登录</button>
        </div>
        <form class="setting-row nickname-row" @submit.prevent="save">
          <label for="setting-nickname">
            <strong>排行榜昵称</strong>
            <small>其他玩家在排行榜上看到的名字，最多 {{ MAX_LENGTH }} 个字</small>
          </label>
          <span class="nickname-control">
            <input id="setting-nickname" v-model="draft" type="text" maxlength="24" autocomplete="nickname" :aria-invalid="!!problem" />
            <button class="button" type="submit" :disabled="!!problem || !changed">保存</button>
          </span>
          <small v-if="problem" class="nickname-problem" role="alert">{{ problem }}</small>
        </form>
      </template>
      <div v-else class="setting-row">
        <span><strong>游客</strong><small>进度存在本机。登录后进度保存到账号，可以在别的设备继续，并参加排行榜。</small></span>
        <button class="button" type="button" @click="signIn()">登录</button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.settings-body {
  max-width: 48rem;
}
.setting-row > .button,
.nickname-control .button {
  flex-shrink: 0;
  white-space: nowrap;
}
.logout-link {
  border: 0;
  background: none;
  font: inherit;
  cursor: pointer;
}
.nickname-row {
  flex-wrap: wrap;
}
.nickname-row label strong,
.nickname-row label small {
  display: block;
}
.nickname-control {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}
.nickname-control input {
  min-height: 2.75rem;
  width: 12rem;
  padding: 0.4rem 0.7rem;
  border: 2px solid #8fa3b5;
  border-radius: 0.5rem;
  font: inherit;
  background: #fffdf5;
  color: var(--ink);
}
.nickname-control input[aria-invalid='true'] {
  border-color: #b55440;
}
.nickname-control .button:disabled {
  opacity: 0.55;
  cursor: default;
}
.nickname-problem {
  flex-basis: 100%;
  color: #983d31;
}
</style>
