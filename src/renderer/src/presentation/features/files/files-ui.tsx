export function ArchiveHeroIllustration() {
  return (
    <svg viewBox="0 0 84 64" className="h-14 w-20 shrink-0" aria-hidden="true">
      <rect x="6" y="14" width="72" height="44" rx="8" fill="var(--mimbar-surface)" />
      <path
        d="M 6 20 Q 6 12 14 12 L 32 12 L 38 18 L 70 18 Q 78 18 78 26 L 78 50 Q 78 58 70 58 L 14 58 Q 6 58 6 50 Z"
        fill="var(--mimbar-accent-soft)"
        stroke="var(--mimbar-accent)"
        strokeWidth="1.5"
      />
      <rect x="20" y="28" width="20" height="20" rx="4" fill="var(--mimbar-card)" />
      <rect x="44" y="28" width="20" height="8" rx="3" fill="var(--mimbar-accent)" opacity="0.85" />
      <rect x="44" y="40" width="14" height="8" rx="3" fill="var(--mimbar-border)" />
    </svg>
  )
}

export function FolderIllustration({ isAll }: { isAll: boolean }) {
  return (
    <svg viewBox="0 0 56 44" className="h-10 w-12 shrink-0" aria-hidden="true">
      <path
        d="M 4 10 Q 4 5 9 5 L 22 5 L 26 10 L 47 10 Q 52 10 52 15 L 52 35 Q 52 40 47 40 L 9 40 Q 4 40 4 35 Z"
        fill={isAll ? 'var(--mimbar-surface)' : 'var(--mimbar-accent-soft)'}
        stroke={isAll ? 'var(--mimbar-border)' : 'var(--mimbar-accent)'}
        strokeWidth="1.8"
      />
      <rect x="12" y="18" width="32" height="14" rx="3" fill="var(--mimbar-card)" opacity="0.9" />
    </svg>
  )
}

export function FileTypeBadge({ mediaType }: { mediaType: 'pdf' | 'image' | 'video' | 'audio' }) {
  const label =
    mediaType === 'pdf'
      ? 'PDF'
      : mediaType === 'image'
        ? 'IMG'
        : mediaType === 'video'
          ? 'VID'
          : 'MP3'
  const isAccent = mediaType === 'video' || mediaType === 'audio'
  return (
    <span
      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[10px] font-bold tracking-wide ${
        isAccent
          ? 'bg-[var(--mimbar-accent-soft)] text-[var(--mimbar-accent)]'
          : 'bg-[var(--mimbar-surface)] text-[var(--mimbar-text)]'
      }`}
    >
      {label}
    </span>
  )
}

export function formatCleanFileName(name: string): string {
  return name.replace(/\s+\[(?:hd-|gdrive|youtube|tiktok|instagram)[^\]]*\]/gi, '')
}

export function formatFileBytes(bytes: number): string {
  if (bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)))
  const value = bytes / 1024 ** idx
  return `${value >= 10 || idx === 0 ? Math.round(value) : value.toFixed(1)} ${units[idx]}`
}
