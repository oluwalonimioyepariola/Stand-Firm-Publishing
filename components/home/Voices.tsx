const VOICES = [
  {
    quote:
      "The Double-Minded Man completely changed how I make decisions. Every believer needs this book.",
    name: "Sarah O.",
    place: "London",
  },
  {
    quote:
      "Mephibosheth opened my eyes to a grace I never fully understood. Andrew writes with real depth and clarity.",
    name: "James K.",
    place: "Manchester",
  },
  {
    quote:
      "Stand Firm! Like Hezekiah gave me exactly what I needed during a season of spiritual warfare.",
    name: "Grace M.",
    place: "Birmingham",
  },
];

export function Voices() {
  return (
    <section className="section-tight border-b border-line">
      <div className="container-page">
        <p className="eyebrow-muted">From readers</p>
        <ul className="mt-8 grid gap-10 md:grid-cols-3 md:gap-8 lg:gap-12">
          {VOICES.map((voice) => (
            <li key={voice.name} className="border-t border-line pt-7">
              <blockquote>
                <p className="font-serif text-[1.0625rem] leading-[1.6] text-[#e3e6ee] md:text-[1.125rem]">
                  &ldquo;{voice.quote}&rdquo;
                </p>
                <footer className="mt-5 text-[0.75rem] tracking-[0.12em] text-fg-subtle uppercase">
                  {voice.name} · {voice.place}
                </footer>
              </blockquote>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
