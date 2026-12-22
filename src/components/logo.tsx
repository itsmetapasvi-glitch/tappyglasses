/* The two p bowls are the lenses. One stroke weight throughout. */
export const LETTERS = [
  { id: "t", d: ["M26 14V110a40 40 0 0 0 40 40h4", "M6 59H66"], x: 0, w: 82 },
  { id: "a", d: ["M187.5 59V150", "M142 59a45.5 45.5 0 1 0 .01 0Z"], x: 86, w: 114 },
  { id: "p", d: ["M226 59V200", "M271.5 59a45.5 45.5 0 1 0 .01 0Z"], x: 214, w: 116, lens: 271.5 },
  { id: "p", d: ["M355 59V200", "M400.5 59a45.5 45.5 0 1 0 .01 0Z"], x: 343, w: 116, lens: 400.5 },
  { id: "y", d: ["M484 59V104a43 43 0 0 0 86 0V59", "M570 100V156a43 43 0 0 1-43 43h-22"], x: 472, w: 110 },
]

export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="-6 2 588 210" className={className} role="img" aria-label="Tappy">
      {LETTERS.map((l, i) => (
        <g key={i} fill="none" stroke="currentColor" strokeWidth="24" strokeLinecap="round" strokeLinejoin="round">
          {l.d.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
      ))}
    </svg>
  )
}
