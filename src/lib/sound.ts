import { getState } from "./store"

let ctx: AudioContext | null = null

/** Browsers only allow audio after a touch, so the context starts on first use. */
function audio() {
  if (!getState().sound) return null
  ctx ??= new AudioContext()
  if (ctx.state === "suspended") void ctx.resume()
  return ctx
}

function note(freq: number, at: number, length: number, gain: number, slide = 1) {
  const a = audio()
  if (!a) return
  const t = a.currentTime + at
  const osc = a.createOscillator()
  const amp = a.createGain()
  osc.type = "sine"
  osc.frequency.setValueAtTime(freq, t)
  osc.frequency.exponentialRampToValueAtTime(freq * slide, t + length)
  amp.gain.setValueAtTime(0, t)
  amp.gain.linearRampToValueAtTime(gain, t + 0.004)
  amp.gain.exponentialRampToValueAtTime(0.0001, t + length)
  osc.connect(amp).connect(a.destination)
  osc.start(t)
  osc.stop(t + length + 0.02)
}

/** A fingernail on acetate */
function tock(at = 0, gain = 0.16, pitch = 1) {
  note(1450 * pitch, at, 0.05, gain, 0.45)
  note(320 * pitch, at, 0.08, gain * 0.9, 0.7)
}

export const sound = {
  key: (pitch = 1) => tock(0, 0.09, pitch),
  tap() {
    tock()
    note(659, 0.07, 0.22, 0.05)
    note(988, 0.15, 0.34, 0.05)
  },
  double() {
    tock()
    tock(0.1)
    note(1318, 0.2, 0.18, 0.045)
  },
  hold() {
    tock()
    note(660, 0.05, 0.4, 0.06, 0.5)
  },
}

export function buzz(pattern: number | number[]) {
  if (getState().sound) navigator.vibrate?.(pattern)
}
