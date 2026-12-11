import type { CSSProperties } from 'react'

const VIDEO_EXTENSIONS = new Set(['mp4', 'webm', 'mov', 'm4v'])

/** True jika URL latar menunjuk ke video (media://…?path=…mp4 atau data:video/…). */
export function isVideoBackground(url: string): boolean {
  if (url.startsWith('data:')) return url.startsWith('data:video/')
  let path = url
  try {
    const parsed = new URL(url)
    path = parsed.searchParams.get('path') ?? parsed.pathname
  } catch {
    // Bukan URL absolut; periksa string apa adanya
  }
  const ext = path.split('.').pop()?.toLowerCase() ?? ''
  return VIDEO_EXTENSIONS.has(ext)
}

/**
 * Latar belakang output saat slot kosong: gambar, atau video banner bergerak
 * yang diputar otomatis, berulang, dan tanpa suara (agar tidak bentrok dengan musik latar).
 */
export function OutputBackdrop({
  src,
  alt,
  className,
  style,
}: {
  src: string
  alt: string
  className?: string
  style?: CSSProperties
}) {
  if (isVideoBackground(src)) {
    return (
      <video
        key={src}
        src={src}
        aria-label={alt}
        className={className}
        style={style}
        autoPlay
        muted
        loop
        playsInline
        disablePictureInPicture
        controls={false}
        preload="auto"
      />
    )
  }
  return <img src={src} alt={alt} decoding="async" className={className} style={style} />
}
