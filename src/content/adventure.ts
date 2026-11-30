import { seededRandom } from '../game/modes/keys'
import type { WordEntry } from '../game/modes/words'
import { worldUnlocked, levelStates, type LevelState } from '../game/progression'
import type { Condition, StarRules } from '../game/stars'
import type { Progress } from '../progress/progress'
import data from './adventure.json'
import plantWords from './plant-words.json'
import type { LevelDef, Mode, WorldDef } from './types'

export interface AdventureLevel extends LevelDef {
  goal: string
  skills: string[]
}

export interface AdventureWorld extends WorldDef {
  /** Screen theme class from the prototype: plant, magic or racing. */
  theme: string
  modesLabel: string
  summary: string
  levels: AdventureLevel[]
}

export const worlds = data.worlds as unknown as AdventureWorld[]

export const MODE_NAMES: Record<Mode, string> = {
  keys: '键位练习',
  words: '单词',
  defense: '植物防御',
  spell: '咒语对决',
  passage: '限时短文',
  race: '赛车追逐',
}

export function worldById(id: string): AdventureWorld | undefined {
  return worlds.find((w) => w.id === id)
}

export function levelNumber(world: AdventureWorld, level: AdventureLevel): number {
  return world.levels.indexOf(level) + 1
}

export function isBoss(level: AdventureLevel): boolean {
  return level.params.boss === true
}

export interface WorldStatus {
  unlocked: boolean
  states: LevelState[]
  passed: number
  stars: number
}

export function worldStatus(world: AdventureWorld, progress: Progress): WorldStatus {
  const index = worlds.indexOf(world)
  const unlocked = worldUnlocked(worlds, index, progress)
  const states = levelStates(
    world.levels.map((l) => l.id),
    progress,
  ).map((s) => (unlocked ? s : 'locked'))
  const records = world.levels.map((l) => progress.levels[l.id])
  return {
    unlocked,
    states,
    passed: records.filter((r) => (r?.stars ?? 0) >= 1).length,
    stars: records.reduce((sum, r) => sum + (r?.stars ?? 0), 0),
  }
}

/** The level "继续" leads to: the first open, unpassed level in world order, else the last level. */
export function currentLevel(progress: Progress): { world: AdventureWorld; level: AdventureLevel } {
  for (const world of worlds) {
    const { states } = worldStatus(world, progress)
    const i = states.indexOf('current')
    if (i >= 0) return { world, level: world.levels[i] }
  }
  const world = worlds.at(-1)!
  return { world, level: world.levels.at(-1)! }
}

type PoolName = keyof typeof plantWords

/** Words for a word or defense level, drawn without repeats from its pools; the same for every play of a level seed. */
export function wordsFor(pools: readonly string[], count: number, seed: string): WordEntry[] {
  const all = pools.flatMap((p) => plantWords[p as PoolName] ?? [])
  const rand = seededRandom(seed)
  const bag = [...all]
  const out: WordEntry[] = []
  while (out.length < count) {
    if (bag.length === 0) bag.push(...all)
    out.push(bag.splice(Math.floor(rand() * bag.length), 1)[0])
  }
  return out
}

/** Endless word supply for defense: shuffled pools, preferring words whose first letter is not already on the field. */
export function wordPicker(pools: readonly string[], rand: () => number = Math.random): (avoid: Set<string>) => string {
  const all = pools.flatMap((p) => plantWords[p as PoolName] ?? []).map((e) => e.w)
  let bag: string[] = []
  return (avoid) => {
    if (bag.length === 0) bag = [...all].sort(() => rand() - 0.5)
    const i = bag.findIndex((w) => !avoid.has(w[0]))
    return bag.splice(i >= 0 ? i : 0, 1)[0]
  }
}

/** What finishing the level means, in the words of its mode. */
function completionText(level: AdventureLevel): string {
  const p = level.params
  switch (level.mode) {
    case 'words':
      return `打完 ${p.count} 个单词`
    case 'defense':
      return `守住全部 ${(p.waves as number[]).length} 波`
    case 'spell':
      return `击败${p.enemy}`
    case 'passage':
      return '在时限内打完短文'
    default:
      return '完成'
  }
}

function conditionText(level: AdventureLevel, c: Condition): string {
  switch (c.metric) {
    case 'completed':
      return completionText(level)
    case 'accuracy':
      return `准确率 ≥ ${c.min}%`
    case 'wpm':
      return `速度 ≥ ${c.min} WPM`
    case 'hpPercent':
      if (level.mode === 'defense') return c.min === 100 ? '植物不掉血' : `植物血量 ≥ ${c.min}%`
      return `剩余血量 ≥ ${c.min}%`
    case 'mistakes':
      return c.max === 0 ? '全程零错误' : `按错不超过 ${c.max} 次`
    case 'rank':
      return c.max === 1 ? '获得第 1 名' : `进入前 ${c.max} 名`
  }
}

/** One line per star, naming only what that star adds over the previous one. */
export function starTexts(level: AdventureLevel): [string, string, string] {
  const rules = level.stars as StarRules
  const seen = new Set<string>()
  return rules.map((conditions) => {
    const added = conditions.filter((c) => !seen.has(JSON.stringify(c)))
    for (const c of conditions) seen.add(JSON.stringify(c))
    // Finishing goes without saying once a star has other conditions.
    const shown = added.filter((c) => c.metric !== 'completed' || conditions.length === 1)
    return (shown.length ? shown : added).map((c) => conditionText(level, c)).join('，')
  }) as [string, string, string]
}
