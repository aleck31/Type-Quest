<script setup lang="ts">
import { computed } from 'vue'
import { segments, type TextTrack } from '../../game/typing'

// `version` changes on every keystroke, since the track itself is mutated in place.
const props = defineProps<{ track: TextTrack; version: number }>()
const parts = computed(() => (props.version, segments(props.track)))
</script>

<template>
  <template v-for="(p, i) in parts" :key="i">
    <span v-if="p.kind === 'current'" class="current-letter" :class="{ mistyped: p.wrong }">{{ p.text }}<small v-if="p.wrong">{{ p.wrong }}</small></span>
    <span v-else-if="p.kind === 'mistyped'" class="mistyped" :aria-label="`目标 ${p.text}，误按 ${p.wrong}`">{{ p.text }}<small>{{ p.wrong }}</small></span>
    <span v-else :class="p.kind">{{ p.text }}</span>
  </template>
</template>
