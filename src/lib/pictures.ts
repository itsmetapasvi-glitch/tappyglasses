import type { Picture } from "./painting"

const art = (name: string, still: Picture["still"] = [2, 2, 3, 3]): Picture => ({ src: `/art/${name}`, still })

const CASE: Picture["still"] = [-1, 0.43, 0.57, 2]
const WINDOW: Picture["still"] = [0.32, 0.67, 0.68, 2]

export const STORY = [art("table", [0.35, 0.66, 2, 2]), art("lake")]
export const LIGHT = [art("light-off", WINDOW), art("light-on", WINDOW)]
export const CASES = [art("case-silver", CASE), art("case-gold", CASE), art("case-rose", CASE), art("case-black", CASE)]
export const ENDING = [art("lake")]
