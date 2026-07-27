export function AuthHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="mb-8">
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="mt-3 font-serif text-[2rem] leading-tight font-medium text-[#f4f5f8]">
        {title}
      </h1>
      {description && (
        <p className="mt-3 text-[0.9375rem] leading-relaxed text-fg-muted">{description}</p>
      )}
    </div>
  );
}

export function AuthDivider({ label = "or" }: { label?: string }) {
  return (
    <div className="my-6 flex items-center gap-4">
      <span className="h-px flex-1 bg-line" />
      <span className="text-[0.6875rem] tracking-[0.14em] text-fg-subtle uppercase">
        {label}
      </span>
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}
