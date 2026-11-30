<script setup lang="ts">
import { computed } from 'vue'
import { levelFor } from '../progress/growth'

const props = defineProps<{ before: number; after: number }>()
const level = computed(() => levelFor(props.after))
const levelUp = computed(() => level.value.level > levelFor(props.before).level)
</script>

<template>
  <div class="experience-reward">
    <div class="experience-label">
      <span>经验 +{{ after - before }}{{ levelUp ? ` · 升到 Lv.${level.level}` : '' }}</span>
      <span>Lv.{{ level.level }} {{ level.into }} / {{ level.need }}</span>
    </div>
    <div class="experience-track"><span :style="{ width: `${(level.into / level.need) * 100}%` }" /></div>
  </div>
</template>
