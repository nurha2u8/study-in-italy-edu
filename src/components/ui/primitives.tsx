import { forwardRef, type HTMLAttributes, type InputHTMLAttributes, type ReactNode } from "react";

/* --------------------------------------------------------------------------
 * Layout Primitives — aligned to DESIGN.md container and spacing scale
 * -------------------------------------------------------------------------- */

export type ContainerSize = "default" | "editorial" | "narrow";

const CONTAINER_MAX: Record<ContainerSize, string> = {
  default: "max-w-7xl", // 80rem (1280px)
  editorial: "max-w-6xl", // 72rem (1152px)
  narrow: "max-w-3xl", // 48rem (768px)
};

export interface PageContainerProps extends HTMLAttributes<HTMLDivElement> {
  size?: ContainerSize;
}

export function PageContainer({
  size = "default",
  className = "",
  children,
  ...props
}: PageContainerProps) {
  return (
    <div
      className={`mx-auto w-full px-4 sm:px-6 lg:px-8 ${CONTAINER_MAX[size]} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export type SectionSurface = "canvas" | "white" | "sand";

const SECTION_SURFACE: Record<SectionSurface, string> = {
  canvas: "bg-[var(--background)]",
  white: "bg-[var(--surface)]",
  sand: "bg-[var(--surface-subtle)]",
};

export interface PageSectionProps extends HTMLAttributes<HTMLElement> {
  surface?: SectionSurface;
  bordered?: boolean;
  spacing?: "compact" | "default" | "spacious";
}

const SECTION_SPACING = {
  compact: "py-8 sm:py-10",
  default: "py-12 sm:py-16",
  spacious: "py-16 sm:py-20",
};

export function PageSection({
  surface = "canvas",
  bordered = false,
  spacing = "default",
  className = "",
  children,
  ...props
}: PageSectionProps) {
  return (
    <section
      className={`${SECTION_SURFACE[surface]} ${SECTION_SPACING[spacing]} ${
        bordered ? "border-t border-[var(--border-subtle)]" : ""
      } ${className}`}
      {...props}
    >
      {children}
    </section>
  );
}

/* --------------------------------------------------------------------------
 * Typography Primitive — balanced headings without stacked eyebrow clutter
 * -------------------------------------------------------------------------- */

export interface SectionHeadingProps {
  as?: "h1" | "h2" | "h3";
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}

const HEADING_SIZE = {
  h1: "font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold leading-[1.08] tracking-[-0.025em] text-[var(--foreground)]",
  h2: "font-display text-2xl sm:text-3xl font-extrabold leading-[1.15] tracking-[-0.02em] text-[var(--foreground)]",
  h3: "font-display text-lg sm:text-xl font-bold leading-[1.25] tracking-[-0.015em] text-[var(--foreground)]",
};

export function SectionHeading({
  as = "h2",
  title,
  description,
  action,
  className = "",
}: SectionHeadingProps) {
  const Tag = as;
  return (
    <div className={`flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between ${className}`}>
      <div className="min-w-0 max-w-2xl">
        <Tag className={HEADING_SIZE[as]}>{title}</Tag>
        {description && (
          <p className="mt-2 text-sm sm:text-base leading-relaxed text-[var(--muted-foreground)]">
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/* --------------------------------------------------------------------------
 * Surface Primitive — flat daylight card with single elevation declaration
 * -------------------------------------------------------------------------- */

export interface EditorialCardProps extends HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
  surface?: "white" | "sand";
  padding?: "none" | "sm" | "md" | "lg";
}

const CARD_PADDING = {
  none: "",
  sm: "p-4",
  md: "p-5 sm:p-6",
  lg: "p-6 sm:p-8",
};

export function EditorialCard({
  interactive = false,
  surface = "white",
  padding = "md",
  className = "",
  children,
  ...props
}: EditorialCardProps) {
  const bg = surface === "sand" ? "bg-[var(--surface-subtle)]" : "bg-[var(--surface)]";
  const interactiveCls = interactive
    ? "transition-[transform,border-color,box-shadow] duration-200 ease-out [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--primary)]/30 [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-soft"
    : "";

  return (
    <div
      className={`rounded-2xl border border-[var(--border-subtle)] ${bg} ${CARD_PADDING[padding]} ${interactiveCls} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

/* --------------------------------------------------------------------------
 * Semantic Status Badge — never conveys status by color alone
 * -------------------------------------------------------------------------- */

export type StatusTone =
  | "open"
  | "closing_soon"
  | "opening_soon"
  | "closed"
  | "tba"
  | "info"
  | "accent"
  | "danger"
  | "neutral";

const STATUS_STYLES: Record<StatusTone, { wrap: string; dot: string }> = {
  open: {
    wrap: "border-emerald-200 bg-[#ECFDF5] text-[#065F46]",
    dot: "bg-[#10B981]",
  },
  closing_soon: {
    wrap: "border-amber-200 bg-[#FFFBEB] text-[#92400E]",
    dot: "bg-[#D97706]",
  },
  opening_soon: {
    wrap: "border-blue-200 bg-[#EFF6FF] text-[#1E40AF]",
    dot: "bg-[#2563EB]",
  },
  closed: {
    wrap: "border-slate-200 bg-[#F3F4F6] text-[#4B5563]",
    dot: "bg-[#6B7280]",
  },
  tba: {
    wrap: "border-slate-200 bg-[#F3F4F6] text-[#4B5563]",
    dot: "bg-[#9CA3AF]",
  },
  info: {
    wrap: "border-blue-200 bg-[#EFF6FF] text-[#1E40AF]",
    dot: "bg-[#1D4ED8]",
  },
  accent: {
    wrap: "border-[var(--primary)]/25 bg-[var(--primary-soft)] text-[#9A4319]",
    dot: "bg-[var(--primary)]",
  },
  danger: {
    wrap: "border-red-200 bg-[#FEF2F2] text-[#991B1B]",
    dot: "bg-[#DC2626]",
  },
  neutral: {
    wrap: "border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--foreground)]",
    dot: "bg-[var(--subtle-foreground)]",
  },
};

export interface StatusBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: StatusTone;
  showDot?: boolean;
}

export function StatusBadge({
  tone = "neutral",
  showDot = true,
  className = "",
  children,
  ...props
}: StatusBadgeProps) {
  const styles = STATUS_STYLES[tone];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold leading-5 tabular-nums ${styles.wrap} ${className}`}
      {...props}
    >
      {showDot && <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full shrink-0 ${styles.dot}`} />}
      <span>{children}</span>
    </span>
  );
}

