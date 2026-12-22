import { useEffect } from "react"
import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import Lenis from "lenis"
import StringTune from "@fiddle-digital/string-tune/core"
import { StringImpulse, StringMagnetic } from "@fiddle-digital/string-tune/cursor"
import { StringProgress } from "@fiddle-digital/string-tune/scroll"
import { splashAll } from "./paintings"

gsap.registerPlugin(ScrollTrigger)

let stringTuneRunning = false

function startStringTune() {
  if (stringTuneRunning) return
  stringTuneRunning = true
  const tune = StringTune.getInstance()
  // Lenis owns scrolling. StringTune only reads the position.
  tune.scrollDesktopMode = "default"
  tune.scrollMobileMode = "default"
  tune.use(StringMagnetic)
  tune.use(StringImpulse)
  tune.use(StringProgress)
  // DevTools stay out of the production bundle
  const token = import.meta.env.VITE_STRINGTUNE_DEVTOOL_TOKEN
  if (import.meta.env.DEV && token && new URLSearchParams(location.search).has("devtools")) {
    void import("@fiddle-digital/string-tune/devtools").then(() => {
      tune.accessDevtoolToken = token
    })
  }
  tune.start(60)
}

/** Scrolling, the nav's tone, headings arriving, and ripples from taps. */
export function useSite() {
  useEffect(() => {
    // One clock: GSAP's ticker drives Lenis, then the paintings
    const lenis = new Lenis({ lerp: 0.11, anchors: true, autoRaf: false })
    lenis.on("scroll", ScrollTrigger.update)
    const scroll = (time: number) => lenis.raf(time * 1000)
    gsap.ticker.add(scroll)
    gsap.ticker.lagSmoothing(0)
    startStringTune()

    const nav = document.getElementById("nav")!
    const toned = [...document.querySelectorAll<HTMLElement>("[data-tone]")]
    const tone = () => {
      const under = toned.find((t) => {
        const b = t.getBoundingClientRect()
        return b.top <= 40 && b.bottom > 40
      })
      if (under) nav.dataset.glass = under.dataset.tone!
    }
    lenis.on("scroll", tone)
    tone()

    const mm = gsap.matchMedia()
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.utils.toArray<HTMLElement>("[data-rise]").forEach((el) =>
        gsap.from(el, {
          opacity: 0,
          y: 24,
          filter: "blur(8px)",
          duration: 1,
          ease: "expo.out",
          clearProps: "opacity,transform,filter",
          scrollTrigger: { trigger: el, start: "top 88%", once: true },
        })
      )
      if (scrollY < 40)
        gsap.from("[data-intro]", {
          opacity: 0,
          y: 24,
          duration: 1.2,
          ease: "expo.out",
          stagger: 0.1,
          delay: 0.15,
          clearProps: "opacity,transform",
        })
    })

    const splash = (e: MouseEvent) => {
      if (e.detail) splashAll(e.clientX, e.clientY)
    }
    window.addEventListener("click", splash)
    void document.fonts.ready.then(() => ScrollTrigger.refresh())

    return () => {
      window.removeEventListener("click", splash)
      mm.revert()
      gsap.ticker.remove(scroll)
      lenis.destroy()
    }
  }, [])
}
