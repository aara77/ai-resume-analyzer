import type { TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={cn(
        "w-full resize-none rounded-md border border-[var(--line)] bg-white px-3 py-2.5 text-sm text-[var(--foreground)] outline-none placeholder:text-[#6882a2] focus-visible:border-[var(--primary)]",
        props.className,
      )}
    />
  );
}
