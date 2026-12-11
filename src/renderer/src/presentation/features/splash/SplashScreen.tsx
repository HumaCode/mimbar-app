import { useEffect, useRef, useState, type CSSProperties } from 'react'

/** Lama splash tampil sebelum mulai memudar (ms). */
const SPLASH_DURATION = 3200
/** Lama animasi memudar keluar (ms). */
const SPLASH_EXIT = 600
const LAYOUT_STEP = 650

type Rect = [x: number, y: number, w: number, h: number]

const GAP = 4
const LAYOUTS: { label: string; tiles: Rect[] }[] = [
  {
    label: 'Layar Tunggal',
    tiles: [
      [0, 0, 100, 100],
      [50, 50, 0, 0],
      [50, 50, 0, 0],
      [50, 50, 0, 0],
    ],
  },
  {
    label: 'Kolom Sejajar',
    tiles: [
      [0, 0, 32, 100],
      [34, 0, 32, 100],
      [68, 0, 32, 100],
      [100, 50, 0, 0],
    ],
  },
  {
    label: 'Grid',
    tiles: [
      [0, 0, 49, 48],
      [51, 0, 49, 48],
      [0, 52, 49, 48],
      [51, 52, 49, 48],
    ],
  },
  {
    label: 'Sorot Utama',
    tiles: [
      [0, 0, 66, 100],
      [68, 0, 32, 31],
      [68, 34.5, 32, 31],
      [68, 69, 32, 31],
    ],
  },
]

const TILE_TONES = ['#f9f8f4', '#dceae6', '#cfe0db', '#e8f1ee']
const TITLE = 'MIMBAR'

/** Bentuk geometris dekoratif di tepi layar (jauh dari emblem di tengah). */
const SHAPES: Array<{
  kind: 'square' | 'circle' | 'plus' | 'triangle' | 'slide'
  top: string
  left: string
  size: number
  delay: number
  duration: number
}> = [
  { kind: 'slide', top: '12%', left: '8%', size: 92, delay: 0, duration: 14 },
  { kind: 'circle', top: '70%', left: '12%', size: 54, delay: -3, duration: 11 },
  { kind: 'plus', top: '24%', left: '30%', size: 26, delay: -1, duration: 9 },
  { kind: 'square', top: '78%', left: '36%', size: 34, delay: -5, duration: 13 },
  { kind: 'triangle', top: '16%', left: '74%', size: 46, delay: -2, duration: 12 },
  { kind: 'slide', top: '66%', left: '82%', size: 110, delay: -6, duration: 16 },
  { kind: 'plus', top: '48%', left: '91%', size: 22, delay: -4, duration: 10 },
  { kind: 'circle', top: '8%', left: '52%', size: 18, delay: -7, duration: 9 },
  { kind: 'square', top: '40%', left: '4%', size: 24, delay: -2.5, duration: 10 },
]

const PARTICLES = Array.from({ length: 18 }, (_, i) => ({
  left: (i * 53) % 100,
  size: 3 + ((i * 7) % 5),
  delay: (i * 0.37) % 4,
  duration: 5 + ((i * 3) % 5),
}))

