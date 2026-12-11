import { useEffect, useState, type CSSProperties } from 'react'
import type { OverlayDto, StageDto } from '../../application/dto/stage.dto'
import { formatClock } from '../store/show-state'
import { OutputBackdrop } from './OutputBackdrop'

/** Waktu sekarang yang diperbarui berkala selama `active`. */
export function useNow(active: boolean, intervalMs = 250): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!active) return
    const id = window.setInterval(() => setNow(Date.now()), intervalMs)
    return () => window.clearInterval(id)
  }, [active, intervalMs])
  return now
}

/**
 * Saat freeze aktif, output tetap menampilkan materi terakhir sebelum freeze,
 * sementara lapisan tayangan (blank, teks berjalan, timer) tetap mengikuti operator.
 */
export function useFreezableDto<T extends StageDto | null>(dto: T): T {
  const [frozen, setFrozen] = useState<T>(dto)
  const freeze = dto?.overlay?.freeze ?? false
  if (!freeze && frozen !== dto) {
    setFrozen(dto)
  }
  if (freeze && frozen && dto) {
    return { ...frozen, overlay: dto.overlay, outputOpen: dto.outputOpen }
  }
  return dto
}

const TICKER_PX_PER_SECOND = { slow: 60, normal: 110, fast: 180 } as const

function Ticker({ text, speed }: { text: string; speed: 'slow' | 'normal' | 'fast' }) {
  // Durasi sebanding panjang teks agar kecepatan terasa sama untuk teks pendek maupun panjang.
  const approxWidth = Math.max(600, text.length * 22) + 1600
  const duration = approxWidth / TICKER_PX_PER_SECOND[speed]
  return (
    <div className="mimbar-ticker pointer-events-none absolute inset-x-0 bottom-0 z-[70] overflow-hidden">
      <div
        key={`${text}-${speed}`}
        className="mimbar-ticker__track"
        style={{ '--ticker-duration': `${duration}s` } as CSSProperties}
      >
        {text}
      </div>
    </div>
  )
}

export function OutputOverlay({
  overlay,
  backgroundUrl,
}: {
  overlay?: OverlayDto
  backgroundUrl?: string | null
}) {
  const timed = Boolean(overlay?.countdown || overlay?.speakerTimer)
  const now = useNow(timed)
  if (!overlay) return null

  const { blank, ticker, countdown, speakerTimer } = overlay
  // Blank hitam adalah layar darurat: tutup semuanya, termasuk teks dan timer.
  const pureBlack = blank?.mode === 'black'

  const countdownLeft = countdown ? countdown.endsAt - now : 0
  const speakerLeft = speakerTimer
    ? speakerTimer.endsAt !== null
      ? speakerTimer.endsAt - now
      : speakerTimer.remainingMs
    : 0

  return (
    <>
      {blank && (
        <div className="mimbar-fade-in absolute inset-0 z-[60] bg-black">
          {blank.mode === 'background' && backgroundUrl && (
            <OutputBackdrop
              src={backgroundUrl}
              alt="Latar belakang"
              className="h-full w-full select-none object-cover"
            />
          )}
        </div>
      )}

      {!pureBlack && countdown && (
        <div className="mimbar-fade-in pointer-events-none absolute inset-0 z-[65] flex items-center justify-center bg-black/35 backdrop-blur-[2px]">
          <div className="rounded-3xl bg-[#4c7c73]/90 px-14 py-10 text-center text-white shadow-2xl">
            {countdown.label && (
              <p className="text-[clamp(18px,2.4vw,40px)] font-medium opacity-90">
                {countdown.label}
              </p>
            )}
            <p className="mt-2 font-mono text-[clamp(64px,11vw,200px)] leading-none font-bold tabular-nums">
              {formatClock(Math.max(0, countdownLeft))}
            </p>
          </div>
        </div>
      )}

      {!pureBlack && speakerTimer && (
        <div
          className={`pointer-events-none absolute top-5 right-5 z-[68] rounded-2xl px-5 py-3 font-mono text-[clamp(22px,2.6vw,48px)] font-bold tabular-nums text-white shadow-xl ${
            speakerLeft <= 0
              ? 'mimbar-pulse bg-red-600'
              : speakerLeft <= 60_000
                ? 'bg-amber-600/95'
                : 'bg-black/60'
          }`}
        >
          {speakerLeft <= 0 ? 'WAKTU HABIS' : formatClock(speakerLeft)}
        </div>
      )}

      {!pureBlack && ticker && <Ticker text={ticker.text} speed={ticker.speed} />}
    </>
  )
}
