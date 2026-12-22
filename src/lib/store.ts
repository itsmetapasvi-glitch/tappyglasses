import { useSyncExternalStore } from "react"
import type { FinishId, LensId } from "./finishes"

export type Gesture = "tap" | "double" | "hold"

type State = {
  finish: FinishId
  lens: LensId
  sound: boolean
  gesture: Gesture | null
  /** Goes up on every gesture, so repeats still register */
  beat: number
  camera: boolean
}

let state: State = { finish: "silver", lens: "clear", sound: true, gesture: null, beat: 0, camera: false }
const listeners = new Set<() => void>()

export const getState = () => state

export function setState(patch: Partial<State>) {
  state = { ...state, ...patch }
  listeners.forEach((l) => l())
}

function subscribe(fn: () => void) {
  listeners.add(fn)
  return () => void listeners.delete(fn)
}

export function useStore<T>(pick: (s: State) => T) {
  return useSyncExternalStore(subscribe, () => pick(state))
}
