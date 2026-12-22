import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from "react"
import gsap from "gsap"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { FINISHES, finish as findFinish, type LensId } from "@/lib/finishes"
import type { Painting } from "@/lib/painting"
import { narrow, reduced } from "@/lib/paintings"
import { CASES } from "@/lib/pictures"
import { sound } from "@/lib/sound"
import { setState, useStore } from "@/lib/store"
import { FinishSelector } from "./finish-selector"
import { Glass } from "./glass"
import { PaintingView } from "./painting"

const LENSES: { id: LensId; name: string; extra: number }[] = [
  { id: "clear", name: "Clear", extra: 0 },
  { id: "sun", name: "Sun", extra: 40 },
]
const BASE = 349

/** Connect this to your own list. For now it only pretends to send. */
async function reserve(order: { email: string; finish: string; lens: string }) {
  await new Promise((r) => setTimeout(r, 500))
  return order
}

export function Build() {
  const finish = useStore((s) => s.finish)
  const index = FINISHES.findIndex((f) => f.id === finish)
  const painting = useRef<Painting | null>(null)
  const lens = useStore((s) => s.lens)
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle")
  const [error, setError] = useState("")
  const [email, setEmail] = useState("")
  const id = useId()
  const total = BASE + LENSES.find((l) => l.id === lens)!.extra

  const ready = useCallback((p: Painting) => {
    painting.current = p
    p.moving = !reduced()
    const frame = () => void Object.assign(p.view, p.fit(narrow() ? { x: 0.28, y: 0.68, w: 0.47 } : { x: 0.4, y: 0.6, w: p.widest }))
    gsap.ticker.add(frame)
    return () => {
      painting.current = null
      gsap.ticker.remove(frame)
    }
  }, [])
  useEffect(() => painting.current?.show(index, reduced() ? 0 : 0.6), [index])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError("Enter an email like name@example.com")
      document.getElementById(id)?.focus()
      return
    }
    setError("")
    setStatus("sending")
    await reserve({ email, finish, lens })
    sound.tap()
    setStatus("done")
  }

  return (
    <section id="reserve" data-tone="dark" className="build">
      <PaintingView
        pictures={CASES}
        active={index}
        alt={`Tappy glasses in ${findFinish(finish).name.toLowerCase()}, in their open case by the lake.`}
        onReady={ready}
      />
      <div className="shell build-grid">
        <h2 className="type-display build-title" data-rise>
          Pick your metal.
        </h2>
        <Glass panel className="build-panel">
          <FinishSelector />
          <fieldset className="min-w-0">
            <legend className="type-strong mb-2">Lenses</legend>
            <div className="lens-row">
              {LENSES.map((l) => (
                <label key={l.id} className="lens press type-body">
                  <input
                    type="radio"
                    name={`${id}-lens`}
                    checked={lens === l.id}
                    onChange={() => {
                      sound.key(l.id === "sun" ? 0.8 : 1)
                      setState({ lens: l.id })
                    }}
                    className="sr-only"
                  />
                  {l.name}
                  <span className="type-caption">{l.extra ? `+$${l.extra}` : "Included"}</span>
                </label>
              ))}
            </div>
          </fieldset>
          {status === "done" ? (
            <div role="status" className="build-done">
              <p className="type-title">Yours, in {findFinish(finish).name.toLowerCase()}.</p>
              <p className="type-body mt-1">We’ll write to {email} when it’s ready. Nothing to pay today.</p>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="grid gap-3">
              <div className="flex items-baseline justify-between">
                <label htmlFor={id} className="type-strong">
                  Email
                </label>
                <p className="type-title tabular-nums">${total}</p>
              </div>
              <Input
                id={id}
                type="email"
                autoComplete="email"
                inputMode="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (error) setError("")
                }}
                aria-invalid={!!error || undefined}
                aria-describedby={error ? `${id}-error` : undefined}
              />
              {error && (
                <p id={`${id}-error`} className="type-caption text-destructive">
                  {error}
                </p>
              )}
              <Button type="submit" disabled={status === "sending"} className="w-full">
                {status === "sending" ? "Reserving…" : "Reserve a pair"}
              </Button>
            </form>
          )}
        </Glass>
      </div>
    </section>
  )
}
