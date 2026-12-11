import QRCode from 'qrcode'
import { useEffect, useState } from 'react'

/** QR code URL remote agar HP cukup memindai, tanpa mengetik URL bertoken. */
export function RemoteQrCode({ url }: { url: string }) {
  const [dataUrl, setDataUrl] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    QRCode.toDataURL(url, {
      errorCorrectionLevel: 'M',
      margin: 1,
      width: 320,
      color: { dark: '#272724', light: '#ffffff' },
    })
      .then((next) => {
        if (!cancelled) setDataUrl(next)
      })
      .catch(() => {
        if (!cancelled) setDataUrl(null)
      })
    return () => {
      cancelled = true
    }
  }, [url])

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex h-40 w-40 items-center justify-center rounded-xl border border-[var(--mimbar-border)] bg-white p-2">
        {dataUrl ? (
          <img
            src={dataUrl}
            alt={`QR code ${url}`}
            className="h-full w-full [image-rendering:pixelated]"
          />
        ) : (
          <span className="text-[11px] text-[var(--mimbar-text-muted)]">Membuat QR…</span>
        )}
      </div>
      <p className="text-center text-[11px] text-[var(--mimbar-text-muted)]">
        Pindai dengan kamera HP
      </p>
    </div>
  )
}
