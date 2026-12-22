import { useEffect, useRef } from "react"
import { cn } from "cn"
import { Painting, type Picture } from "@/lib/painting"
import { paintings } from "@/lib/paintings"

type Props = {
  pictures: Picture[]
  /** Which picture shows when WebGL is missing */
  active?: number
  alt: string
  eager?: boolean
  className?: string
  /** Runs once the canvas is live. Return a clean-up. */
  onReady?: (p: Painting) => (() => void) | void
}

/** Plain images first, then a living canvas on top of them once it can draw. */
export function PaintingView({ pictures, active = 0, alt, eager, className, onReady }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const start = useRef(onReady)

  useEffect(() => {
    let p: Painting
    try {
      p = new Painting(canvas.current!, pictures, [...box.current!.querySelectorAll("img")])
    } catch {
      return
    }
    paintings.add(p)
    const clean = start.current?.(p)
    return () => {
      clean?.()
      paintings.delete(p)
      p.destroy()
    }
  }, [pictures])

  return (
    <div ref={box} className={cn("painting", className)} role="img" aria-label={alt}>
      {pictures.map((p, i) => (
        <img
          key={p.src}
          src={`${p.src}.webp`}
          srcSet={`${p.src}-small.webp 1200w, ${p.src}.webp 2000w`}
          sizes="(max-width: 767px) 200vw, 112vw"
          alt=""
          width="2000"
          height="1125"
          loading={eager ? "eager" : "lazy"}
          fetchPriority={eager && i === 0 ? "high" : undefined}
          data-on={i === active || undefined}
        />
      ))}
      <canvas ref={canvas} aria-hidden />
    </div>
  )
}
