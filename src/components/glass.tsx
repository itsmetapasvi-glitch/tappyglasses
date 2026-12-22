import { useEffect, useRef, type ComponentProps } from "react"
import { cn } from "cn"

type GlassProps = ComponentProps<"div"> & {
  panel?: boolean
  tone?: "light" | "dark"
}

/** Liquid Glass Kit surface. Refracts what is behind it in Chromium. */
export function Glass({ panel, tone = "light", className, ...props }: GlassProps) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => window.AurelGlass.mount(ref.current!), [])
  return (
    <div
      ref={ref}
      data-ui=""
      data-glass={tone}
      className={cn("aurel-glass", panel && "aurel-glass--panel", className)}
      {...props}
    />
  )
}
