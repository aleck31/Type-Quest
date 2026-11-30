<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import ScreenKeyboard from '../components/ScreenKeyboard.vue'
import StarStrip from '../components/StarStrip.vue'
import { keysLabel, learnedKeys, lessonNumber, lessons, units, unitOf } from '../content/course'
import { useKeyHandler } from '../game/input'
import { PLACEMENT_ID } from '../game/modes/placement'
import { levelStates } from '../game/progression'
import { useProgress } from '../progress/useProgress'

const router = useRouter()
const { progress } = useProgress()

const states = computed(() => {
  const list = levelStates(lessons.map((l) => l.id), progress.value)
  return new Map(lessons.map((l, i) => [l.id, list[i]]))
})
const current = computed(() => lessons.find((l) => states.value.get(l.id) === 'current'))
const passedCount = computed(() => lessons.filter((l) => states.value.get(l.id) === 'passed').length)
const learned = computed(() => learnedKeys(progress.value))
const openUnit = computed(() => (current.value ? unitOf(current.value).id : units[0].id))
const stars = (id: string) => progress.value.levels[id]?.stars ?? 0
const pad = (n: number) => String(n).padStart(2, '0')
const placement = computed(() => progress.value.levels[PLACEMENT_ID]?.best)

function start() {
  if (current.value) router.push(`/teaching/${current.value.id}`)
}

useKeyHandler((e) => {
  if ((e.key === ' ' || e.key === 'Enter') && current.value) {
    start()
    return true
  }
  return false
})
</script>

<template>
  <div class="training-banner">
    <svg class="scene-background" viewBox="0 0 1200 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <use href="#training-stage" />
    </svg>
    <div class="training-copy">
      <div class="page-heading">
        <div>
          <h1>键盘课程</h1>
          <p>五个单元，系统训练指法。</p>
        </div>
        <span class="chip">{{ passedCount }} / {{ lessons.length }} 课</span>
      </div>
      <section v-if="current" class="recommendation panel">
        <span class="chip">{{ passedCount === 0 ? '从这里开始' : placement ? '根据测验与进度推荐' : '下一课' }}</span>
        <h2>第 {{ lessonNumber(current) }} 课 · {{ current.title }}</h2>
        <p>{{ unitOf(current).name }} · 新键 {{ keysLabel(current) }}</p>
        <button class="button" type="button" @click="start">开始课程<kbd>空格</kbd></button>
      </section>
      <section v-else class="recommendation panel">
        <span class="chip">全部完成</span>
        <h2>25 课都通过了</h2>
        <p>回到任意一课冲击 3 星，或去冒险里试试身手。</p>
      </section>
    </div>
    <div class="training-progress">
      <span>已点亮 <strong>{{ learned.size }}</strong> 个键</span>
    </div>
  </div>

  <div id="course-list" class="curriculum-layout">
    <div class="course-groups">
      <section v-for="unit in units" :key="unit.id" class="course-unit panel">
        <input :id="`unit-${unit.id}`" class="unit-toggle" type="checkbox" :checked="unit.id === openUnit" />
        <label class="unit-heading" :for="`unit-${unit.id}`">
          <h3>{{ unit.name }}</h3>
          <span class="unit-status">
            {{ unit.lessons.length }} 课
            <svg v-if="unit.lessons.every((l) => states.get(l.id) === 'locked')" class="icon" viewBox="0 0 24 24" aria-hidden="true">
              <use href="#i-lock" />
            </svg>
            <svg class="icon unit-toggle-icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-arrow" /></svg>
          </span>
        </label>
        <div class="unit-content">
          <template v-for="lesson in unit.lessons" :key="lesson.id">
            <div v-if="states.get(lesson.id) === 'locked'" class="course-row">
              <span class="course-number">{{ pad(lessonNumber(lesson)) }}</span>
              <span class="course-name">{{ lesson.title }}</span>
              <span class="new-keys">{{ keysLabel(lesson) }}</span>
              <span class="course-state">
                <svg class="icon" viewBox="0 0 24 24" aria-label="未解锁"><use href="#i-lock" /></svg>
              </span>
            </div>
            <RouterLink
              v-else
              class="course-row"
              :class="{ selected: states.get(lesson.id) === 'current' }"
              :to="`/teaching/${lesson.id}`"
            >
              <span class="course-number">{{ pad(lessonNumber(lesson)) }}</span>
              <span class="course-name">{{ lesson.title }}</span>
              <span class="new-keys">{{ keysLabel(lesson) }}</span>
              <span class="course-state">
                <StarStrip v-if="states.get(lesson.id) === 'passed'" :stars="stars(lesson.id)" />
                <span v-else>下一课</span>
              </span>
            </RouterLink>
          </template>
        </div>
      </section>
    </div>
    <div class="training-sidebar">
      <section id="placement-test" class="placement-panel panel">
        <h2><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-hint" /></svg>定级测验</h2>
        <p>{{ placement ? '上次测验成绩。打得准的课已计为通过。' : '用 1 分钟测出各单元准确率，已经会的课直接计为通过。' }}</p>
        <div v-if="placement" class="placement-score">
          <div><strong>{{ placement.wpm ?? 0 }}</strong><span>WPM</span></div>
          <div><strong>{{ Math.floor(placement.accuracy ?? 0) }}%</strong><span>准确率</span></div>
        </div>
        <div class="placement-actions">
          <RouterLink class="button secondary" to="/teaching/placement">{{ placement ? '重新测验' : '开始测验' }}</RouterLink>
          <a v-if="!placement" class="text-link" href="#course-list">跳过测验</a>
        </div>
      </section>
      <aside class="keyboard-map-panel panel">
        <h3>已学键盘图</h3>
        <p>已点亮 {{ learned.size }} 个键</p>
        <ScreenKeyboard :learned="learned" legend />
        <p class="keyboard-map-note">完成课程，点亮对应键位。课程星级只看准确率。</p>
      </aside>
    </div>
  </div>
</template>
