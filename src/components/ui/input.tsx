import React from "react";
import { cn } from "../../lib/utils";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export function Input({ className, ...props }: InputProps) {
  return (
    <input
      className={cn(
        "form-control h-11 w-full rounded-lg px-4 text-sm ring-1 ring-neutral-200 outline-none transition focus:ring-2 focus:ring-neutral-400",
        "disabled:cursor-not-allowed disabled:opacity-60",
        className,
      )}
      {...props}
    />
  );
}

