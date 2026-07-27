const VALUES = [
  {
    label: "Rooted in Scripture",
    copy: "Every title begins and ends with the Word — exposition first, application second.",
  },
  {
    label: "Written for real life",
    copy: "Books that bridge Sunday morning and Monday morning. No fluff, no vague spirituality.",
  },
  {
    label: "Read in two formats",
    copy: "Paperback posted from the UK, or an ebook in your inbox within minutes.",
  },
  {
    label: "Measured in lives",
    copy: "We count success in believers strengthened, not in units shipped.",
  },
];

export function ValuesBand() {
  return (
    <section className="border-b border-line bg-ink-850">
      <div className="container-page">
        <ul className="grid divide-y divide-line sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4">
          {VALUES.map((value, i) => (
            <li
              key={value.label}
              className={[
                "py-8 lg:py-10",
                i > 0 ? "sm:border-l sm:border-line sm:pl-7 lg:pl-8" : "",
                i === 2 ? "sm:border-l-0 sm:pl-0 lg:border-l lg:pl-8" : "",
                i < 3 ? "sm:pr-7 lg:pr-8" : "",
                i === 2 || i === 3 ? "sm:border-t sm:border-line lg:border-t-0" : "",
              ].join(" ")}
            >
              <h3 className="font-sans text-[0.9375rem] font-semibold text-[#f4f5f8]">
                {value.label}
              </h3>
              <p className="mt-2 max-w-[26ch] text-[0.875rem] leading-relaxed text-fg-muted">
                {value.copy}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
