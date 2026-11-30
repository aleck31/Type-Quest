<script setup lang="ts">
import { computed, ref } from 'vue'
import { physicalKeyboard } from '../game/input'

const STORAGE_KEY = 'typequest:keyboard-notice-dismissed'
// Touch-first devices: phones and tablets, where a physical keyboard may or may not be attached.
const touchFirst = window.matchMedia('(pointer: coarse)').matches
const dismissed = ref(localStorage.getItem(STORAGE_KEY) === '1')
const shown = computed(() => touchFirst && !dismissed.value && !physicalKeyboard.value)

function dismiss() {
  dismissed.value = true
  localStorage.setItem(STORAGE_KEY, '1')
}
</script>

<template>
  <div v-if="shown" class="keyboard-notice" role="status">
    <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-keyboard" /></svg>
    <div>
      <strong>需要实体键盘</strong>
      <p>TypeQuest 练的是键盘盲打。请在电脑上打开，或给平板、手机连接蓝牙键盘；没有键盘也可以先浏览进度和关卡。</p>
    </div>
    <button type="button" @click="dismiss">我接了键盘</button>
  </div>
</template>

<style scoped>
.keyboard-notice {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem 1rem;
  background: #fff4cd;
  border-bottom: 2px solid #c9a24f;
  color: #20344f;
}
.keyboard-notice > .icon {
  flex-shrink: 0;
  width: 1.75rem;
  height: 1.75rem;
  color: #8a6a28;
}
.keyboard-notice strong {
  display: block;
  font-size: 0.9375rem;
}
.keyboard-notice p {
  margin-top: 0.15rem;
  font-size: 0.8125rem;
  color: #4a5a6c;
}
.keyboard-notice button {
  flex-shrink: 0;
  min-height: 2.75rem;
  padding: 0.4rem 0.8rem;
  border: 2px solid #a4813e;
  border-radius: 0.6rem;
  background: linear-gradient(#f7d679, #e8b947);
  box-shadow: #bc8d42 0 3px 0;
  color: #594932;
  font: inherit;
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
}
</style>
