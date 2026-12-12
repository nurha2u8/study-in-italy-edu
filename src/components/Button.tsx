import { forwardRef, type ButtonHTMLAttributes } from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-primary text-primary-foreground hover:bg-primary-hover shadow-xs disabled:opacity-50",
  secondary:
    "border border-[var(--border-strong)] bg-[var(--surface)] text-foreground hover:bg-[var(--surface-subtle)] hover:border-[var(--primary)]/35 shadow-xs disabled:opacity-50",
  ghost:
    "text-foreground hover:bg-[var(--surface-subtle)] disabled:opacity-50",
  danger:
    "bg-[var(--destructive)] text-[var(--destructive-foreground)] hover:bg-red-700 shadow-xs disabled:opacity-50",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "min-h-[36px] px-3 py-1.5 text-xs rounded-xl",
  md: "min-h-[44px] px-4 py-2.5 text-sm rounded-[0.875rem]",
  lg: "min-h-[48px] px-6 py-3 text-sm rounded-[0.875rem]",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant, size = "md", className = "", ...props },
  ref,
) {
  if (!variant) {
    return <button ref={ref} className={className} {...props} />;
  }

  return (
    <button
      ref={ref}
      className={`inline-flex select-none items-center justify-center gap-2 font-semibold transition-[transform,background-color,border-color,color,box-shadow] duration-150 ease-out active:scale-[0.97] disabled:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] cursor-pointer disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    />
  );
});
