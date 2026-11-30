// Free practice: one entry per mode, built fresh for every play from the adventure content.

import { buildLesson, type LessonDef, type Phase } from '../game/modes/keys'
import type { Progress } from '../progress/progress'
import { worlds, type AdventureLevel } from './adventure'
import words from './course-words.json'
import type { Mode } from './types'

export interface PracticeMode {
  mode: Mode
  name: string
  /** Section the mode comes from, and its screen theme. */
  section: string
  theme: string
  card: string
  stage: string
  description: string
  goal: string
}

export const practiceModes: PracticeMode[] = [
  { mode: 'keys', name: '键位练习', section: '教学', theme: '', card: 'teaching-mode', stage: 'training-stage', description: '选择键区，练习准确率与指法。', goal: '选择键区后开始' },
  { mode: 'words', name: '单词', section: '植物世界', theme: 'plant', card: 'plant-mode', stage: 'plant-stage', description: '逐词输入，训练拼写准确率。', goal: '打完 30 个单词' },
  { mode: 'defense', name: '植物防御', section: '植物世界', theme: 'plant', card: 'plant-mode', stage: 'plant-stage', description: '输入单词抵御进攻，守住植物。', goal: '守住三波进攻' },
  { mode: 'spell', name: '咒语对决', section: '魔法世界', theme: 'magic', card: 'magic-mode', stage: 'magic-stage', description: '整句输入施法，全对触发暴击。', goal: '击败训练傀儡' },
  { mode: 'passage', name: '短文', section: '赛车世界', theme: 'racing', card: 'race-mode', stage: 'race-stage', description: '限时输入，挑战速度与准确率。', goal: '在时限内打完短文' },
  { mode: 'race', name: '赛车追逐', section: '赛车世界', theme: 'racing', card: 'race-mode', stage: 'race-stage', description: '打字驱动赛车，争夺第一名。', goal: '冲过终点' },
]

export const practiceId = (mode: Mode) => `practice-${mode}`

/** Key zones for key practice, following the course units. */
export const keyZones = [
  { id: 'home', name: '基准行', lesson: { keys: 'asdfghjkl;', review: true }, known: 'asdfghjkl;' },
  { id: 'top', name: '上排', lesson: { keys: 'qwertyuiop', review: true }, known: 'asdfghjkl;qwertyuiop' },
  { id: 'bottom', name: '下排', lesson: { keys: 'zxcvbnm,./', review: true }, known: 'abcdefghijklmnopqrstuvwxyz,./;' },
  { id: 'shift', name: '大写与 Shift', lesson: { keys: '', shift: true }, known: 'abcdefghijklmnopqrstuvwxyz,./;' },
  { id: 'digits', name: '数字', lesson: { keys: '1234567890' }, known: 'abcdefghijklmnopqrstuvwxyz,./;' },
] as const

export function keyZonePhases(zoneId: string): Phase[] {
  const zone = keyZones.find((z) => z.id === zoneId) ?? keyZones[0]
  // A fresh id per play reseeds the generator, so each practice run gets new text.
  const lesson: LessonDef = { id: `practice-${zone.id}-${Math.random()}`, title: zone.name, ...zone.lesson }
  return buildLesson(lesson, [...zone.known], words)
}

const shuffle = <T>(items: readonly T[]): T[] => [...items].sort(() => Math.random() - 0.5)
const pickOne = <T>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)]
const levelsOf = (mode: Mode) => worlds.flatMap((w) => w.levels).filter((l) => l.mode === mode)

/** The player's best speed in this practice mode, so races and passages scale with them. */
function bestWpm(progress: Progress, mode: Mode): number {
  return progress.levels[practiceId(mode)]?.best.wpm ?? 20
}

const NO_STARS: AdventureLevel['stars'] = [[], [], []]

/** A playable level for one practice run. Practice keeps personal bests but awards no stars. */
export function practiceLevel(mode: Mode, progress: Progress, zone = 'home'): AdventureLevel {
  const base = { id: practiceId(mode), mode, title: practiceModes.find((m) => m.mode === mode)!.name, goal: '', skills: [], stars: NO_STARS }
  switch (mode) {
    case 'keys':
      return { ...base, title: `键位练习 · ${keyZones.find((z) => z.id === zone)?.name}`, params: { zone } }
    case 'words':
      return { ...base, params: { pools: ['short', 'medium', 'long'], count: 30 } }
    case 'defense':
      return { ...base, params: { waves: [6, 8, 10], walkSeconds: 20, spawnSeconds: 2.4, pools: ['medium', 'long'], toughShare: 0.25 } }
    case 'spell':
      return { ...base, params: { enemy: '训练傀儡', enemyHp: 120, pace: 15, spells: shuffle(levelsOf('spell').flatMap((l) => l.params.spells as string[])) } }
    case 'passage': {
      const text = pickOne(levelsOf('passage').map((l) => l.params.text as string))
      return { ...base, params: { text, targetWpm: Math.max(15, bestWpm(progress, 'passage')) } }
    }
    case 'race': {
      const text = pickOne(levelsOf('race').map((l) => l.params.text as string))
      const best = bestWpm(progress, 'race')
      return { ...base, params: { text, ai: [Math.max(6, best - 8), Math.max(8, best - 2), best + 4] } }
    }
  }
}
