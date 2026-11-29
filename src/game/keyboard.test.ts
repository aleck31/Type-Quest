import { describe, expect, it } from 'vitest'
import { KEYS, ShiftTracker, charFromEvent, directionFrom, fingerName, keyForChar, shiftSideFor } from './keyboard'

describe('keyForChar', () => {
  it('maps home-row anchors to the index fingers', () => {
    expect(keyForChar('f')?.key).toMatchObject({ code: 'KeyF', hand: 'left', finger: 'index' })
    expect(keyForChar('j')?.key).toMatchObject({ code: 'KeyJ', hand: 'right', finger: 'index' })
  })

  it('marks capitals and symbols as needing Shift on the same physical key', () => {
    expect(keyForChar('A')).toMatchObject({ shift: true, key: { code: 'KeyA', finger: 'pinky' } })
    expect(keyForChar('?')).toMatchObject({ shift: true, key: { code: 'Slash', hand: 'right' } })
    expect(keyForChar('5')).toMatchObject({ shift: false, key: { hand: 'left', finger: 'index' } })
    expect(keyForChar('6')).toMatchObject({ shift: false, key: { hand: 'right', finger: 'index' } })
  })

  it('assigns Space to a thumb', () => {
    expect(keyForChar(' ')?.key.finger).toBe('thumb')
  })

  it('covers every letter exactly once', () => {
    const letters = KEYS.filter((k) => /^[a-z]$/.test(k.base)).map((k) => k.base)
    expect(letters.sort().join('')).toBe('abcdefghijklmnopqrstuvwxyz')
  })
})

describe('shiftSideFor', () => {
  it('uses the opposite hand', () => {
    expect(shiftSideFor(keyForChar('F')!.key)).toBe('right')
    expect(shiftSideFor(keyForChar('J')!.key)).toBe('left')
  })
})

describe('charFromEvent', () => {
  it('reads the physical key, ignoring the OS layout', () => {
    expect(charFromEvent({ code: 'KeyA', key: 'ф', shiftKey: false })).toBe('a')
    expect(charFromEvent({ code: 'KeyA', key: 'Ф', shiftKey: true })).toBe('A')
    expect(charFromEvent({ code: 'Digit1', key: '!', shiftKey: true })).toBe('!')
  })

  it('ignores shortcuts and keys that type nothing', () => {
    expect(charFromEvent({ code: 'KeyC', key: 'c', shiftKey: false, ctrlKey: true })).toBeNull()
    expect(charFromEvent({ code: 'ShiftLeft', key: 'Shift', shiftKey: true })).toBeNull()
    expect(charFromEvent({ code: 'Escape', key: 'Escape', shiftKey: false })).toBeNull()
  })

  it('falls back to the key value for synthetic events without a code', () => {
    expect(charFromEvent({ key: 'x', shiftKey: false })).toBe('x')
  })
})

describe('ShiftTracker', () => {
  it('reports which side is held', () => {
    const t = new ShiftTracker()
    t.handle({ code: 'ShiftRight', type: 'keydown' })
    expect(t.isHeld('right')).toBe(true)
    expect(t.isHeld('left')).toBe(false)
    t.handle({ code: 'ShiftRight', type: 'keyup' })
    expect(t.isHeld('right')).toBe(false)
  })
})

describe('directionFrom', () => {
  it('describes where the target is relative to the key pressed', () => {
    expect(directionFrom('a', 's')).toBe('右边')
    expect(directionFrom('l', 'k')).toBe('左边')
    expect(directionFrom('d', 'e')).toBe('上方')
    expect(directionFrom('a', 'p')).toBe('右上方')
    expect(directionFrom('s', 's')).toBeUndefined()
  })
})

describe('fingerName', () => {
  it('names the hand and finger', () => {
    expect(fingerName(keyForChar('s')!.key)).toBe('左手无名指')
    expect(fingerName(keyForChar(';')!.key)).toBe('右手小指')
    expect(fingerName(keyForChar(' ')!.key)).toBe('拇指')
  })
})
