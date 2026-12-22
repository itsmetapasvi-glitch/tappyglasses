import type { Painting } from "./painting"

/** Every painting on the page, so one tap can ripple through whichever is on screen. */
export const paintings = new Set<Painting>()

export const splashAll = (x: number, y: number, power = 1) => paintings.forEach((p) => p.splash(x, y, power))

export const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches
export const narrow = () => window.innerWidth < 768
