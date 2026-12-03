import type { ReactNode } from 'react'

export function GuideCard({
  badge,
  title,
  illustration,
  children,
}: {
  badge: string
  title: string
  illustration: ReactNode
  children: ReactNode
}) {
  return (
    <article className="rounded-2xl border border-[var(--mimbar-border)] bg-[var(--mimbar-card)] p-5">
      <div className="grid grid-cols-1 items-center gap-5 md:grid-cols-[1fr_220px]">
        <div>
          <span className="inline-flex rounded-full bg-[var(--mimbar-surface)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--mimbar-text-muted)]">
            {badge}
          </span>
          <h3 className="mt-2 text-sm font-semibold text-[var(--mimbar-text)]">{title}</h3>
          <div className="mt-3">{children}</div>
        </div>
        <div className="flex items-center justify-center rounded-xl border border-[var(--mimbar-border)] bg-[var(--mimbar-bg)] p-3">
          {illustration}
        </div>
      </div>
    </article>
  )
}

export function HeroIllustration() {
  return (
    <svg viewBox="0 0 180 100" className="h-24 w-44 shrink-0" aria-hidden="true">
      <rect
        x="6"
        y="12"
        width="82"
        height="58"
        rx="6"
        fill="var(--mimbar-surface)"
        stroke="var(--mimbar-border)"
        strokeWidth="2"
      />
      <rect x="14" y="20" width="30" height="20" rx="3" fill="var(--mimbar-accent)" />
      <rect x="48" y="20" width="32" height="20" rx="3" fill="var(--mimbar-card)" />
      <rect x="14" y="45" width="66" height="6" rx="3" fill="var(--mimbar-border)" />
      <rect x="14" y="55" width="44" height="6" rx="3" fill="var(--mimbar-accent-soft)" />
      <path
        d="M 92 41 L 106 41"
        stroke="var(--mimbar-accent)"
        strokeWidth="2"
        strokeDasharray="3 2"
      />
      <rect
        x="110"
        y="8"
        width="64"
        height="66"
        rx="6"
        fill="var(--mimbar-accent)"
        opacity="0.92"
      />
      <rect x="116" y="15" width="52" height="40" rx="3" fill="var(--mimbar-card)" />
      <circle cx="142" cy="35" r="9" fill="var(--mimbar-accent-soft)" />
      <polygon points="139,31 139,39 147,35" fill="var(--mimbar-accent)" />
      <rect x="128" y="61" width="28" height="4" rx="2" fill="#ffffff" opacity="0.6" />
      <text x="142" y="88" textAnchor="middle" fontSize="9" fill="var(--mimbar-text-muted)">
        Proyektor
      </text>
      <text x="47" y="88" textAnchor="middle" fontSize="9" fill="var(--mimbar-text-muted)">
        Operator
      </text>
    </svg>
  )
}

export function LayoutModesIllustration() {
  return (
    <svg viewBox="0 0 190 120" className="h-28 w-48" aria-hidden="true">
      <rect
        x="6"
        y="6"
        width="82"
        height="48"
        rx="5"
        fill="var(--mimbar-card)"
        stroke="var(--mimbar-border)"
      />
      <rect
        x="12"
        y="12"
        width="70"
        height="30"
        rx="3"
        fill="var(--mimbar-accent)"
        opacity="0.85"
      />
      <text x="47" y="51" textAnchor="middle" fontSize="7.5" fill="var(--mimbar-text-muted)">
        Layar Tunggal
      </text>

      <rect
        x="102"
        y="6"
        width="82"
        height="48"
        rx="5"
        fill="var(--mimbar-card)"
        stroke="var(--mimbar-border)"
      />
      <rect
        x="108"
        y="12"
        width="33"
        height="30"
        rx="3"
        fill="var(--mimbar-accent)"
        opacity="0.85"
      />
      <rect x="145" y="12" width="33" height="30" rx="3" fill="var(--mimbar-accent-soft)" />
      <text x="143" y="51" textAnchor="middle" fontSize="7.5" fill="var(--mimbar-text-muted)">
        Kolom Sejajar
      </text>

      <rect
        x="6"
        y="64"
        width="82"
        height="48"
        rx="5"
        fill="var(--mimbar-card)"
        stroke="var(--mimbar-border)"
      />
      <rect
        x="12"
        y="70"
        width="33"
        height="14"
        rx="2"
        fill="var(--mimbar-accent)"
        opacity="0.85"
      />
      <rect x="49" y="70" width="33" height="14" rx="2" fill="var(--mimbar-accent-soft)" />
      <rect x="12" y="87" width="33" height="14" rx="2" fill="var(--mimbar-accent-soft)" />
      <rect x="49" y="87" width="33" height="14" rx="2" fill="var(--mimbar-surface)" />
      <text x="47" y="109" textAnchor="middle" fontSize="7.5" fill="var(--mimbar-text-muted)">
        Grid
      </text>

      <rect
        x="102"
        y="64"
        width="82"
        height="48"
        rx="5"
        fill="var(--mimbar-card)"
        stroke="var(--mimbar-border)"
      />
      <rect
        x="108"
        y="70"
        width="44"
        height="31"
        rx="2"
        fill="var(--mimbar-accent)"
        opacity="0.9"
      />
      <rect x="155" y="70" width="23" height="14" rx="2" fill="var(--mimbar-accent-soft)" />
      <rect x="155" y="87" width="23" height="14" rx="2" fill="var(--mimbar-surface)" />
      <text x="143" y="109" textAnchor="middle" fontSize="7.5" fill="var(--mimbar-text-muted)">
        Sorot Utama ★
      </text>
    </svg>
  )
}

