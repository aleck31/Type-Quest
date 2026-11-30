import { describe, expect, it } from 'vitest'
import { DefenseGame, type DefenseParams } from './defense'

function setup(params: Partial<DefenseParams> = {}, words = ['sun', 'sky', 'leaf', 'rain']) {
  let t = 0
  let i = 0
  const game = new DefenseGame(
    { waves: [2], walkSeconds: 10, spawnSeconds: 1, toughShare: 0, ...params },
    () => words[i++ % words.length],
    () => t,
    () => 0,
  )
  const advance = (ms: number) => {
    for (let step = 0; step < ms; step += 100) {
      t += 100
      game.update()
    }
  }
  return { game, advance }
}

describe('DefenseGame', () => {
  it('locks the nearest zombie by first letter and defeats it when the word is typed', () => {
    const { game, advance } = setup()
    advance(2300)
    expect(game.zombies.map((z) => game.wordOf(z))).toEqual(['sun', 'sky'])
    expect(game.press('s')).toBe('correct')
    expect(game.locked && game.wordOf(game.locked)).toBe('sun')
    for (const c of 'un') game.press(c)
    expect(game.defeated).toBe(1)
    expect(game.zombies).toHaveLength(1)
  })

  it('counts a key that starts no word as a mistake', () => {
    const { game, advance } = setup()
    advance(1300)
    expect(game.press('q')).toBe('wrong')
    expect(game.stats.mistakes).toBe(1)
    expect(game.locked).toBeUndefined()
  })

  it('wins with full health once every wave is cleared', () => {
    const { game, advance } = setup({ waves: [1, 1] })
    advance(1300)
    for (const c of 'sun') game.press(c)
    advance(4000)
    for (const c of 'sky') game.press(c)
    advance(1200)
    expect(game.finished).toBe(true)
    expect(game.result()).toMatchObject({ completed: 1, hpPercent: 100 })
  })

  it('loses garden health for each zombie that gets through and ends at zero', () => {
    const { game, advance } = setup({ waves: [5], spawnSeconds: 0.1 })
    advance(1300)
    advance(11000)
    expect(game.finished).toBe(true)
    expect(game.result()).toMatchObject({ completed: 0, hpPercent: 0 })
  })

  it('needs two words for a tough zombie', () => {
    const { game, advance } = setup({ waves: [1], toughShare: 1 })
    advance(1300)
    for (const c of 'sun') game.press(c)
    expect(game.defeated).toBe(0)
    expect(game.locked && game.wordOf(game.locked)).toBe('sky')
    for (const c of 'sky') game.press(c)
    expect(game.defeated).toBe(1)
  })
})
