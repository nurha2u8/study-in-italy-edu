import type { ReactNode } from "react";

export interface LegalSection {
  id: string;
  title: string;
  body: ReactNode;
}

/** Shared reading layout for legal pages: last-updated line, "On this page" list, readable measure. */
export function LegalDocument({ updated, sections }: { updated: ReactNode; sections: LegalSection[] }) {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 pt-8 sm:px-6 sm:pt-10 lg:px-8">
      <p className="text-sm text-[var(--muted-foreground)]">{updated}</p>
      <div className="mt-6 grid gap-8 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-12">
        <nav aria-label="On this page" className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.08em] text-[var(--muted-foreground)]">On this page</p>
          <ol className="space-y-0.5 border-l border-[var(--border-subtle)]">
            {sections.map((s) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  className="-ml-px flex min-h-10 items-center border-l-2 border-transparent pl-3 text-sm text-[var(--muted-foreground)] hover:border-[var(--primary)] hover:text-[var(--foreground)]"
                >
                  {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <article className="min-w-0 max-w-[68ch] space-y-10 text-base leading-relaxed text-[var(--foreground)] [&_a]:font-semibold [&_a]:text-[var(--primary-text)] [&_a]:underline [&_a]:underline-offset-4">
          {sections.map((s) => (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-heading`} className="scroll-mt-28 space-y-3">
              <h2 id={`${s.id}-heading`} className="font-display text-xl font-extrabold tracking-[-0.01em] text-[var(--foreground)] sm:text-2xl">
                {s.title}
              </h2>
              {s.body}
            </section>
          ))}
        </article>
      </div>
    </div>
  );
}
