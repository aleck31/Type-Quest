<script setup lang="ts">
import { play } from '../../audio/sfx'
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useAccount } from '../../account/auth'
import type { AdventureLevel } from '../../content/adventure'
import { charFromEvent } from '../../game/keyboard'
import { SpellDuel, type SpellParams } from '../../game/modes/spell'
import type { PlayResult } from '../../game/stars'
import TypedText from './TypedText.vue'
import { errorMode } from './errorMode'

const props = defineProps<{ level: AdventureLevel; kicker: string; clock: () => number; paused: boolean }>()
const emit = defineEmits<{ finish: [result: PlayResult]; pause: [] }>()

const { account } = useAccount()
const params = props.level.params as unknown as SpellParams
const duel = new SpellDuel(params, props.clock, errorMode())
const frame = ref(0)
const player = computed(() => account.value?.name ?? '你')

let raf = 0
let lastAttackAt = duel.lastAttackAt
function loop() {
  duel.update()
  if (duel.lastAttackAt !== lastAttackAt) {
    lastAttackAt = duel.lastAttackAt
    play('hurt')
  }
  frame.value++
  if (duel.finished) {
    emit('finish', duel.result())
    return
  }
  raf = requestAnimationFrame(loop)
}
onMounted(() => (raf = requestAnimationFrame(loop)))
onUnmounted(() => cancelAnimationFrame(raf))

const label = (c: string) => (c === ' ' ? '空格' : c)

const view = computed(() => {
  void frame.value
  const now = props.clock()
  const cast = duel.lastCast && now - duel.lastCast.at < 900 ? duel.lastCast : undefined
  const attacked = now - duel.lastAttackAt < 900
  const misses = [...duel.track.missed.entries()]
  const lastMiss = misses.at(-1)
  return {
    round: duel.round + 1,
    left: (duel.roundLeftMs / 1000).toFixed(1),
    leftShare: (duel.roundLeftMs / duel.roundMs) * 100,
    accuracy: duel.stats.accuracy,
    center: cast ? (cast.crit ? `暴击 −${cast.damage}` : `命中 −${cast.damage}`) : attacked ? '对手出手' : '你的回合',
    cast,
    attacked,
    miss: lastMiss && { expected: duel.track.text[lastMiss[0]], actual: lastMiss[1] },
    phase: duel.phase,
  }
})

const PHASE_TEXT = ['', '击破护盾', '护盾已破 · 继续施法', '最后一击']

function onKey(e: KeyboardEvent): boolean {
  if (e.key === 'Backspace' && !props.paused) {
    if (duel.track.backspace()) frame.value++
    return true
  }
  const char = charFromEvent(e)
  if (char === null || props.paused) return false
  if (e.repeat) return true
  const cast = duel.lastCast
  const hit = duel.press(char)
  play(hit === 'wrong' ? 'miss' : duel.lastCast !== cast ? (duel.lastCast!.crit ? 'crit' : 'hit') : 'key')
  frame.value++
  return true
}

defineExpose({ onKey })
</script>

