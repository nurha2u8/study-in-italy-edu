import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { BadgeCheck, Building2, ClipboardList, ExternalLink, Globe2, Landmark, ListChecks, Scale } from "lucide-react";
import { DECIDERS, GUIDANCE_CHECKED_ON, OFFICIAL_SOURCES, type Decider, type SourceId } from "@/data/student-guidance";

export type GuidancePage = "checklist" | "eligibility" | "erasmus";

const PAGES: { id: GuidancePage; to: "/checklist" | "/eligibility" | "/erasmus"; label: string; icon: typeof ListChecks }[] = [
  { id: "eligibility", to: "/eligibility", label: "Eligibility", icon: Scale },
  { id: "checklist", to: "/checklist", label: "Checklist", icon: ListChecks },
  { id: "erasmus", to: "/erasmus", label: "Erasmus+", icon: Globe2 },
];

/** Switcher shared by the three guidance pages. */
export function GuidanceNav({ current }: { current: GuidancePage }) {
  return (
    <nav aria-label="Student guidance">
      <ul className="grid grid-cols-3 gap-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-1 sm:inline-flex sm:rounded-full">
        {PAGES.map(({ id, to, label, icon: Icon }) => {
          const active = id === current;
          return (
            <li key={id} className="min-w-0">
              <Link
                to={to}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-12 w-full flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-xs font-semibold transition-colors sm:min-h-11 sm:flex-row sm:gap-1.5 sm:rounded-full sm:px-4 sm:text-sm ${
                  active
                    ? "bg-[var(--foreground)] text-white"
                    : "text-[var(--muted-foreground)] hover:bg-[var(--surface-subtle)] hover:text-[var(--foreground)]"
                }`}
              >
                <Icon aria-hidden="true" className={`h-4 w-4 shrink-0 ${active ? "text-white" : "text-[var(--primary)]"}`} />
                <span>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** "On this page" links. Horizontal scroll on small screens, a sticky list on wide screens. */
export function SectionNav({ sections }: { sections: { id: string; label: string }[] }) {
  return (
    <nav aria-label="On this page" className="min-w-0 lg:sticky lg:top-24 lg:self-start">
      <p className="mb-2 hidden text-xs font-semibold uppercase tracking-[0.08em] text-[var(--muted-foreground)] lg:block">On this page</p>
      <ol className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:mx-0 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:px-0">
        {sections.map((s, i) => (
          <li key={s.id} className="shrink-0">
            <a
              href={`#${s.id}`}
              className="inline-flex min-h-10 items-center gap-2 whitespace-nowrap rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] px-3.5 text-sm font-semibold text-[var(--foreground)] hover:border-[var(--primary)]/60 lg:w-full lg:whitespace-normal lg:rounded-lg lg:border-0 lg:bg-transparent lg:px-2 lg:py-1.5 lg:font-medium lg:text-[var(--muted-foreground)] lg:hover:bg-[var(--surface-subtle)] lg:hover:text-[var(--foreground)]"
            >
              <span aria-hidden="true" className="hidden text-xs tabular-nums text-[var(--subtle-foreground)] lg:inline">
                {String(i + 1).padStart(2, "0")}
              </span>
              {s.label}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

const DECIDER_ICON: Record<Decider, typeof Scale> = {
  guidance: ClipboardList,
  university: Building2,
  programme: BadgeCheck,
  embassy: Landmark,
};

/** Labels who makes a decision, so guidance is never mistaken for an official decision. */
export function DeciderTag({ decider }: { decider: Decider }) {
  const Icon = DECIDER_ICON[decider];
  const tone =
    decider === "embassy"
      ? "border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)]"
      : decider === "guidance"
        ? "border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--foreground)]"
        : "border-[var(--primary)]/25 bg-[var(--primary-soft)] text-[var(--primary-text)]";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${tone}`}>
      <Icon aria-hidden="true" className="h-3.5 w-3.5" />
      {DECIDERS[decider].label}
    </span>
  );
}

/** The four kinds of decision, explained once near the top of a page. */
export function WhoDecides({ only }: { only?: Decider[] }) {
  const keys = (only ?? (Object.keys(DECIDERS) as Decider[]));
  return (
    <dl className="grid gap-3 sm:grid-cols-2" data-testid="who-decides">
      {keys.map((k) => (
        <div key={k} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-4">
          <dt>
            <DeciderTag decider={k} />
          </dt>
          <dd className="mt-2 text-sm leading-relaxed text-[var(--muted-foreground)]">{DECIDERS[k].detail}</dd>
        </div>
      ))}
    </dl>
  );
}

export function SourceLink({ id, children, className = "" }: { id: SourceId; children?: ReactNode; className?: string }) {
  const s = OFFICIAL_SOURCES[id];
  return (
    <a
      href={s.url}
      target="_blank"
      rel="noopener noreferrer"
      className={`${className} inline-flex items-center gap-1 font-semibold text-[var(--primary-text)] underline decoration-[var(--primary)]/40 underline-offset-4 hover:decoration-[var(--primary)]`}
    >
      {children ?? s.title}
      <ExternalLink aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}

/** A list of official sources with publisher and purpose. */
export function SourceList({ ids, testId }: { ids: SourceId[]; testId?: string }) {
  return (
    <ul className="divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)]" data-testid={testId}>
      {ids.map((id) => {
        const s = OFFICIAL_SOURCES[id];
        return (
          <li key={id} className="p-4">
            <SourceLink id={id} className="min-h-10" />
            <p className="text-xs font-medium text-[var(--muted-foreground)]">{s.publisher}</p>
            <p className="mt-1 text-sm leading-relaxed text-[var(--foreground)]">{s.use}</p>
          </li>
        );
      })}
    </ul>
  );
}

export function CheckedNote() {
  return (
    <p className="text-xs text-[var(--muted-foreground)]">
      Official sources last checked on {GUIDANCE_CHECKED_ON}. Rules can change: the official page always wins.
    </p>
  );
}

/** Section wrapper with an anchor, an H2 and an optional lead paragraph. */
export function GuidanceSection({
  id,
  title,
  lead,
  children,
}: {
  id: string;
  title: string;
  lead?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-28 border-t border-[var(--border-subtle)] pt-8 first:border-t-0 first:pt-0">
      <h2 id={`${id}-heading`} className="font-display text-2xl font-extrabold tracking-[-0.02em] text-[var(--foreground)]">
        {title}
      </h2>
      {lead && <div className="mt-2 max-w-2xl text-base leading-relaxed text-[var(--muted-foreground)]">{lead}</div>}
      <div className="mt-5">{children}</div>
    </section>
  );
}
