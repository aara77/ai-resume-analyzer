import type { ReactNode } from "react";

export function Badge({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-md border border-[#bcd4f4] bg-[#edf5ff] px-2.5 py-1 text-xs font-semibold text-[#0f4cae]">
      {children}
    </span>
  );
}