export function SplashScreen({ onDone }: { onDone: () => void }) {
  const [layoutIndex, setLayoutIndex] = useState(0)
  const [leaving, setLeaving] = useState(false)
  const [version, setVersion] = useState<string | null>(null)
  const [tilt, setTilt] = useState({ x: 0, y: 0 })
  const doneRef = useRef(onDone)
  useEffect(() => {
    doneRef.current = onDone
  }, [onDone])

  const leave = useRef<() => void>(() => undefined)

  useEffect(() => {
    let finished = false
    const timers: ReturnType<typeof setTimeout>[] = []

    leave.current = () => {
      if (finished) return
      finished = true
      setLeaving(true)
      timers.push(setTimeout(() => doneRef.current(), SPLASH_EXIT))
    }

    for (let i = 1; i < LAYOUTS.length; i += 1) {
      timers.push(setTimeout(() => setLayoutIndex(i), 450 + i * LAYOUT_STEP))
    }
    timers.push(setTimeout(() => leave.current(), SPLASH_DURATION))

    // Tahan pintasan keyboard aplikasi selama splash; tombol apa pun melewati splash.
    const onKey = (event: KeyboardEvent) => {
      event.preventDefault()
      event.stopImmediatePropagation()
      if (event.type === 'keydown') leave.current()
    }
    window.addEventListener('keydown', onKey, true)
    window.addEventListener('keyup', onKey, true)

    return () => {
      timers.forEach(clearTimeout)
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener('keyup', onKey, true)
    }
  }, [])

  useEffect(() => {
    void window.mimbarApi
      ?.getAppVersion()
      .then(setVersion)
      .catch(() => undefined)
  }, [])

  const layout = LAYOUTS[layoutIndex]

  return (
    <div
      role="dialog"
      aria-label="Memuat MIMBAR"
      className={`mimbar-splash${leaving ? ' mimbar-splash--leaving' : ''}`}
      style={{ '--splash-duration': `${SPLASH_DURATION}ms` } as CSSProperties}
      onClick={() => leave.current()}
      onMouseMove={(event) => {
        const { innerWidth, innerHeight } = window
        setTilt({
          x: (event.clientX / innerWidth - 0.5) * 2,
          y: (event.clientY / innerHeight - 0.5) * 2,
        })
      }}
    >
      <div className="mimbar-splash__blob mimbar-splash__blob--a" />
      <div className="mimbar-splash__blob mimbar-splash__blob--b" />
      <div className="mimbar-splash__blob mimbar-splash__blob--c" />
      <div className="mimbar-splash__rays" />
      <div className="mimbar-splash__grid" />

      {SHAPES.map((shape, i) => (
        <span
          key={`shape-${i}`}
          className={`mimbar-splash__shape mimbar-splash__shape--${shape.kind}`}
          style={{
            top: shape.top,
            left: shape.left,
            width: shape.size,
            height: shape.kind === 'slide' ? shape.size * 0.62 : shape.size,
            animationDelay: `${shape.delay}s`,
            animationDuration: `${shape.duration}s`,
          }}
        />
      ))}

      <svg
        className="mimbar-splash__waves"
        viewBox="0 0 1440 200"
        preserveAspectRatio="none"
        aria-hidden
      >
        <path
          className="mimbar-splash__wave mimbar-splash__wave--back"
          d="M0 120 C 240 60 480 180 720 120 C 960 60 1200 180 1440 120 L 1440 200 L 0 200 Z"
        />
        <path
          className="mimbar-splash__wave mimbar-splash__wave--front"
          d="M0 150 C 240 110 480 190 720 150 C 960 110 1200 190 1440 150 L 1440 200 L 0 200 Z"
        />
      </svg>

      {PARTICLES.map((p, i) => (
        <span
          key={i}
          className="mimbar-splash__particle"
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
          }}
        />
      ))}

      <div className="mimbar-splash__center">
        <div
          className="mimbar-splash__emblem"
          style={{
            transform: `perspective(700px) rotateY(${tilt.x * 10}deg) rotateX(${-tilt.y * 8}deg)`,
          }}
        >
          <span className="mimbar-splash__ring" />
          <span className="mimbar-splash__ring mimbar-splash__ring--late" />

          <div className="mimbar-splash__screen">
            {layout.tiles.map(([x, y, w, h], i) => {
              const hidden = w === 0 || h === 0
              return (
                <div
                  key={i}
                  className="mimbar-splash__tile"
                  style={{
                    left: `calc(${x}% + ${hidden ? 0 : GAP / 2}px)`,
                    top: `calc(${y}% + ${hidden ? 0 : GAP / 2}px)`,
                    width: `calc(${w}% - ${hidden ? 0 : GAP}px)`,
                    height: `calc(${h}% - ${hidden ? 0 : GAP}px)`,
                    opacity: hidden ? 0 : 1,
                    background: TILE_TONES[i],
                  }}
                >
                  {!hidden && <span className="mimbar-splash__tile-bar" />}
                </div>
              )
            })}
          </div>
          <div className="mimbar-splash__stand" />
          <div className="mimbar-splash__podium" />
        </div>

        <h1 className="mimbar-splash__title" aria-label={TITLE}>
          {TITLE.split('').map((letter, i) => (
            <span key={i} style={{ animationDelay: `${0.25 + i * 0.07}s` }} aria-hidden>
              {letter}
            </span>
          ))}
        </h1>
        <p className="mimbar-splash__subtitle">Multimedia Interaktif Manajemen Bahan Acara Resmi</p>

        <p key={layout.label} className="mimbar-splash__layout-label">
          {layout.label}
        </p>
      </div>

      <div className="mimbar-splash__footer">
        <div className="mimbar-splash__progress">
          <span />
        </div>
        <p>Klik atau tekan tombol apa saja untuk melewati</p>
      </div>

      {version && <span className="mimbar-splash__version">v{version}</span>}
    </div>
  )
}