<template>
  <svg class="scene-background" viewBox="0 0 1200 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><use href="#magic-stage" /></svg>
  <div class="match-top">
    <div class="match-heading">
      <span class="match-kicker">{{ kicker }} · 咒语对决</span>
      <h1>{{ level.title }}</h1>
    </div>
    <div class="match-metrics">
      <div class="match-stat"><span>回合</span><strong class="numeric">{{ view.round }}</strong></div>
      <div class="match-stat"><span>回合剩余</span><strong class="numeric">{{ view.left }}</strong><small>秒</small></div>
      <div class="match-stat"><span>准确率</span><strong class="numeric">{{ view.accuracy }}</strong><small>%</small></div>
    </div>
    <button class="pause-trigger" type="button" aria-label="暂停游戏" @click="emit('pause')">
      <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-pause" /></svg><kbd>Esc</kbd>
    </button>
  </div>
  <div v-if="params.boss" class="boss-phase-strip">
    <span class="chip record">Boss · 阶段 {{ view.phase }} / 3</span>
    <strong>{{ PHASE_TEXT[view.phase] }}</strong>
    <span class="phase-pips"><i v-for="n in 3" :key="n" :class="{ active: n === view.phase }" /></span>
  </div>
  <div class="duel-arena">
    <div class="duel-health-row">
      <div class="combat-health" :class="{ struck: view.attacked }">
        <div><strong>{{ player }}</strong><span class="numeric">{{ duel.playerHp }} / 100</span></div>
        <div class="health-track"><span :style="{ width: `${duel.playerHp}%` }" /></div>
      </div>
      <div class="duel-versus" aria-hidden="true">VS</div>
      <div class="combat-health enemy-health" :class="{ struck: view.cast }">
        <div><strong>{{ params.enemy }}</strong><span class="numeric">{{ duel.enemyHp }} / {{ duel.maxEnemyHp }}</span></div>
        <div class="health-track"><span :style="{ width: `${(duel.enemyHp / duel.maxEnemyHp) * 100}%` }" /></div>
      </div>
    </div>
    <div class="duel-fighter player-fighter" :class="{ casting: view.cast }">
      <svg class="fighter-art" viewBox="0 0 240 290" aria-hidden="true"><use href="#spell-player" /></svg>
      <span>{{ player }}</span>
    </div>
    <div class="duel-center" :class="{ crit: view.cast?.crit, attacked: view.attacked }">
      <svg viewBox="0 0 180 180" aria-hidden="true">
        <circle cx="90" cy="90" r="74" fill="none" stroke="#d9be85" stroke-width="2" stroke-dasharray="8 12" />
        <circle cx="90" cy="90" r="29" fill="#f4d58e" fill-opacity=".15" stroke="#f4d58e" stroke-width="3" />
      </svg>
      <span>{{ view.center }}</span>
    </div>
    <div class="duel-fighter enemy-fighter" :class="{ casting: view.attacked }">
      <svg class="fighter-art" viewBox="0 0 240 290" aria-hidden="true"><use :href="params.boss ? '#spell-boss' : '#spell-warden'" /></svg>
      <span>{{ params.enemy }}</span>
    </div>
  </div>
  <section class="typing-console spell-console">
    <div class="console-heading">
      <strong>本回合咒语</strong>
      <span>打完立即施法</span>
    </div>
    <div class="spell-text" lang="en"><TypedText :track="duel.track" :version="frame" /></div>
    <div class="spell-feedback">
      <template v-if="view.miss">
        <span class="error-tag">
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-hint" /></svg>{{ label(view.miss.expected) }} 误按成 {{ label(view.miss.actual) }}
        </span>
        <span>本回合威力降低 · 下一回合全对可暴击</span>
      </template>
      <template v-else>
        <span class="critical-tag">
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-magic" /></svg>全对可暴击 × 1.5
        </span>
        <span>时间用完前没打完，对手会出手</span>
      </template>
    </div>
    <div class="round-time-track"><span :style="{ width: `${view.leftShare}%` }" /></div>
  </section>
  <div class="game-foot"><span>大写、空格与标点都计入准确率{{ duel.track.mode === 'free' ? ' · 打错可继续，按退格修正' : '' }}</span><span><kbd>Esc</kbd> 暂停</span></div>
</template>

<style scoped>
.combat-health.struck {
  border-color: #f2b59f;
  box-shadow: 0 4px 0 #232c42, 0 0 0 3px #d5654c88;
}
.duel-fighter.casting .fighter-art {
  filter: drop-shadow(0 0 14px #f4d58e);
}
.duel-center.crit span {
  color: #ffe4a1;
  font-weight: 700;
}
.duel-center.attacked span {
  color: #f2b59f;
}
</style>
