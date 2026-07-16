import React from "react";
import { cn } from "../../lib/utils";

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-xl bg-[var(--twp-card)] ring-1 ring-[var(--twp-line)]",
        className,
      )}
      {...props}
    />
  );
}

