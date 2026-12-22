import { Volume2, VolumeX } from "lucide-react"
import { Button, buttonVariants } from "@/components/ui/button"
import { sound } from "@/lib/sound"
import { setState, useStore } from "@/lib/store"
import { Glass } from "./glass"
import { Logo } from "./logo"

const LINKS = [
  ["#gestures", "Gestures"],
  ["#ask", "Ask"],
  ["#details", "Details"],
  ["#privacy", "Privacy"],
]

export function Nav() {
  const on = useStore((s) => s.sound)
  return (
    <header className="nav">
      <Glass id="nav" tone="dark" className="nav-bar">
        <a href="#top" aria-label="Tappy, back to top" className="nav-logo press">
          <Logo className="h-[22px] w-auto translate-y-[3px]" />
        </a>
        <nav aria-label="Sections" className="hidden md:block">
          <ul className="flex">
            {LINKS.map(([href, label]) => (
              <li key={href}>
                <a href={href} className="nav-link type-caption">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-1">
          <Button
            variant="quiet"
            size="icon"
            aria-pressed={on}
            aria-label="Sound and vibration"
            title={on ? "Turn sound off" : "Turn sound on"}
            onClick={() => {
              setState({ sound: !on })
              sound.key(1.2)
            }}
          >
            {on ? <Volume2 size={18} strokeWidth={1.75} /> : <VolumeX size={18} strokeWidth={1.75} />}
          </Button>
          <a href="#reserve" className={buttonVariants({ size: "nav" })}>
            Reserve
          </a>
        </div>
      </Glass>
    </header>
  )
}
