import { useCallback, useEffect, useRef } from "react"
import gsap from "gsap"
import type { Painting } from "@/lib/painting"
import { narrow, reduced } from "@/lib/paintings"
import { LIGHT } from "@/lib/pictures"
import { buzz, sound } from "@/lib/sound"
import { setState, useStore } from "@/lib/store"
import { Glass } from "./glass"
import { LitText } from "./lit-text"
import { PaintingView } from "./painting"

const DIM = 0.34

export function Light() {
  const on = useStore((s) => s.camera)
  const painting = useRef<Painting | null>(null)

  const ready = useCallback((p: Painting) => {
    painting.current = p
    p.moving = !reduced()
    p.state.dim = DIM
    const frame = () => void Object.assign(p.view, p.fit(narrow() ? { x: 0.5, y: 0.6, w: 0.42 } : { x: 0.5, y: 0.7, w: p.widest * 0.9 }))
    gsap.ticker.add(frame)
    return () => {
      painting.current = null
      gsap.ticker.remove(frame)
    }
  }, [])

  useEffect(() => {
    const p = painting.current
    if (!p) return
    p.show(on ? 1 : 0, reduced() ? 0 : 0.35)
    gsap.to(p.state, { dim: on ? 0 : DIM, duration: reduced() ? 0 : 0.9, ease: "power2.out", overwrite: "auto" })
  }, [on])

  const flip = () => {
    sound.key(on ? 0.7 : 1.2)
    buzz(12)
    setState({ camera: !on })
  }

  return (
    <section id="privacy" data-tone="dark" className="light" string="progress" string-id="privacy">
      <div className="shell light-copy">
        <h2 className="promise">
          <LitText text="If the camera is on, the light is on. They share one wire, so no app, update or person can switch one without the other." />
        </h2>
      </div>
      <div className="light-stage">
        <PaintingView
          pictures={LIGHT}
          active={on ? 1 : 0}
          alt={`Tappy glasses on a table by an open window at night. The light beside the camera is ${on ? "on" : "off"}.`}
          onReady={ready}
        />
        <Glass tone="dark" className="switch-dock">
          <button type="button" role="switch" aria-checked={on} aria-label="Camera" className="switch" onClick={flip}>
            <span className="switch-track">
              <span className="switch-knob" />
            </span>
            <span className="type-body" aria-hidden>
              {on ? "Camera on. Everyone can tell." : "Camera off"}
            </span>
          </button>
        </Glass>
      </div>
    </section>
  )
}