export function ProjectorExtendIllustration() {
  return (
    <svg viewBox="0 0 190 115" className="h-28 w-48" aria-hidden="true">
      <rect
        x="8"
        y="16"
        width="76"
        height="56"
        rx="5"
        fill="var(--mimbar-card)"
        stroke="var(--mimbar-border)"
      />
      <rect x="14" y="23" width="28" height="22" rx="2" fill="var(--mimbar-surface)" />
      <rect x="46" y="23" width="32" height="22" rx="2" fill="var(--mimbar-accent-soft)" />
      <rect x="14" y="50" width="64" height="14" rx="2" fill="var(--mimbar-surface)" />
      <text x="46" y="86" textAnchor="middle" fontSize="8" fill="var(--mimbar-text-muted)">
        Laptop (Kontrol)
      </text>

      <path d="M 86 44 L 104 44" stroke="var(--mimbar-accent)" strokeWidth="2.5" />
      <text x="95" y="38" textAnchor="middle" fontSize="7.5" fill="var(--mimbar-accent)">
        HDMI
      </text>

      <rect
        x="106"
        y="12"
        width="76"
        height="64"
        rx="5"
        fill="var(--mimbar-accent)"
        opacity="0.92"
      />
      <rect x="112" y="18" width="64" height="52" rx="3" fill="var(--mimbar-card)" />
      <rect x="120" y="28" width="48" height="8" rx="2" fill="var(--mimbar-accent-soft)" />
      <rect x="120" y="42" width="36" height="6" rx="2" fill="var(--mimbar-surface)" />
      <text x="144" y="90" textAnchor="middle" fontSize="8" fill="var(--mimbar-text-muted)">
        Proyektor (Extend)
      </text>
      <text
        x="95"
        y="106"
        textAnchor="middle"
        fontSize="8"
        fontWeight="600"
        fill="var(--mimbar-accent)"
      >
        Win + P → Extend
      </text>
    </svg>
  )
}

export function AudioYouTubeIllustration() {
  return (
    <svg viewBox="0 0 190 110" className="h-28 w-48" aria-hidden="true">
      <rect
        x="12"
        y="14"
        width="166"
        height="82"
        rx="10"
        fill="var(--mimbar-card)"
        stroke="var(--mimbar-border)"
      />
      <circle cx="42" cy="46" r="17" fill="#181816" />
      <circle cx="42" cy="46" r="6.5" fill="var(--mimbar-accent)" />
      <circle cx="42" cy="46" r="2" fill="#ffffff" />
      <rect x="68" y="32" width="44" height="12" rx="4" fill="var(--mimbar-surface)" />
      <text x="90" y="41" textAnchor="middle" fontSize="7" fill="var(--mimbar-text-muted)">
        YouTube
      </text>
      <rect x="118" y="32" width="48" height="12" rx="4" fill="var(--mimbar-accent-soft)" />
      <text x="142" y="41" textAnchor="middle" fontSize="7" fill="var(--mimbar-accent)">
        ⬇ Offline
      </text>
      <rect x="68" y="51" width="96" height="6" rx="3" fill="var(--mimbar-surface)" />
      <rect x="24" y="75" width="142" height="5" rx="2.5" fill="var(--mimbar-border)" />
      <rect x="24" y="75" width="64" height="5" rx="2.5" fill="var(--mimbar-accent)" />
      <circle cx="88" cy="77.5" r="4.5" fill="var(--mimbar-accent)" />
    </svg>
  )
}

export function PresetRemoteIllustration() {
  return (
    <svg viewBox="0 0 190 110" className="h-28 w-48" aria-hidden="true">
      <rect
        x="10"
        y="16"
        width="84"
        height="72"
        rx="8"
        fill="var(--mimbar-card)"
        stroke="var(--mimbar-border)"
      />
      <rect x="20" y="26" width="64" height="10" rx="3" fill="var(--mimbar-accent-soft)" />
      <rect x="20" y="42" width="64" height="10" rx="3" fill="var(--mimbar-surface)" />
      <rect x="20" y="58" width="40" height="16" rx="4" fill="var(--mimbar-accent)" />
      <text x="40" y="69" textAnchor="middle" fontSize="7.5" fill="#ffffff">
        Muat
      </text>
      <text x="52" y="102" textAnchor="middle" fontSize="8" fill="var(--mimbar-text-muted)">
        Preset Acara
      </text>

      <rect x="118" y="12" width="52" height="78" rx="8" fill="var(--mimbar-text)" />
      <rect x="123" y="20" width="42" height="60" rx="4" fill="var(--mimbar-bg)" />
      <rect x="128" y="26" width="32" height="10" rx="3" fill="var(--mimbar-accent)" />
      <rect x="128" y="41" width="32" height="10" rx="3" fill="var(--mimbar-surface)" />
      <rect x="128" y="56" width="32" height="10" rx="3" fill="var(--mimbar-accent-soft)" />
      <text x="144" y="102" textAnchor="middle" fontSize="8" fill="var(--mimbar-text-muted)">
        Remote HP
      </text>
    </svg>
  )
}
