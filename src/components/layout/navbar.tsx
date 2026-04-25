import { NAV_LINKS } from "@/lib/constants";
import { Button } from "@/components/ui/button";

export function Navbar() {
  return (
    <header className="sticky top-0 z-20 border-b border-[var(--line)]/80 bg-white/90 backdrop-blur-sm">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5 sm:px-8 lg:px-12">
        <a className="flex items-center gap-2.5" href="#">
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[var(--primary)] text-sm font-bold text-white">
            RP
          </span>
          <span className="font-display text-base font-semibold text-[#0a2f63]">ResumePilot</span>
        </a>
        <nav className="hidden items-center gap-5 text-sm text-[#21466f] md:flex">
          {NAV_LINKS.map((link) => (
            <a key={link.label} href={link.href} className="hover:text-[var(--primary)]">
              {link.label}
            </a>
          ))}
        </nav>
        <Button href="#analyzer-demo" variant="outline">
          Try demo
        </Button>
      </div>
    </header>
  );
}