/* --------------------------------------------------------------------------
 * Daylight Tabs — keyboard-accessible segmented tabs on light surfaces
 * -------------------------------------------------------------------------- */

export interface EditorialTabOption {
  id: string;
  label: string;
  count?: number;
  disabled?: boolean;
}

export interface EditorialTabsProps {
  options: readonly EditorialTabOption[];
  value: string;
  onChange: (id: string) => void;
  ariaLabel: string;
  className?: string;
}

export function EditorialTabs({
  options,
  value,
  onChange,
  ariaLabel,
  className = "",
}: EditorialTabsProps) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex flex-wrap items-center gap-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-1 ${className}`}
    >
      {options.map((opt) => {
        const selected = opt.id === value;
        return (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={selected}
            disabled={opt.disabled}
            onClick={() => onChange(opt.id)}
            className={`inline-flex min-h-[38px] select-none items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition-[background-color,color,box-shadow,transform] duration-150 ease-out active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              selected
                ? "bg-[var(--surface)] text-[var(--foreground)] shadow-xs"
                : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            }`}
          >
            <span>{opt.label}</span>
            {typeof opt.count === "number" && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${
                  selected
                    ? "bg-[var(--primary-soft)] text-[var(--primary-hover)]"
                    : "bg-black/5 text-[var(--muted-foreground)]"
                }`}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* --------------------------------------------------------------------------
 * Accessible Form Field Primitives — 44px min height, clear error recovery
 * -------------------------------------------------------------------------- */

export interface FieldLabelProps {
  htmlFor: string;
  children: ReactNode;
  required?: boolean;
  className?: string;
}

export function FieldLabel({ htmlFor, children, required = false, className = "" }: FieldLabelProps) {
  return (
    <label
      htmlFor={htmlFor}
      className={`mb-1.5 block text-sm font-semibold text-[var(--foreground)] ${className}`}
    >
      {children}
      {required && (
        <span className="ml-0.5 text-[var(--destructive)]" aria-hidden="true">
          *
        </span>
      )}
    </label>
  );
}

export interface InputFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export const InputField = forwardRef<HTMLInputElement, InputFieldProps>(function InputField(
  { id, label, hint, error, required, className = "", ...props },
  ref,
) {
  const describedBy = [hint && id ? `${id}-hint` : null, error && id ? `${id}-error` : null]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="w-full">
      {label && id && (
        <FieldLabel htmlFor={id} required={Boolean(required)}>
          {label}
        </FieldLabel>
      )}
      <input
        ref={ref}
        id={id}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        className={`min-h-[44px] w-full rounded-xl border bg-[var(--surface)] px-3.5 py-2.5 text-sm text-[var(--foreground)] placeholder:text-[var(--subtle-foreground)] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--focus-ring)] disabled:cursor-not-allowed disabled:bg-[var(--muted)] disabled:opacity-60 ${
          error ? "border-[var(--destructive)]" : "border-[var(--border)] hover:border-[var(--border-strong)]"
        } ${className}`}
        {...props}
      />
      {hint && !error && id && (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-[var(--muted-foreground)]">
          {hint}
        </p>
      )}
      {error && id && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs font-medium text-[var(--destructive)]">
          {error}
        </p>
      )}
    </div>
  );
});

/* --------------------------------------------------------------------------
 * Empty State Primitive
 * -------------------------------------------------------------------------- */

export interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ title, description, action, className = "" }: EmptyStateProps) {
  return (
    <div
      className={`rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] px-6 py-10 text-center ${className}`}
    >
      <h3 className="font-display text-lg font-bold text-[var(--foreground)]">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--muted-foreground)]">
        {description}
      </p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
