// US QWERTY physical layout with the standard touch-typing finger assignment.
// Keys are identified by KeyboardEvent.code so detection does not depend on the OS layout, Caps Lock or IME.

export type Hand = 'left' | 'right'
export type Finger = 'pinky' | 'ring' | 'middle' | 'index' | 'thumb'
export type Row = 'number' | 'top' | 'home' | 'bottom' | 'space'

export interface PhysicalKey {
  code: string
  base: string
  shifted: string
  hand: Hand
  finger: Finger
  row: Row
}

type KeySpec = [code: string, base: string, shifted: string, hand: Hand, finger: Finger]

const ROWS: Record<Row, KeySpec[]> = {
  number: [
    ['Backquote', '`', '~', 'left', 'pinky'],
    ['Digit1', '1', '!', 'left', 'pinky'],
    ['Digit2', '2', '@', 'left', 'ring'],
    ['Digit3', '3', '#', 'left', 'middle'],
    ['Digit4', '4', '$', 'left', 'index'],
    ['Digit5', '5', '%', 'left', 'index'],
    ['Digit6', '6', '^', 'right', 'index'],
    ['Digit7', '7', '&', 'right', 'index'],
    ['Digit8', '8', '*', 'right', 'middle'],
    ['Digit9', '9', '(', 'right', 'ring'],
    ['Digit0', '0', ')', 'right', 'pinky'],
    ['Minus', '-', '_', 'right', 'pinky'],
    ['Equal', '=', '+', 'right', 'pinky'],
  ],
  top: [
    ['KeyQ', 'q', 'Q', 'left', 'pinky'],
    ['KeyW', 'w', 'W', 'left', 'ring'],
    ['KeyE', 'e', 'E', 'left', 'middle'],
    ['KeyR', 'r', 'R', 'left', 'index'],
    ['KeyT', 't', 'T', 'left', 'index'],
    ['KeyY', 'y', 'Y', 'right', 'index'],
    ['KeyU', 'u', 'U', 'right', 'index'],
    ['KeyI', 'i', 'I', 'right', 'middle'],
    ['KeyO', 'o', 'O', 'right', 'ring'],
    ['KeyP', 'p', 'P', 'right', 'pinky'],
    ['BracketLeft', '[', '{', 'right', 'pinky'],
    ['BracketRight', ']', '}', 'right', 'pinky'],
    ['Backslash', '\\', '|', 'right', 'pinky'],
  ],
  home: [
    ['KeyA', 'a', 'A', 'left', 'pinky'],
    ['KeyS', 's', 'S', 'left', 'ring'],
    ['KeyD', 'd', 'D', 'left', 'middle'],
    ['KeyF', 'f', 'F', 'left', 'index'],
    ['KeyG', 'g', 'G', 'left', 'index'],
    ['KeyH', 'h', 'H', 'right', 'index'],
    ['KeyJ', 'j', 'J', 'right', 'index'],
    ['KeyK', 'k', 'K', 'right', 'middle'],
    ['KeyL', 'l', 'L', 'right', 'ring'],
    ['Semicolon', ';', ':', 'right', 'pinky'],
    ['Quote', "'", '"', 'right', 'pinky'],
  ],
  bottom: [
    ['KeyZ', 'z', 'Z', 'left', 'pinky'],
    ['KeyX', 'x', 'X', 'left', 'ring'],
    ['KeyC', 'c', 'C', 'left', 'middle'],
    ['KeyV', 'v', 'V', 'left', 'index'],
    ['KeyB', 'b', 'B', 'left', 'index'],
    ['KeyN', 'n', 'N', 'right', 'index'],
    ['KeyM', 'm', 'M', 'right', 'index'],
    ['Comma', ',', '<', 'right', 'middle'],
    ['Period', '.', '>', 'right', 'ring'],
    ['Slash', '/', '?', 'right', 'pinky'],
  ],
  // Either thumb may press Space; it is listed under the right hand only for a stable ordering.
  space: [['Space', ' ', ' ', 'right', 'thumb']],
}

export const KEYS: readonly PhysicalKey[] = (Object.keys(ROWS) as Row[]).flatMap((row) =>
  ROWS[row].map(([code, base, shifted, hand, finger]) => ({ code, base, shifted, hand, finger, row })),
)

const byCode = new Map(KEYS.map((k) => [k.code, k]))
const byChar = new Map<string, { key: PhysicalKey; shift: boolean }>()
for (const key of KEYS) {
  byChar.set(key.base, { key, shift: false })
  if (key.shifted !== key.base) byChar.set(key.shifted, { key, shift: true })
}

/** The physical key that produces `char`, and whether Shift is needed. */
export function keyForChar(char: string): { key: PhysicalKey; shift: boolean } | undefined {
  return byChar.get(char)
}

/** The Shift key a touch typist uses for `key`: the one on the opposite hand. */
export function shiftSideFor(key: PhysicalKey): Hand {
  return key.hand === 'left' ? 'right' : 'left'
}

export interface KeyInput {
  code?: string
  key: string
  shiftKey: boolean
  ctrlKey?: boolean
  metaKey?: boolean
  altKey?: boolean
}

/**
 * The character a key event types, or null if it types none (modifiers, shortcuts, navigation keys).
 * Uses the physical key position when `code` is known; falls back to `key` for synthetic events
 * such as those forwarded from a touch soft keyboard.
 */
export function charFromEvent(e: KeyInput): string | null {
  if (e.ctrlKey || e.metaKey || e.altKey) return null
  const key = e.code ? byCode.get(e.code) : undefined
  if (key) return e.shiftKey ? key.shifted : key.base
  return e.key.length === 1 ? e.key : null
}

/** Tracks which Shift key is held, since a letter's keydown does not say which side is pressed. */
export class ShiftTracker {
  private held = new Set<Hand>()

  handle(e: { code?: string; type: 'keydown' | 'keyup' }): void {
    const side = e.code === 'ShiftLeft' ? 'left' : e.code === 'ShiftRight' ? 'right' : null
    if (!side) return
    if (e.type === 'keydown') this.held.add(side)
    else this.held.delete(side)
  }

  isHeld(side: Hand): boolean {
    return this.held.has(side)
  }

  reset(): void {
    this.held.clear()
  }
}

const ROW_ORDER: Row[] = ['number', 'top', 'home', 'bottom', 'space']

/** Where `target` sits relative to `from` on the keyboard, in Chinese, e.g. "右边" or "左上方". */
export function directionFrom(from: string, target: string): string | undefined {
  const a = keyForChar(from)?.key
  const b = keyForChar(target)?.key
  if (!a || !b || a.code === b.code) return undefined
  const rowDelta = ROW_ORDER.indexOf(b.row) - ROW_ORDER.indexOf(a.row)
  const colA = ROWS[a.row].findIndex(([code]) => code === a.code)
  const colB = ROWS[b.row].findIndex(([code]) => code === b.code)
  const horizontal = rowDelta === 0 ? (colB > colA ? '右' : '左') : colB > colA + 1 ? '右' : colB < colA - 1 ? '左' : ''
  const vertical = rowDelta < 0 ? '上' : rowDelta > 0 ? '下' : ''
  return vertical ? `${horizontal}${vertical}方` : `${horizontal}边`
}

const FINGER_NAMES: Record<Finger, string> = { pinky: '小指', ring: '无名指', middle: '中指', index: '食指', thumb: '拇指' }

/** "左手无名指", or "拇指" for Space. */
export function fingerName(key: PhysicalKey): string {
  if (key.finger === 'thumb') return '拇指'
  return `${key.hand === 'left' ? '左手' : '右手'}${FINGER_NAMES[key.finger]}`
}
