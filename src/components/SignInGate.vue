<script setup lang="ts">
import { useAccount } from '../account/auth'
import { useKeyHandler } from '../game/input'
import { useScreen } from '../ui/screen'

useScreen(() => ({ screen: 'ready-screen' }))
const { ready, signIn } = useAccount()

useKeyHandler((e) => {
  if (e.key !== 'Enter' || !ready.value) return false
  void signIn()
  return true
})
</script>

<template>
  <div class="ready-views">
    <div class="ready-view default-ready teaching-ready">
      <svg class="scene-background desktop-scene" viewBox="0 0 1200 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <use href="#training-stage" width="1200" height="360" />
      </svg>
      <svg class="scene-background mobile-scene" viewBox="300 0 600 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <use href="#training-stage" width="1200" height="360" />
      </svg>
      <section class="ready-shell panel">
        <span class="chip">TypeQuest</span>
        <h1>登录后开始训练</h1>
        <p>用自己的账号登录，教学、冒险和练习的记录都会保存到账号里，换一台电脑也能接着练。</p>
        <div class="ready-summary">
          <div>教学<strong>25 课</strong></div>
          <div>冒险<strong>30 关</strong></div>
          <div>自由练习<strong>6 种玩法</strong></div>
        </div>
        <button class="ready-prompt" type="button" :disabled="!ready" @click="signIn()"><template v-if="ready">登录 <kbd>Enter</kbd></template><template v-else>正在确认登录状态…</template></button>
      </section>
    </div>
  </div>
</template>
