import { forwardRef, type ButtonHTMLAttributes } from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-[#D96B27] text-white hover:bg-[#C25A1B] shadow-xs disabled:opacity-50",
  secondary:
    "border border-slate-200 bg-white text-slate-900 hover:bg-[#F3F0EA] hover:border-slate-300 shadow-xs disabled:opacity-50",
  ghost:
    "text-slate-700 hover:bg-[#F3F0EA] hover:text-slate-900 disabled:opacity-50",
  danger:
    "bg-red-600 text-white hover:bg-red-700 shadow-xs disabled:opacity-50",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "min-h-[36px] px-3 py-1.5 text-xs rounded-xl",
  md: "min-h-[44px] px-4 py-2.5 text-sm rounded-[0.9rem]",
  lg: "min-h-[48px] px-6 py-3 text-sm rounded-[0.9rem]",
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
      className={`inline-flex items-center justify-center gap-2 font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D96B27] cursor-pointer disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    />
  );
});
