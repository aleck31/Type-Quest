<script setup lang="ts">
defineProps<{ stars: number; total?: number; large?: boolean }>()
</script>

<template>
  <span class="star-strip" :class="{ large }" :aria-label="`${stars} 颗星`">
    <svg
      v-for="i in total ?? 3"
      :key="i"
      class="star-icon"
      :class="{ empty: i > stars }"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <use href="#i-star" />
    </svg>
  </span>
</template>
