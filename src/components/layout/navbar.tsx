import { NAV_LINKS } from "@/lib/constants";
import { Button } from "@/components/ui/button";

export function Navbar() {
  return (
    <header className="sticky top-0 z-20 glass">
      <div className="mx-auto flex h-20 w-full max-w-6xl items-center justify-between px-6 sm:px-8 lg:px-12">
        <a className="flex items-center gap-3 transition-transform hover:scale-105" href="#">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--primary)] text-sm font-bold text-white shadow-lg shadow-[var(--primary)]/20">
            RP
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-[var(--foreground)]">ResumePilot</span>
        </a>
        <nav className="hidden items-center gap-8 text-sm font-medium text-[var(--muted-ink)] md:flex">
          {NAV_LINKS.map((link) => (
            <a key={link.label} href={link.href} className="transition-colors hover:text-[var(--primary)]">
              {link.label}
            </a>
          ))}
        </nav>
        <Button href="#analyzer-demo" variant="primary">
          Get Started
        </Button>
      </div>
    </header>
  );
}
