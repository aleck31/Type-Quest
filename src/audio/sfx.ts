// Short synthesized sound effects (no audio files), gated by the player's sound settings.

import { watchEffect } from 'vue'
import { useProgress } from '../progress/useProgress'

export type Sound = 'key' | 'miss' | 'word' | 'hit' | 'crit' | 'hurt' | 'win' | 'lose'

interface Note {
  /** Seconds after the sound starts. */
  at: number
  freq: number
  dur: number
  type: OscillatorType
  gain: number
}

const n = (at: number, freq: number, dur: number, type: OscillatorType, gain: number): Note => ({ at, freq, dur, type, gain })

const SOUNDS: Record<Sound, Note[]> = {
  key: [n(0, 1400, 0.03, 'triangle', 0.05)],
  miss: [n(0, 170, 0.12, 'square', 0.07)],
  word: [n(0, 880, 0.07, 'triangle', 0.09), n(0.06, 1320, 0.09, 'triangle', 0.08)],
  hit: [n(0, 520, 0.06, 'square', 0.07), n(0.04, 260, 0.1, 'triangle', 0.08)],
  crit: [n(0, 660, 0.07, 'triangle', 0.1), n(0.06, 990, 0.07, 'triangle', 0.1), n(0.12, 1320, 0.14, 'triangle', 0.1)],
  hurt: [n(0, 220, 0.12, 'sawtooth', 0.07), n(0.1, 150, 0.18, 'sawtooth', 0.06)],
  win: [n(0, 523, 0.12, 'triangle', 0.1), n(0.12, 659, 0.12, 'triangle', 0.1), n(0.24, 784, 0.12, 'triangle', 0.1), n(0.36, 1047, 0.3, 'triangle', 0.11)],
  lose: [n(0, 392, 0.18, 'triangle', 0.09), n(0.18, 311, 0.18, 'triangle', 0.09), n(0.36, 247, 0.35, 'triangle', 0.09)],
}

let ctx: AudioContext | undefined
let enabled = true
let volume = 0.7

/** Follows the player's sound settings; call once at startup. */
export function installSound(): void {
  const { progress } = useProgress()
  watchEffect(() => {
    enabled = progress.value.settings.sound
    volume = (progress.value.settings.volume ?? 70) / 100
  })
}

export function play(sound: Sound): void {
  if (!enabled || volume === 0) return
  // Browsers only allow audio after a user gesture; every call here follows a keystroke or click.
  ctx ??= new AudioContext()
  const start = ctx.currentTime
  for (const note of SOUNDS[sound]) {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = note.type
    osc.frequency.value = note.freq
    const t = start + note.at
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(note.gain * volume, t + 0.005)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + note.dur)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + note.dur + 0.02)
  }
}
