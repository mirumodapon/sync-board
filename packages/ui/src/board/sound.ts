import type { SoundKind } from '@sync-board/core'
import { signal } from '@preact/signals'

let ctx: AudioContext | null = null
export const audioUnlocked = signal(false)

/** Must run inside a user gesture (browsers block audio until then). */
export function unlockAudio() {
  try {
    ctx ??= new AudioContext()
    void ctx.resume().then(() => (audioUnlocked.value = ctx?.state === 'running'))
  } catch {
    // no Web Audio: stay silent
  }
}

export type { SoundKind }

/** Synthesised sounds: no audio files to download or license. */
export function play(kind: SoundKind, volume = 0.8) {
  if (!ctx || ctx.state !== 'running' || volume <= 0) return
  const t = ctx.currentTime
  const gain = ctx.createGain()
  gain.connect(ctx.destination)
  const tone = (type: OscillatorType, freq: number, start: number, dur: number, level: number) => {
    const osc = ctx!.createOscillator()
    osc.type = type
    osc.frequency.value = freq
    const g = ctx!.createGain()
    g.gain.setValueAtTime(0, t + start)
    g.gain.linearRampToValueAtTime(level * volume, t + start + 0.01)
    g.gain.setValueAtTime(level * volume, t + start + dur - 0.05)
    g.gain.linearRampToValueAtTime(0, t + start + dur)
    osc.connect(g).connect(gain)
    osc.start(t + start)
    osc.stop(t + start + dur)
  }
  if (kind === 'buzzer') {
    tone('square', 220, 0, 1.4, 0.25)
    tone('sawtooth', 330, 0, 1.4, 0.15)
  } else if (kind === 'horn') {
    // Shot clock: three short, higher blasts, clearly unlike the long game-clock buzzer.
    for (const start of [0, 0.3, 0.6]) {
      tone('square', 520, start, 0.22, 0.22)
      tone('sawtooth', 780, start, 0.22, 0.12)
    }
  } else if (kind === 'beep') {
    tone('sine', 880, 0, 0.15, 0.4)
  } else {
    tone('sine', 660, 0, 0.25, 0.35)
    tone('sine', 880, 0.25, 0.4, 0.35)
  }
}
