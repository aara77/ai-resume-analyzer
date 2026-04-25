export function Footer() {
  return (
    <footer className="border-t border-[var(--line)] bg-[var(--surface-muted)] px-6 py-12 sm:px-8 lg:px-12">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 text-sm text-[var(--muted-ink)] sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[var(--primary)] text-[10px] font-bold text-white">RP</span>
          <span className="font-display font-bold text-[var(--foreground)]">ResumePilot</span>
        </div>
        <p className="max-w-md">The definitive platform for AI-powered resume optimization and ATS readiness.</p>
        <p>© 2026 ResumePilot. Built for excellence.</p>
      </div>
    </footer>
  );
}
