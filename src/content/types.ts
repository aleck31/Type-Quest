import type { StarRules } from '../game/stars'

export type Mode = 'keys' | 'words' | 'defense' | 'passage' | 'race' | 'spell'

/** One playable unit: a teaching lesson or an adventure level. IDs are stable once published. */
export interface LevelDef {
  id: string
  mode: Mode
  title: string
  params: Record<string, unknown>
  stars: StarRules
}

export interface WorldDef {
  id: string
  name: string
  levels: LevelDef[]
}
