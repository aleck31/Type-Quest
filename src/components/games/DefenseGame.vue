<script setup lang="ts">
import { play } from '../../audio/sfx'
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { wordPicker, type AdventureLevel } from '../../content/adventure'
import { charFromEvent } from '../../game/keyboard'
import { DefenseGame, LANES, type DefenseParams } from '../../game/modes/defense'
import type { PlayResult } from '../../game/stars'
import TypedText from './TypedText.vue'

const props = defineProps<{ level: AdventureLevel; kicker: string; clock: () => number; paused: boolean }>()
const emit = defineEmits<{ finish: [result: PlayResult]; pause: [] }>()

const params = props.level.params as unknown as DefenseParams & { pools: string[] }
const game = new DefenseGame(params, wordPicker(params.pools), props.clock)
const frame = ref(0)

let raf = 0
let lastHitAt = game.hitAt
function loop() {
  game.update()
  if (game.hitAt !== lastHitAt) {
    lastHitAt = game.hitAt
    play('hurt')
  }
  frame.value++
  if (game.finished) {
    emit('finish', game.result())
    return
  }
  raf = requestAnimationFrame(loop)
}
onMounted(() => (raf = requestAnimationFrame(loop)))
onUnmounted(() => cancelAnimationFrame(raf))

// Engine x runs from 1 at the spawn edge to 0 at the plants; the shooters take the left quarter of each lane.
const left = (x: number) => `${24 + x * 70}%`

const view = computed(() => {
  void frame.value
  const now = props.clock()
  return {
    lanes: Array.from({ length: LANES }, (_, lane) => ({
      zombies: game.zombies.filter((z) => z.lane === lane),
      shots: game.shots.filter((s) => s.lane === lane).map((s) => ({ ...s, progress: Math.min(1, (now - s.at) / 300) })),
    })),
    hit: now - game.hitAt < 400,
    locked: game.locked,
    hp: game.hp,
    wave: game.wave + 1,
    remaining: game.remainingInWave,
  }
})

function onKey(e: KeyboardEvent): boolean {
  if (props.paused) return false
  if (e.key === 'Backspace') {
    game.release()
    frame.value++
    return true
  }
  const char = charFromEvent(e)
  if (char === null) return false
  if (e.repeat) return true
  const shots = game.shots.length
  const hit = game.press(char)
  play(hit === 'wrong' ? 'miss' : game.shots.length > shots ? 'hit' : 'key')
  frame.value++
  return true
}

defineExpose({ onKey })
</script>

<template>
  <svg class="scene-background" viewBox="0 0 1200 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><use href="#plant-stage" /></svg>
  <div class="match-top">
    <div class="match-heading">
      <span class="match-kicker">{{ kicker }} · 植物防御</span>
      <h1>{{ level.title }}</h1>
    </div>
    <div class="match-metrics">
      <div class="match-stat" :class="{ 'garden-hit': view.hit }"><span>植物血量</span><strong class="numeric">{{ view.hp }}</strong><small>/ 100</small></div>
      <div class="match-stat"><span>波次</span><strong class="numeric">{{ view.wave }}</strong><small>/ {{ game.waveCount }}</small></div>
      <div class="match-stat"><span>击退</span><strong class="numeric">{{ game.defeated }}</strong><small>个</small></div>
    </div>
    <button class="pause-trigger" type="button" aria-label="暂停游戏" @click="emit('pause')">
      <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-pause" /></svg><kbd>Esc</kbd>
    </button>
  </div>
  <div class="battlefield-heading">
    <span><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-sprout" /></svg> 守住三条防线</span>
    <span>{{ view.remaining > 0 ? `这一波还剩 ${view.remaining} 个` : '下一波即将到来' }}</span>
  </div>
  <div class="defense-field" :class="{ 'garden-hit': view.hit }" aria-label="三条车道，小橡果炮手向右抵御僵尸">
    <div v-for="(lane, i) in view.lanes" :key="i" class="defense-lane">
      <span
        v-for="s in lane.shots"
        :key="s.at"
        class="defense-projectile"
        aria-hidden="true"
        :style="{ left: `calc(18% + (${left(s.x)} - 18%) * ${s.progress})` }"
      />
      <span class="lane-number">{{ i + 1 }}</span>
      <div class="lane-shooter">
        <svg class="shooter-sprite" viewBox="0 0 100 130" aria-hidden="true"><use href="#battle-shooter" /></svg>
      </div>
      <div
        v-for="z in lane.zombies"
        :key="z.id"
        class="lane-enemy"
        :class="{ 'is-locked': z === view.locked, tough: z.tough }"
        :style="{ '--enemy-x': left(z.x) }"
      >
        <span class="enemy-word" lang="en">{{ game.wordOf(z) }}</span>
        <svg class="zombie-sprite" viewBox="0 0 100 140" aria-hidden="true"><use href="#battle-zombie" /></svg>
        <span v-if="z === view.locked" class="lock-crosshair" />
      </div>
    </div>
    <div class="defense-fence" aria-hidden="true" />
  </div>
  <section class="typing-console defense-console">
    <div class="target-lock-title">
      <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-hint" /></svg>
      <div v-if="view.locked">
        <strong>已锁定 · 第 {{ view.locked.lane + 1 }} 道</strong>
        <span>打完单词，发射攻击</span>
      </div>
      <div v-else>
        <strong>{{ game.strayKey ? `没有以 ${game.strayKey} 开头的单词` : '选择目标' }}</strong>
        <span>输入僵尸头顶单词的首字母</span>
      </div>
      <span v-if="view.locked?.tough" class="target-health">目标血量 <b>{{ view.locked.words.length - view.locked.hits }} / {{ view.locked.words.length }}</b></span>
    </div>
    <div class="defense-input" lang="en">
      <TypedText v-if="game.track" :track="game.track" :version="frame" />
      <span v-else class="pending">—</span>
    </div>
    <div class="console-tip">输入首字母锁定目标 · 完成后自动换目标 · Backspace 换目标</div>
  </section>
  <div class="game-foot"><span>守住全部 {{ game.waveCount }} 波即可通关</span><span><kbd>Esc</kbd> 暂停</span></div>
</template>

<style scoped>
.match-stat.garden-hit strong {
  color: #b5452f;
}
.defense-field.garden-hit {
  box-shadow: 0 7px 0 #354c3f, inset 0 0 0 4px #d5654c;
}
</style>
