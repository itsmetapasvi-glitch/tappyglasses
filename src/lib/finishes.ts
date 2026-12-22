export type FinishId = "silver" | "gold" | "rose" | "black"
export type LensId = "clear" | "sun"

/** Order matches the paintings on the reserve page. */
export const FINISHES: { id: FinishId; name: string; chip: string }[] = [
  { id: "silver", name: "Silver", chip: "linear-gradient(140deg, #f4f5f8, #a3a7b2)" },
  { id: "gold", name: "Gold", chip: "linear-gradient(140deg, #f6dd9a, #b8892f)" },
  { id: "rose", name: "Rose gold", chip: "linear-gradient(140deg, #f3cdbb, #b97a66)" },
  { id: "black", name: "Black", chip: "linear-gradient(140deg, #5b5d66, #17181d)" },
]

export const finish = (id: FinishId) => FINISHES.find((f) => f.id === id)!
