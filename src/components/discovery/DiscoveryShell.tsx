import { Link } from "@tanstack/react-router";
import type { ReactNode, SelectHTMLAttributes } from "react";
import { BookOpen, Building2, Map as MapIcon, Search, X } from "lucide-react";

export type DiscoveryPage = "universities" | "finder" | "subjects" | "map";

const PAGES: { id: DiscoveryPage; to: "/universities" | "/finder" | "/subjects" | "/map"; label: string; icon: typeof Search }[] = [
  { id: "universities", to: "/universities", label: "Universities", icon: Building2 },
  { id: "finder", to: "/finder", label: "Courses", icon: Search },
  { id: "subjects", to: "/subjects", label: "Subjects", icon: BookOpen },
  { id: "map", to: "/map", label: "Map", icon: MapIcon },
];

/** The one switcher shared by the four discovery pages. */
export function DiscoveryNav({ current, className = "" }: { current: DiscoveryPage; className?: string }) {
  return (
    <nav aria-label="Explore universities and courses" className={className}>
      <ul className="grid grid-cols-4 gap-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-1 sm:inline-flex sm:rounded-full">
        {PAGES.map(({ id, to, label, icon: Icon }) => {
          const active = id === current;
          return (
            <li key={id} className="min-w-0 sm:flex-none">
              <Link
                to={to}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-12 w-full flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-xs font-semibold transition-colors sm:min-h-11 sm:flex-row sm:gap-1.5 sm:whitespace-nowrap sm:rounded-full sm:px-4 sm:text-sm ${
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

export interface ActiveFilter {
  id: string;
  label: string;
  onRemove: () => void;
}

/** Selected filters as removable chips, with one "Clear all". Renders nothing when no filter is active. */
export function ActiveFilters({ filters, onClearAll }: { filters: ActiveFilter[]; onClearAll: () => void }) {
  if (filters.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-2" data-testid="active-filters">
      <span className="text-xs font-semibold text-[var(--muted-foreground)]">Filtered by</span>
      {filters.map((f) => (
        <button
          key={f.id}
          type="button"
          onClick={f.onRemove}
          aria-label={`Remove filter: ${f.label}`}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[var(--primary)]/30 bg-[var(--primary-soft)] pl-3 pr-2 text-xs font-semibold text-[var(--primary-text)] transition-colors hover:border-[var(--primary)]/60"
        >
          <span>{f.label}</span>
          <X aria-hidden="true" className="h-3.5 w-3.5" />
        </button>
      ))}
      <button
        type="button"
        onClick={onClearAll}
        className="inline-flex min-h-9 items-center rounded-full px-2.5 text-xs font-bold text-[var(--primary-text)] underline-offset-4 hover:underline"
      >
        Clear all
      </button>
    </div>
  );
}

export function SearchField({
  id,
  label,
  value,
  onChange,
  placeholder,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <div className="relative min-w-0 flex-1">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--primary)]" />
      <input
        id={id}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        enterKeyHint="search"
        className="min-h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--background)] pl-10 pr-11 text-base text-[var(--foreground)] placeholder:text-[var(--subtle-foreground)] [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute right-1.5 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-[var(--muted-foreground)] hover:bg-[var(--surface-subtle)] hover:text-[var(--foreground)]"
        >
          <X aria-hidden="true" className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

export function SelectField({
  id,
  label,
  children,
  ...props
}: { id: string; label: string; children: ReactNode } & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-semibold text-[var(--muted-foreground)]">
        {label}
      </label>
      <select
        id={id}
        {...props}
        className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-3 text-base text-[var(--foreground)] sm:text-sm"
      >
        {children}
      </select>
    </div>
  );
}

/** Pill-style single choice (levels, parts of Italy). Uses aria-pressed buttons. */
export function ChoicePills<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { id: T; label: string; count?: number | undefined }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const active = o.id === value;
        return (
          <button
            key={o.id || "all"}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.id)}
            className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold transition-colors ${
              active
                ? "border-[var(--foreground)] bg-[var(--foreground)] text-white"
                : "border-[var(--border-strong)] bg-[var(--background)] text-[var(--foreground)] hover:border-[var(--primary)]/60"
            }`}
          >
            <span>{o.label}</span>
            {typeof o.count === "number" && (
              <span className={`text-xs tabular-nums ${active ? "text-white/80" : "text-[var(--muted-foreground)]"}`}>{o.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
