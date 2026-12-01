export function App() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[var(--mimbar-bg)] p-8 text-[var(--mimbar-text)]">
      <div className="w-full max-w-lg rounded-2xl border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] p-8 shadow-sm">
        <span className="inline-block rounded-full bg-[var(--mimbar-accent-soft)] px-3 py-1 text-xs font-medium text-[var(--mimbar-accent)]">
          Tahap 1 · Fondasi
        </span>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">MIMBAR</h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--mimbar-text-muted)]">
          Aplikasi Multimedia Split Layar untuk Forum. Fondasi Electron, Vite, React, TypeScript,
          Tailwind CSS, dan Clean Architecture siap dikembangkan.
        </p>
      </div>
    </main>
  )
}

