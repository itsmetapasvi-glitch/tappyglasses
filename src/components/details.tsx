const ROWS = [
  ["Touch strip", "Runs along the arm. Feels a tap through hair, gloves and rain."],
  ["Camera", "Sits at the corner of your eye and sees what you see."],
  ["Speakers", "Aimed at your ears and quiet to everyone else."],
  ["Microphones", "Pick your voice out of a busy street."],
  ["Brain", "Small questions stay on the glasses. Big ones go through your phone."],
  ["Battery", "One cell in each arm, so they balance on your nose."],
]

export function Details() {
  return (
    <section id="details" data-tone="light" className="details">
      <div className="shell details-grid">
        <h2 className="type-display" data-rise>
          Everything you need, nothing you’d notice.
        </h2>
        <dl className="details-list">
          {ROWS.map(([name, body]) => (
            <div key={name} className="details-row">
              <dt className="type-strong">{name}</dt>
              <dd className="type-body text-soft">{body}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
