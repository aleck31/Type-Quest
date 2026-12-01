<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAccount } from '../account/auth'
import { play } from '../audio/sfx'
import { useProgress } from '../progress/useProgress'
import { useKeyHandler } from '../game/input'
import { goBack, isBackKey } from '../ui/back'
import { useScreen } from '../ui/screen'

useScreen(() => ({ screen: 'extension-screen', main: 'lobby-shell settings-shell' }))

const { account, signIn, signOut } = useAccount()
const router = useRouter()

// Q or Esc leaves the page; while typing the nickname, Q is a letter and Esc only leaves the field.
useKeyHandler((e) => {
  const target = e.target as HTMLElement | null
  if (target?.tagName === 'INPUT' && target.getAttribute('type') === 'text') {
    if (e.key !== 'Escape') return false
    target.blur()
    return true
  }
  if (!isBackKey(e)) return false
  goBack(router)
  return true
})
const { progress, displayName, syncState, setNickname, updateSettings } = useProgress()

const sound = computed({
  get: () => progress.value.settings.sound,
  set: (on: boolean) => {
    updateSettings({ sound: on })
    if (on) play('word')
  },
})
const errorMode = computed({
  get: () => progress.value.settings.errorMode ?? 'strict',
  set: (mode: 'strict' | 'free') => updateSettings({ errorMode: mode }),
})
const keyboardHints = computed({
  get: () => progress.value.settings.keyboardHints !== false,
  set: (on: boolean) => updateSettings({ keyboardHints: on }),
})
const volume = computed({
  get: () => progress.value.settings.volume ?? 70,
  set: (v: number) => updateSettings({ volume: v }),
})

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
      <span class="lobby-label">调整你的训练方式 · <kbd>Q</kbd> 返回</span>
      <h1>设置</h1>
    </div>
    <span v-if="saved" class="settings-saved" role="status">
      <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-check" /></svg> 已保存
    </span>
  </div>
  <div class="settings-body panel">
    <section id="settings-sound" class="settings-group">
      <h2>声音</h2>
      <label class="setting-row" for="setting-sfx">
        <span><strong>音效</strong><small>按键、攻击与奖励反馈</small></span>
        <span class="toggle-control">
          <input id="setting-sfx" v-model="sound" type="checkbox" />
          <span class="toggle-rail" />
          <span class="toggle-state"><span class="toggle-on">已开启</span><span class="toggle-off">已关闭</span></span>
        </span>
      </label>
      <label class="setting-row volume-row" for="setting-volume">
        <span><strong>音效音量</strong><small>松开滑块试听</small></span>
        <span class="volume-control">
          <input id="setting-volume" v-model.number="volume" type="range" min="0" max="100" step="10" aria-label="音效音量" :disabled="!sound" @change="play('word')" />
          <output for="setting-volume">{{ volume }}%</output>
        </span>
      </label>
    </section>
    <section id="settings-display" class="settings-group">
      <h2>显示</h2>
      <label class="setting-row" for="setting-keyboard">
        <span><strong>键盘提示</strong><small>教学课程和键位练习里显示屏幕键盘与手指示意图；关掉后只保留目标键和按错提示</small></span>
        <span class="toggle-control">
          <input id="setting-keyboard" v-model="keyboardHints" type="checkbox" />
          <span class="toggle-rail" />
          <span class="toggle-state"><span class="toggle-on">已开启</span><span class="toggle-off">已关闭</span></span>
        </span>
      </label>
    </section>
    <section id="settings-typing" class="settings-group">
      <h2>打字</h2>
      <div class="setting-row error-mode-row" role="radiogroup" aria-label="打错字时">
        <span><strong>打错字时</strong><small>用于冒险和自由练习；教学课程、定级测验和植物防御始终按对才前进</small></span>
        <span class="error-mode-options">
          <label :class="{ active: errorMode === 'strict' }">
            <input v-model="errorMode" type="radio" name="error-mode" value="strict" />
            <strong>按对才前进</strong>
            <small>停在原处，按对才继续</small>
          </label>
          <label :class="{ active: errorMode === 'free' }">
            <input v-model="errorMode" type="radio" name="error-mode" value="free" />
            <strong>可以打错继续</strong>
            <small>错字留在文中，退格修正</small>
          </label>
        </span>
      </div>
    </section>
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
.error-mode-row {
  flex-wrap: wrap;
  padding: 0.75rem 0;
}
.error-mode-options {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}
.error-mode-options label {
  position: relative;
  display: grid;
  gap: 0.15rem;
  min-width: 9rem;
  padding: 0.5rem 0.75rem;
  border: 2px solid #a9ad9b;
  border-radius: 0.6rem;
  background: #fffdf5;
  cursor: pointer;
}
.error-mode-options label.active {
  border-color: var(--blue);
  background: #dce9f4;
}
.error-mode-options label:has(input:focus-visible) {
  outline: 3px solid var(--gold);
  outline-offset: 2px;
}
.error-mode-options input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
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
