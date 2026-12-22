import { Fragment } from "react"

/* Words light up from a scroll value that StringTune writes on the section.
   The words and the spaces between them are ours, so no line break can swallow a space. */
export function LitText({ text }: { text: string }) {
  const words = text.split(" ")
  return (
    <>
      {words.map((word, i) => (
        <Fragment key={i}>
          <span className="lit" style={{ "--i": i / words.length } as React.CSSProperties}>
            {word}
          </span>{" "}
        </Fragment>
      ))}
    </>
  )
}
