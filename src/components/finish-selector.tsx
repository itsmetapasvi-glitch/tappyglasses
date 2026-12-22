/* Structure adapted from 21st.dev "Animated Color Selector" by @starc007:
   native radios, so arrow keys and form behaviour come for free. */
import { useId } from "react"
import { FINISHES, finish } from "@/lib/finishes"
import { sound } from "@/lib/sound"
import { setState, useStore } from "@/lib/store"

export function FinishSelector() {
  const picked = useStore((s) => s.finish)
  const name = useId()
  return (
    <fieldset className="min-w-0">
      <legend className="type-strong mb-2">Frame: {finish(picked).name}</legend>
      <div className="-ml-1 flex items-center gap-1">
        {FINISHES.map((f, i) => (
          <label key={f.id} className="swatch press">
            <input
              type="radio"
              name={name}
              value={f.id}
              checked={f.id === picked}
              onChange={() => {
                sound.key(0.8 + i * 0.12)
                setState({ finish: f.id })
              }}
              aria-label={f.name}
              className="sr-only"
            />
            <span aria-hidden className="swatch-chip" style={{ backgroundImage: f.chip }} />
          </label>
        ))}
      </div>
    </fieldset>
  )
}
