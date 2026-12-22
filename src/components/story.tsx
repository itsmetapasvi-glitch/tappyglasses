import { useCallback, useEffect, useRef, useState } from "react"
import { Plus, Volume2 } from "lucide-react"
import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { Button, buttonVariants } from "@/components/ui/button"
import { listen, perform } from "@/lib/gestures"
import type { Painting, View } from "@/lib/painting"
import { narrow, reduced } from "@/lib/paintings"
import { STORY } from "@/lib/pictures"
import { sound } from "@/lib/sound"
import { useStore, type Gesture } from "@/lib/store"
import { Glass } from "./glass"
import { PaintingView } from "./painting"

const STRIP = { u: 0.7675, v: 0.7375 }

const KEYS: { id: Gesture; label: string; title: string; body: string }[] = [
  {
    id: "tap",
    label: "Tap",
    title: "Listening",
    body: "Ask out loud. Only you hear the answer.",
  },
  {
    id: "double",
    label: "Tap tap",
    title: "Photo taken",
    body: "Whatever you were looking at, already saved.",
  },
  {
    id: "hold",
    label: "Hold",
    title: "Asleep",
    body: "Camera and microphones are off until you tap again.",
  },
]

/* u and v are where each thing sits in the painting. */
const THINGS = [
  {
    id: "moon",
    name: "The moon",
    u: 0.381,
    v: 0.175,
    ask: "When does the moon set?",
    answer: "At 5:52. You have time for the boat.",
  },
  {
    id: "house",
    name: "The tea house",
    u: 0.266,
    v: 0.505,
    ask: "What’s that up on the hill?",
    answer: "A tea house. It’s open until eleven.",
  },
  {
    id: "flower",
    name: "The flowers",
    u: 0.566,
    v: 0.315,
    ask: "What are these flowers?",
    answer: "Wisteria. They smell strongest after dark.",
  },
  {
    id: "boat",
    name: "The boat",
    u: 0.6375,
    v: 0.705,
    ask: "Can I take that boat out?",
    answer: "Yes. Ask for the oars at the tea house.",
  },
]

const mix = (a: View, b: View, t: number): View => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
  w: a.w + (b.w - a.w) * t,
})

