import { useCallback } from "react"
import gsap from "gsap"
import type { Painting } from "@/lib/painting"
import { narrow, reduced } from "@/lib/paintings"
import { ENDING } from "@/lib/pictures"
import { buzz, sound } from "@/lib/sound"
import { LETTERS } from "./logo"
import { PaintingView } from "./painting"

const PITCH = [0.75, 0.9, 1, 1.12, 1.33]
const LINKS = [["#gestures", "Gestures"], ["#details", "Details"], ["#questions", "Questions"], ["#top", "Back to top"]]

/** The lake once more. Every letter is a key. */
export function Footer() {
  const ready = useCallback((p: Painting) => {
    p.moving = !reduced()
    const frame = () => void Object.assign(p.view, p.fit({ x: narrow() ? 0.62 : 0.5, y: 0.6, w: p.widest * 0.94 }))
    gsap.ticker.add(frame)
    return () => gsap.ticker.remove(frame)
  }, [])
  const play = (i: number) => {
    sound.key(PITCH[i])
    buzz(8)
  }
  return (
    <footer data-tone="dark" className="footer" string="progress" string-id="footer" string-exit-vp="bottom">
      <PaintingView pictures={ENDING} alt="The lake at night with one empty boat." onReady={ready} />
      <div className="shell footer-inner">
        <svg viewBox="-6 0 588 214" className="footer-mark" aria-hidden>
          {LETTERS.map((l, i) => (
            <g key={i} className="footer-letter" onPointerDown={() => play(i)}>
              <rect x={l.x - 8} y="0" width={l.w + 8} height="214" fill="transparent" />
              <g fill="none" stroke="currentColor" strokeWidth="24" strokeLinecap="round" strokeLinejoin="round">
                {l.d.map((d) => (
                  <path key={d} d={d} />
                ))}
              </g>
            </g>
          ))}
        </svg>
      </div>
      <div className="shell footer-row type-caption">
        <p>Tappy is a concept. Prices and details are placeholders.</p>
        <ul className="flex flex-wrap gap-x-6">
          {LINKS.map(([href, label]) => (
            <li key={href}>
              <a href={href} className="footer-link">
                {label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  )
}
