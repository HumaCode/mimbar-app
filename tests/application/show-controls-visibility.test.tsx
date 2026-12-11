import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SHOW_STORAGE_KEY, type ShowFeatures } from '@/presentation/store/show-state'

/** Render panel dengan pilihan fitur tersimpan seperti setelah diatur di Pengaturan. */
async function renderWithFeatures(features: Partial<ShowFeatures>): Promise<string> {
  vi.resetModules()
  const data = new Map<string, string>([[SHOW_STORAGE_KEY, JSON.stringify({ features })]])
  vi.stubGlobal('window', {
    location: { search: '' },
    localStorage: {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      removeItem: (k: string) => void data.delete(k),
    },
  })
  const { ShowControlsPanel } =
    await import('@/presentation/features/show-controls/ShowControlsPanel')
  return renderToStaticMarkup(createElement(ShowControlsPanel))
}

describe('ShowControlsPanel', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('tidak menampilkan apa pun bila semua fitur nonaktif', async () => {
    expect(await renderWithFeatures({})).toBe('')
  })

  it('kartu Teks Berjalan tampil hanya bila fiturnya aktif', async () => {
    expect(await renderWithFeatures({ ticker: true })).toContain('Teks Berjalan')
    expect(await renderWithFeatures({ ticker: false })).toBe('')
  })

  it('fitur lain aktif tidak ikut memunculkan kartu Teks Berjalan', async () => {
    const html = await renderWithFeatures({ ticker: false, countdown: true })
    expect(html).toContain('Hitung Mundur')
    expect(html).not.toContain('Teks Berjalan')
  })
})
