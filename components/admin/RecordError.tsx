"use client";
export default function RecordError({ reset }: { reset: () => void }) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-line bg-white p-6 text-fg"
    >
      <p>Records could not be loaded. Check your session and try again.</p>
      <button type="button" className="mt-3 underline" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
