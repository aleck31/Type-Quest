import { describe, expect, it } from 'vitest'
import { SpellDuel, type SpellParams } from './spell'

function setup(params: Partial<SpellParams> = {}) {
  let t = 0
  const duel = new SpellDuel({ enemy: '稻草人', enemyHp: 100, pace: 12, spells: ['open the door', 'call the rain'], ...params }, () => t)
  return { duel, advance: (ms: number) => ((t += ms), duel.update()) }
}

const cast = (duel: SpellDuel) => {
  for (const c of duel.track.text) duel.press(c)
}

describe('SpellDuel', () => {
  it('wins in three clean critical casts', () => {
    const { duel } = setup()
    cast(duel)
    expect(duel.lastCast).toMatchObject({ crit: true, damage: 38 })
    cast(duel)
    cast(duel)
    expect(duel.finished).toBe(true)
    expect(duel.result()).toMatchObject({ completed: 1, hpPercent: 100, mistakes: 0 })
  })

  it('weakens a spell by the number of mistyped characters', () => {
    const { duel } = setup()
    duel.press('x')
    duel.press('o')
    duel.press('x')
    for (const c of duel.track.text.slice(1)) duel.press(c)
    expect(duel.lastCast).toMatchObject({ crit: false, damage: 18 })
  })

  it('lets the opponent attack when the round runs out, and loses at zero health', () => {
    const { duel, advance } = setup()
    advance(duel.roundMs)
    expect(duel.playerHp).toBe(66)
    expect(duel.round).toBe(1)
    advance(duel.roundMs)
    advance(duel.roundMs)
    expect(duel.finished).toBe(true)
    expect(duel.result()).toMatchObject({ completed: 0, hpPercent: 0 })
  })

  it('gives the round time for the spell at the level pace', () => {
    const { duel } = setup({ pace: 12, spells: ['Freeze, Shadow Wolf! Freeze, Shadow Wolf!'] })
    expect(duel.roundMs).toBe(41000)
  })
})
