<script setup lang="ts">
import { computed } from 'vue'
import type { Finger, Hand } from '../game/keyboard'

const props = defineProps<{ hand?: Hand; finger?: Finger }>()

// Left-hand finger shapes on the prototype's 250×155 hand drawing; the right hand mirrors them.
const FINGER_PATHS: Record<Finger, string> = {
  pinky: 'M18 84V70q0-8 7-8t7 8v14q-7 8-14 0Z',
  ring: 'M32 84V44q0-8 7-8t7 8v40q-7 8-14 0Z',
  middle: 'M46 84V32q0-8 7-8t7 8v52q-7 8-14 0Z',
  index: 'M60 84V44q0-8 7-8t7 8v40q-7 8-14 0Z',
  thumb: 'M74 93l12-11q8-7 13 0 4 6-3 14l-9 10q-7 4-13-13Z',
}
const COLORS: Record<Finger, string> = {
  pinky: 'var(--pinky)',
  ring: 'var(--ring)',
  middle: 'var(--middle)',
  index: 'var(--index)',
  thumb: 'var(--thumb)',
}

const highlight = computed(() => (props.finger ? FINGER_PATHS[props.finger] : undefined))
const mirrored = computed(() => props.hand === 'right')
</script>

<template>
  <svg viewBox="0 0 250 155" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <g stroke-linecap="round" stroke-linejoin="round">
      <path
        d="M18 87V70q0-8 7-8t7 8V44q0-8 7-8t7 8V32q0-8 7-8t7 8V44q0-8 7-8t7 8v49l12-11q8-7 13 0 4 6-3 14l-19 22q-8 10-21 10H42q-24-5-24-30Z"
        fill="#d6dfe3"
        stroke="#7d929d"
        stroke-width="2"
      />
      <path
        d="M232 87V70q0-8-7-8t-7 8V44q0-8-7-8t-7 8V32q0-8-7-8t-7 8V44q0-8-7-8t-7 8v49l-12-11q-8-7-13 0-4 6 3 14l19 22q8 10 21 10h15q24-5 24-30Z"
        fill="#d6dfe3"
        stroke="#7d929d"
        stroke-width="2"
      />
      <path
        d="M25 72v15m28-51v36m15-24v34m10 11 9-8m138-13v15m-14-39v32m-14-44v36m-14-24v34m-11 11-9-8"
        fill="none"
        stroke="#9aaab1"
        stroke-width="2"
      />
      <g v-if="highlight && finger" :transform="mirrored ? 'translate(250 0) scale(-1 1)' : undefined">
        <path :d="highlight" fill="none" :stroke="COLORS[finger]" stroke-opacity=".35" stroke-width="11" />
        <path class="target-finger" :d="highlight" :fill="COLORS[finger]" stroke="#795d2d" stroke-width="3" />
      </g>
    </g>
    <g font-family="PingFang SC, Microsoft YaHei, sans-serif" text-anchor="middle" fill="#526b7a" font-size="12">
      <text x="53" y="149">左手</text>
      <text x="197" y="149">右手</text>
    </g>
  </svg>
</template>
