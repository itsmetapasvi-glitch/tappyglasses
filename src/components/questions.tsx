import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"

const QA = [
  ["Do they work with my prescription?", "Yes. Any optician can fit lenses to the frame, or send us your prescription when we write to you."],
  ["What works without a phone?", "Taps, photos and short questions. Longer ones wait until your phone is nearby."],
  ["How do they charge?", "The case charges them. Fold them in, close the lid, and they’re ready in the morning."],
  ["Who can hear the answers?", "You. The speakers point at your ears, and the volume drops in quiet rooms."],
  ["Can other people tell I’m wearing them?", "When it matters, yes. The light beside the camera comes on whenever the camera does."],
]

export function Questions() {
  return (
    <section id="questions" data-tone="light" className="questions">
      <div className="shell questions-grid">
        <h2 className="type-display" data-rise>Fair questions.</h2>
        <Accordion>
          {QA.map(([q, a]) => (
            <AccordionItem key={q} value={q}>
              <AccordionTrigger>{q}</AccordionTrigger>
              <AccordionContent>{a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  )
}