export function Story() {
  const painting = useRef<Painting | null>(null)
  const stage = useRef<HTMLDivElement>(null)
  const gestures = useRef<HTMLElement>(null)
  const ask = useRef<HTMLElement>(null)
  const markers = useRef<HTMLDivElement>(null)
  const topShade = useRef<HTMLDivElement>(null)
  const pan = useRef({ x: 0, y: 0 })
  const [picked, setPicked] = useState<number | null>(null)
  const gesture = useStore((s) => s.gesture)
  const beat = useStore((s) => s.beat)
  const now = KEYS.find((k) => k.id === gesture)
  const thing = picked === null ? null : THINGS[picked]
  const canSpeak = "speechSynthesis" in window

  /* Scroll moves one painting through three scenes:
     the glasses on the table, close on the arm, then the view with them on. */
  const direct = useCallback((p: Painting) => {
    painting.current = p
    const still = reduced()
    p.moving = !still
    p.pair(0, 1)
    const near = { t: 0 }
    const worn = { t: 0 }
    const drift = { x: 0, y: 0 }
    const follow = (key: { t: number }, el: HTMLElement) =>
      ScrollTrigger.create({
        trigger: el,
        start: still ? "top 50%" : "top bottom",
        end: "top top",
        onUpdate: (s) =>
          (key.t = still ? 1 : gsap.parseEase("power1.inOut")(s.progress)),
        onLeaveBack: () => (key.t = 0),
        onLeave: () => (key.t = 1),
        onEnter: () => still && (key.t = 1),
      })
    const triggers = [
      follow(near, gestures.current!),
      follow(worn, ask.current!),
    ]

    const frame = () => {
      const small = narrow()
      const table = p.fit(
        small ? { x: 0.645, y: 0.5, w: 0.47 } : { x: 0.56, y: 0.5, w: p.widest }
      )
      const arm = p.fit(
        small
          ? { x: 0.775, y: 0.6, w: 0.22 }
          : { x: 0.65, y: 0.75, w: Math.min(0.48, p.widest) }
      )
      const lake = p.fit({
        x: (small ? 0.4 : 0.5) + pan.current.x,
        y: 0.5 + pan.current.y,
        w: p.widest * (small ? 1 : 0.985),
      })
      const v = mix(mix(table, arm, near.t), lake, worn.t)
      p.view.x = v.x + drift.x * v.w
      p.view.y = v.y + drift.y * v.w
      p.view.w = v.w
      p.state.blend = Math.min(1, Math.max(0, (worn.t - 0.35) / 0.5))
      const shown = worn.t > 0.97
      markers.current!.toggleAttribute("data-on", shown)
      topShade.current!.style.opacity = String(near.t * (1 - worn.t))
      if (!shown) return
      const { clientWidth: width, clientHeight: height } = markers.current!
      for (const el of markers.current!
        .children as HTMLCollectionOf<HTMLElement>) {
        const { u, v } = THINGS[Number(el.dataset.thing)]
        const at = p.locate(u, v)
        el.style.transform = `translate3d(${at.x}px, ${at.y}px, 0)`
        el.toggleAttribute("data-low", at.y > height * 0.5)
        // Answers open towards the side with room
        if (el.dataset.answer !== undefined)
          el.dataset.answer = small
            ? "below"
            : at.x > width - 440
              ? "left"
              : "right"
      }
    }
    gsap.ticker.add(frame)

    // The scene leans a touch with the pointer
    const lean = (e: PointerEvent) => {
      if (still || e.pointerType !== "mouse") return
      gsap.to(drift, {
        x: (e.clientX / innerWidth - 0.5) * 0.012,
        y: (e.clientY / innerHeight - 0.5) * 0.008,
        duration: 1.4,
        ease: "power3.out",
        overwrite: true,
      })
    }
    window.addEventListener("pointermove", lean, { passive: true })
    return () => {
      painting.current = null
      gsap.ticker.remove(frame)
      window.removeEventListener("pointermove", lean)
      triggers.forEach((t) => t.kill())
      gsap.killTweensOf(drift)
    }
  }, [])

  useEffect(() => listen(gestures.current!), [])

  /* The strip answers every gesture. */
  useEffect(() => {
    const p = painting.current
    if (!gesture || !p) return
    const at = p.locate(STRIP.u, STRIP.v)
    const box = stage.current!.getBoundingClientRect()
    p.splash(box.left + at.x, box.top + at.y, gesture === "double" ? 1.1 : 0.8)
    gsap.killTweensOf(p.state, "glow,dim")
    if (gesture === "hold") {
      gsap.to(p.state, { glow: 0, dim: 0.8, duration: 0.9, ease: "power2.out" })
      return
    }
    gsap.to(p.state, { dim: 0, duration: 0.5, ease: "power2.out" })
    gsap.fromTo(
      p.state,
      { glow: 1.25 },
      { glow: gesture === "tap" ? 0.5 : 0, duration: 1.4, ease: "power2.out" }
    )
  }, [gesture, beat])

  const pick = (i: number) => {
    sound.key(0.85 + i * 0.12)
    if (canSpeak) speechSynthesis.cancel()
    setPicked(i)
    const small = narrow()
    gsap.to(pan.current, {
      x: small ? THINGS[i].u - 0.4 : 0,
      y: 0,
      duration: reduced() ? 0 : 1.3,
      ease: "power3.inOut",
    })
  }
  const speak = (text: string) => {
    speechSynthesis.cancel()
    speechSynthesis.speak(new SpeechSynthesisUtterance(text))
  }

  return (
    <div className="story">
      <div className="story-track">
        <div ref={stage} className="story-stage">
          <PaintingView
            pictures={STORY}
            alt="A painted lake at night under a full moon. Silver Tappy glasses rest on a wooden table in front of it."
            eager
            onReady={direct}
          />
          <div className="story-shade" aria-hidden />
          <div ref={topShade} className="story-shade-top" aria-hidden />
        </div>
      </div>

      <section id="top" data-tone="dark" className="chapter hero">
        <div className="shell hero-copy">
          <h1 className="type-hero" data-intro>
            Tap your glasses.
            <br />
            Ask anything.
          </h1>
          <p className="type-lead hero-lead" data-intro>
            Tappy sees what you see, hears what you ask, and answers in your
            ear.
          </p>
          <div className="hero-actions" data-intro>
            <div
              className="magnet"
              string="magnetic"
              string-strength="0.22"
              string-radius="110"
            >
              <a href="#reserve" className={buttonVariants({ size: "large" })}>
                Reserve a pair
              </a>
            </div>
            <a href="#gestures" className="text-link type-body">
              See how it works
            </a>
          </div>
        </div>
      </section>

      <section
        id="gestures"
        ref={gestures}
        data-tone="dark"
        className="chapter gestures"
      >
        <div className="pin">
          <div className="shell gestures-grid">
            <h2 className="type-display" data-rise>
              Three moves.
              <br />
              Nothing to learn.
            </h2>
            <div className="gestures-row">
              <Glass
                tone="dark"
                className="keys"
                role="group"
                aria-label="Try a gesture"
              >
                {KEYS.map((k) => (
                  <button
                    key={k.id}
                    type="button"
                    className="key press type-body"
                    data-active={gesture === k.id || undefined}
                    onClick={() => perform(k.id)}
                  >
                    {k.label}
                  </button>
                ))}
              </Glass>
              <div className="readout" aria-live="polite">
                <div key={beat} className="arrive">
                  <p className="type-title">
                    {now ? now.title : "Go on, tap it"}
                  </p>
                  <p className="type-body text-soft">
                    {now
                      ? now.body
                      : "Anywhere on the picture, or use the keys."}
                  </p>
                </div>
              </div>
            </div>
          </div>
          {gesture === "double" && (
            <figure key={beat} className="snap" aria-hidden>
              <img
                src="/art/lake-small.webp"
                alt=""
                width="1200"
                height="675"
              />
            </figure>
          )}
        </div>
      </section>

      <section id="ask" ref={ask} data-tone="dark" className="chapter ask">
        <div className="pin">
          <div ref={markers} className="markers">
            {THINGS.map((t, i) => (
              <div key={t.id} className="marker" data-thing={i} aria-hidden>
                <button
                  type="button"
                  tabIndex={-1}
                  className="marker-button"
                  data-active={picked === i || undefined}
                  onClick={() => pick(i)}
                >
                  <span className="marker-dot">
                    <Plus size={16} strokeWidth={2.25} />
                  </span>
                </button>
              </div>
            ))}
            {thing && (
              <div
                key={thing.id}
                className="marker"
                data-thing={picked}
                data-answer=""
              >
                <div className="answer arrive" aria-live="polite">
                  <Glass className="bubble">
                    <p className="type-answer">{thing.answer}</p>
                    {canSpeak && (
                      <Button
                        variant="quiet"
                        size="icon"
                        aria-label="Hear the answer"
                        onClick={() => speak(thing.answer)}
                      >
                        <Volume2 size={18} strokeWidth={1.75} />
                      </Button>
                    )}
                  </Glass>
                </div>
              </div>
            )}
          </div>
          <div className="shell ask-copy">
            <h2 className="type-display" data-rise>
              Now you’re wearing them.
            </h2>
            <div
              className="questions-row"
              role="group"
              aria-label="Ask about something you can see"
            >
              {THINGS.map((t, i) => (
                <button
                  key={t.id}
                  type="button"
                  className="question press type-body"
                  aria-pressed={picked === i}
                  onClick={() => pick(i)}
                >
                  {t.ask}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
