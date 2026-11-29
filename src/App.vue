<script setup lang="ts">
import { RouterLink, RouterView } from 'vue-router'

const sections = [
  { to: '/teaching', label: '教学' },
  { to: '/adventure', label: '冒险' },
  { to: '/practice', label: '自由练习' },
]
</script>

<template>
  <header class="top-bar">
    <span class="brand">TypeQuest</span>
    <nav class="sections">
      <RouterLink v-for="s in sections" :key="s.to" :to="s.to" class="section-tab">{{ s.label }}</RouterLink>
    </nav>
  </header>
  <main>
    <RouterView />
  </main>
</template>

<style scoped>
.top-bar {
  display: flex;
  align-items: center;
  gap: var(--space-6);
  padding: var(--space-4) var(--space-6);
  background: var(--surface);
}
.brand {
  font-family: var(--font-display);
  font-size: var(--text-title);
}
.sections {
  display: flex;
  gap: var(--space-2);
}
.section-tab {
  padding: var(--space-2) var(--space-4);
  border-radius: var(--radius-md);
  color: var(--ink);
  text-decoration: none;
}
.section-tab.router-link-active {
  background: var(--blue);
  color: var(--surface);
}
main {
  padding: var(--space-6);
}
</style>
