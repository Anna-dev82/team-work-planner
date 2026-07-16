import React from "react";
import { cn } from "../../lib/utils";

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

export function Textarea({ className, ...props }: TextareaProps) {
  return (
    <textarea
      className={cn(
        "form-control min-h-[120px] w-full resize-y rounded-lg px-4 py-3 text-sm ring-1 ring-neutral-200 outline-none transition focus:ring-2 focus:ring-neutral-400",
        "disabled:cursor-not-allowed disabled:opacity-60",
        className,
      )}
      {...props}
    />
  );
}

