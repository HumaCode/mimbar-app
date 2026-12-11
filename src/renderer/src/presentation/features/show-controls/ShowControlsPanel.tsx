import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNow } from '../../components/OutputOverlay'
import { formatClock, speakerRemaining } from '../../store/show-state'
import { useStageStore } from '../../store/stage.store'

const btn =
  'cursor-pointer rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-surface)] px-2.5 py-1.5 text-xs font-medium transition-transform hover:bg-[var(--mimbar-border)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-45'
const btnAccent =
  'cursor-pointer rounded-lg bg-[var(--mimbar-accent)] px-3 py-1.5 text-xs font-semibold text-white transition-transform hover:opacity-90 active:scale-95 disabled:cursor-not-allowed disabled:opacity-45'
const btnDanger =
  'cursor-pointer rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition-transform hover:opacity-90 active:scale-95'
const input =
  'min-w-0 flex-1 rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-bg)] px-2.5 py-1.5 text-xs outline-none focus:border-[var(--mimbar-accent)]'

function Card({ title, live, children }: { title: string; live?: boolean; children: ReactNode }) {
  return (
    <div
      className={`flex min-w-64 flex-1 flex-col gap-2.5 rounded-2xl border bg-[var(--mimbar-card)] p-4 ${
        live
          ? 'border-[var(--mimbar-accent)] ring-2 ring-[var(--mimbar-accent-soft)]'
          : 'border-[var(--mimbar-border)]'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{title}</h3>
        {live && (
          <span className="rounded-full bg-[var(--mimbar-accent)] px-2 py-0.5 text-[10px] font-semibold text-white">
            ● Tayang
          </span>
        )}
      </div>
      {children}
    </div>
  )
}

/** Input teks yang baru disimpan ke store saat selesai diketik (tidak tiap huruf ke output). */
export function useDraft(value: string): [string, (next: string) => void] {
  const [draft, setDraft] = useState(value)
  const [source, setSource] = useState(value)
  if (source !== value) {
    setSource(value)
    setDraft(value)
  }
  return [draft, setDraft]
}

function BlankFreezeCard() {
  const show = useStageStore((state) => state.show)
  const toggleBlank = useStageStore((state) => state.toggleBlank)
  const toggleFreeze = useStageStore((state) => state.toggleFreeze)
  return (
    <Card title="Layar Darurat" live={show.blank || show.freeze}>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={toggleBlank}
          className={show.blank ? btnDanger : btn}
          title="Pintasan: B"
        >
          {show.blank ? '■ Matikan Blank (B)' : 'Blank (B)'}
        </button>
        <button
          type="button"
          onClick={toggleFreeze}
          className={show.freeze ? btnDanger : btn}
          title="Pintasan: Z"
        >
          {show.freeze ? '❄ Lepas Freeze (Z)' : 'Freeze (Z)'}
        </button>
      </div>
      <p className="text-[11px] leading-relaxed text-[var(--mimbar-text-muted)]">
        <strong>Blank</strong> menutup output dengan{' '}
        {show.blankMode === 'black' ? 'layar hitam' : 'latar/banner'}. <strong>Freeze</strong>{' '}
        menahan tampilan output selagi Anda mengganti materi di sini.
      </p>
    </Card>
  )
}

function TickerCard() {
  const show = useStageStore((state) => state.show)
  const setTickerText = useStageStore((state) => state.setTickerText)
  const setTickerSpeed = useStageStore((state) => state.setTickerSpeed)
  const setTickerVisible = useStageStore((state) => state.setTickerVisible)
  const [draft, setDraft] = useDraft(show.tickerText)
  const live = show.tickerVisible && Boolean(show.tickerText.trim())

  return (
    <Card title="Teks Berjalan" live={live}>
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          setTickerText(draft)
          setTickerVisible(Boolean(draft.trim()))
        }}
      >
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={() => setTickerText(draft)}
          placeholder="Mis. Selamat datang di Seminar Nasional 2026…"
          maxLength={500}
          className={input}
        />
        <button type="submit" className={btnAccent} disabled={!draft.trim()}>
          Tayangkan
        </button>
      </form>
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={show.tickerSpeed}
          onChange={(event) => setTickerSpeed(event.target.value as 'slow' | 'normal' | 'fast')}
          className="rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-bg)] px-2 py-1.5 text-xs"
          aria-label="Kecepatan teks berjalan"
        >
          <option value="slow">Lambat</option>
          <option value="normal">Sedang</option>
          <option value="fast">Cepat</option>
        </select>
        <button
          type="button"
          className={btn}
          disabled={!show.tickerVisible}
          onClick={() => setTickerVisible(false)}
        >
          Sembunyikan
        </button>
      </div>
    </Card>
  )
}

function CountdownCard() {
  const show = useStageStore((state) => state.show)
  const setCountdownLabel = useStageStore((state) => state.setCountdownLabel)
  const startCountdown = useStageStore((state) => state.startCountdown)
  const adjustCountdown = useStageStore((state) => state.adjustCountdown)
  const stopCountdown = useStageStore((state) => state.stopCountdown)
  const [label, setLabel] = useDraft(show.countdownLabel)
  const [minutes, setMinutes] = useState(5)
  const running = show.countdownEndsAt !== null
  const now = useNow(running, 500)
  const left = running ? Math.max(0, (show.countdownEndsAt ?? 0) - now) : minutes * 60_000

  return (
    <Card title="Hitung Mundur" live={running}>
      <input
        value={label}
        onChange={(event) => setLabel(event.target.value)}
        onBlur={() => setCountdownLabel(label)}
        placeholder="Mis. Sesi berikutnya dimulai dalam"
        maxLength={120}
        className={input}
        aria-label="Judul hitung mundur"
      />
      <div className="flex items-center gap-3">
        <span className="font-mono text-2xl font-bold tabular-nums">{formatClock(left)}</span>
        {!running && (
          <label className="flex items-center gap-1.5 text-xs text-[var(--mimbar-text-muted)]">
            <input
              type="number"
              min={1}
              max={300}
              value={minutes}
              onChange={(event) =>
                setMinutes(Math.min(300, Math.max(1, Number(event.target.value) || 1)))
              }
              className="w-16 rounded-lg border border-[var(--mimbar-border)] bg-[var(--mimbar-bg)] px-2 py-1 text-xs"
            />
            menit
          </label>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {running ? (
          <>
            <button type="button" className={btn} onClick={() => adjustCountdown(-1)}>
              −1 mnt
            </button>
            <button type="button" className={btn} onClick={() => adjustCountdown(1)}>
              +1 mnt
            </button>
            <button type="button" className={btnDanger} onClick={stopCountdown}>
              Hentikan
            </button>
          </>
        ) : (
          <button
            type="button"
            className={btnAccent}
            onClick={() => {
              setCountdownLabel(label)
              startCountdown(minutes)
            }}
          >
            Mulai & tayangkan
          </button>
        )}
      </div>
    </Card>
  )
}

function SpeakerTimerCard() {
  const show = useStageStore((state) => state.show)
  const setSpeakerDuration = useStageStore((state) => state.setSpeakerDuration)
  const startSpeakerTimer = useStageStore((state) => state.startSpeakerTimer)
  const pauseSpeakerTimer = useStageStore((state) => state.pauseSpeakerTimer)
  const resetSpeakerTimer = useStageStore((state) => state.resetSpeakerTimer)
  const adjustSpeakerTimer = useStageStore((state) => state.adjustSpeakerTimer)
  const setSpeakerShowOnOutput = useStageStore((state) => state.setSpeakerShowOnOutput)
  const running = show.speakerEndsAt !== null
  const now = useNow(running, 250)
  const left = speakerRemaining(show, now)
  const notifiedRef = useRef(false)

  // Bunyi singkat sekali di laptop operator saat waktu habis.
  useEffect(() => {
    if (running && left <= 0 && !notifiedRef.current) {
      notifiedRef.current = true
      try {
        const ctx = new AudioContext()
        const osc = ctx.createOscillator()
        osc.frequency.value = 880
        osc.connect(ctx.destination)
        osc.start()
        osc.stop(ctx.currentTime + 0.35)
        osc.onended = () => void ctx.close()
      } catch {
        // Abaikan bila audio tidak tersedia
      }
    }
    if (left > 0) notifiedRef.current = false
  }, [left, running])

  const tone =
    left <= 0 ? 'text-red-600' : left <= 60_000 ? 'text-amber-600' : 'text-[var(--mimbar-text)]'

  return (
    <Card title="Timer Pembicara" live={running && show.speakerShowOnOutput}>
      <div className={`font-mono text-4xl font-bold tabular-nums ${tone}`}>
        {left <= 0 && running ? `WAKTU HABIS ${formatClock(left)}` : formatClock(left)}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {[5, 10, 15, 20, 30].map((min) => (
          <button
            key={min}
            type="button"
            className={`${btn} ${show.speakerDurationMs === min * 60_000 ? 'ring-2 ring-[var(--mimbar-accent)]' : ''}`}
            onClick={() => setSpeakerDuration(min)}
          >
            {min}m
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {running ? (
          <button type="button" className={btn} onClick={pauseSpeakerTimer}>
            Jeda
          </button>
        ) : (
          <button type="button" className={btnAccent} onClick={startSpeakerTimer}>
            Mulai
          </button>
        )}
        <button type="button" className={btn} onClick={() => adjustSpeakerTimer(-1)}>
          −1 mnt
        </button>
        <button type="button" className={btn} onClick={() => adjustSpeakerTimer(1)}>
          +1 mnt
        </button>
        <button type="button" className={btn} onClick={resetSpeakerTimer}>
          Reset
        </button>
      </div>
      <label className="flex items-center gap-2 text-xs text-[var(--mimbar-text-muted)]">
        <input
          type="checkbox"
          checked={show.speakerShowOnOutput}
          onChange={(event) => setSpeakerShowOnOutput(event.target.checked)}
          className="accent-[var(--mimbar-accent)]"
        />
        Tampilkan timer di layar output (pojok kanan atas)
      </label>
    </Card>
  )
}

/** Kontrol fitur tayangan opsional; hanya fitur yang diaktifkan di Pengaturan yang muncul. */
export function ShowControlsPanel() {
  const features = useStageStore((state) => state.show.features)
  if (!features.blankFreeze && !features.ticker && !features.countdown && !features.speakerTimer) {
    return null
  }
  return (
    <section aria-label="Kontrol tayangan" className="mb-5 flex flex-wrap gap-3">
      {features.blankFreeze && <BlankFreezeCard />}
      {features.speakerTimer && <SpeakerTimerCard />}
      {features.countdown && <CountdownCard />}
      {features.ticker && <TickerCard />}
    </section>
  )
}
