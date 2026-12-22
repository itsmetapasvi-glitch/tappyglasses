import { buzz, sound } from "./sound"
import { getState, setState, type Gesture } from "./store"

const HOLD_MS = 480
const DOUBLE_MS = 260
const SLOP = 10

/** Turns a gesture into sound, vibration and a state change. */
export function perform(gesture: Gesture) {
  sound[gesture]()
  buzz(gesture === "double" ? [12, 60, 12] : gesture === "hold" ? 40 : 12)
  setState({ gesture, beat: getState().beat + 1 })
}

/** Reads taps, double taps and holds made on an element. Scrolling still works. */
export function listen(el: HTMLElement) {
  let start: { x: number; y: number; id: number } | null = null
  let held = false
  let holdTimer = 0
  let tapTimer = 0

  const down = (e: PointerEvent) => {
    if (e.button !== 0 || (e.target as Element).closest("a,button,[data-ui]")) return
    start = { x: e.clientX, y: e.clientY, id: e.pointerId }
    held = false
    holdTimer = window.setTimeout(() => {
      held = true
      perform("hold")
    }, HOLD_MS)
  }
  const cancel = () => {
    clearTimeout(holdTimer)
    start = null
  }
  const move = (e: PointerEvent) => {
    if (start?.id === e.pointerId && Math.hypot(e.clientX - start.x, e.clientY - start.y) > SLOP) cancel()
  }
  const up = (e: PointerEvent) => {
    if (start?.id !== e.pointerId) return
    cancel()
    if (held) return
    if (tapTimer) {
      clearTimeout(tapTimer)
      tapTimer = 0
      perform("double")
    } else
      tapTimer = window.setTimeout(() => {
        tapTimer = 0
        perform("tap")
      }, DOUBLE_MS)
  }

  el.addEventListener("pointerdown", down)
  el.addEventListener("pointermove", move, { passive: true })
  el.addEventListener("pointerup", up)
  el.addEventListener("pointercancel", cancel)
  return () => {
    clearTimeout(holdTimer)
    clearTimeout(tapTimer)
    el.removeEventListener("pointerdown", down)
    el.removeEventListener("pointermove", move)
    el.removeEventListener("pointerup", up)
    el.removeEventListener("pointercancel", cancel)
  }
}
