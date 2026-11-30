<script setup lang="ts">
import { RouterView } from 'vue-router'
import AppHeader from './components/AppHeader.vue'
import SvgSprite from './components/SvgSprite.vue'
</script>

<template>
  <SvgSprite />
  <div class="screen">
    <AppHeader />
    <main class="content">
      <RouterView />
    </main>
  </div>
</template>

<style>
/* The prototype screens were fixed-size frames; in the app the screen fills the window. */
#app > .screen {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}
#app > .screen > .content {
  flex: 1;
}
button.account {
  border: 0;
  background: none;
  font: inherit;
  color: inherit;
  cursor: pointer;
}
</style>
