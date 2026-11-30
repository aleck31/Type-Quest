<script setup lang="ts">
import { play } from '../../audio/sfx'
import { computed, ref } from 'vue'
import { wordsFor, type AdventureLevel } from '../../content/adventure'
import { charFromEvent } from '../../game/keyboard'
import { WordsSession } from '../../game/modes/words'
import type { PlayResult } from '../../game/stars'
import { useTicker } from './useTicker'
import TypedText from './TypedText.vue'
import { errorMode } from './errorMode'

const props = defineProps<{ level: AdventureLevel; kicker: string; clock: () => number; paused: boolean }>()
const emit = defineEmits<{ finish: [result: PlayResult]; pause: [] }>()

const params = props.level.params as { pools: string[]; count: number }
const session = new WordsSession(wordsFor(params.pools, params.count, `${props.level.id}:${Math.random()}`), props.clock, errorMode())
const version = ref(0)
const tick = useTicker(500)

const target = computed(() => {
  const third = props.level.stars[2]
  const wpm = third.find((c) => c.metric === 'wpm')?.min
  const acc = third.find((c) => c.metric === 'accuracy')?.min
  return [wpm && `${wpm} WPM`, acc && `${acc}%`].filter(Boolean).join(' · ')
})
const view = computed(() => {
  void version.value
  void tick.value
  return {
    index: session.index,
    current: session.current,
    upcoming: session.upcoming(),
    combo: session.combo,
    accuracy: session.stats.accuracy,
    wpm: session.stats.wpm,
    left: session.words.length - session.index,
    trail: Array.from({ length: 6 }, (_, i) => session.index - 3 + i).filter((n) => n >= 0 && n < session.words.length),
  }
})

function onKey(e: KeyboardEvent): boolean {
  if (e.key === 'Backspace' && !props.paused) {
    if (session.track.backspace()) version.value++
    return true
  }
  const char = charFromEvent(e)
  if (char === null || props.paused) return false
  if (e.repeat) return true
  const before = session.index
  const hit = session.press(char)
  play(hit === 'wrong' ? 'miss' : session.index > before ? 'word' : 'key')
  version.value++
  if (session.finished) emit('finish', session.result())
  return true
}

defineExpose({ onKey })
</script>

<template>
  <svg class="scene-background" viewBox="0 0 1200 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><use href="#plant-stage" /></svg>
  <div class="match-top">
    <div class="match-heading">
      <span class="match-kicker">{{ kicker }} · 单词</span>
      <h1>{{ level.title }}</h1>
    </div>
    <div class="match-metrics">
      <div class="match-stat"><span>准确率</span><strong class="numeric">{{ view.accuracy }}</strong><small>%</small></div>
      <div class="match-stat"><span>速度</span><strong class="numeric">{{ view.wpm }}</strong><small>WPM</small></div>
      <div class="match-stat"><span>剩余</span><strong class="numeric">{{ view.left }}</strong><small>词</small></div>
    </div>
    <button class="pause-trigger" type="button" aria-label="暂停游戏" @click="emit('pause')">
      <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-pause" /></svg><kbd>Esc</kbd>
    </button>
  </div>
  <div class="word-course">
    <div class="word-count">
      <span>单词 <strong class="numeric">{{ Math.min(view.index + 1, session.words.length) }} / {{ session.words.length }}</strong></span>
      <span v-if="target">三星目标 {{ target }}</span>
    </div>
    <div class="progress-track"><span :style="{ width: `${(view.index / session.words.length) * 100}%` }" /></div>
  </div>
  <div class="word-arena">
    <div class="word-checkpoint">
      <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-sprout" /></svg>
      <span>连续正确 <strong class="numeric">{{ view.combo }}</strong> 词</span>
    </div>
    <section class="typing-console word-console" aria-label="当前单词">
      <div class="console-heading">
        <span>输入当前单词</span>
        <span v-if="view.combo >= 3" class="combo-chip">连击 × {{ view.combo }}</span>
      </div>
      <div class="current-word" lang="en"><TypedText :track="session.track" :version="version" /></div>
      <div class="word-meaning">{{ view.current?.zh }}</div>
      <div class="word-next">
        <span>接下来</span>
        <span v-for="w in view.upcoming" :key="w.w" lang="en">{{ w.w }}</span>
      </div>
    </section>
    <div class="word-trail" aria-hidden="true">
      <span v-for="n in view.trail" :key="n" :class="{ 'trail-current': n === view.index }">{{ n + 1 }}</span>
    </div>
  </div>
  <div class="game-foot"><span>打完自动进入下一个单词{{ session.mode === 'free' ? ' · 打错可继续，按退格修正' : '' }}</span><span><kbd>Esc</kbd> 暂停</span></div>
</template>
