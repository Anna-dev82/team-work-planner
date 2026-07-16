import React from "react";
import { cn } from "../../lib/utils";

type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";
type ButtonSize = "sm" | "md";

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

const styles: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--twp-accent)] text-[var(--twp-on-accent)] hover:bg-[var(--twp-accent-hover)] disabled:opacity-50 disabled:cursor-not-allowed",
  secondary:
    "bg-[var(--twp-card)] text-[var(--twp-fg)] ring-1 ring-[var(--twp-line)] hover:bg-[var(--twp-soft)] disabled:opacity-50",
  danger:
    "bg-[var(--twp-accent)] text-[var(--twp-on-accent)] hover:bg-[var(--twp-accent-hover)] disabled:opacity-50",
  ghost:
    "bg-transparent text-[var(--twp-muted)] hover:bg-[var(--twp-soft)] hover:text-[var(--twp-fg)] disabled:opacity-50",
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: "h-9 px-3 text-sm rounded-lg",
  md: "h-11 px-4 text-sm rounded-lg",
};

export function Button({
  className,
  variant = "primary",
  size = "md",
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 font-medium transition-colors",
        styles[variant],
        sizeStyles[size],
        className,
      )}
      {...props}
    />
  );
}
