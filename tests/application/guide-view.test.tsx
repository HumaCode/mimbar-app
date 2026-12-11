import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

describe('GuideView', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('memuat checklist, bagian interaktif, dan fitur-fitur terbaru', async () => {
    vi.stubGlobal('window', {
      location: { search: '' },
      localStorage: { getItem: () => null, setItem: () => undefined, removeItem: () => undefined },
    })
    const { GuideView } = await import('@/presentation/features/guide/GuideView')
    const html = renderToStaticMarkup(createElement(GuideView, { onNavigate: () => undefined }))

    for (const text of [
      'Checklist Persiapan Acara',
      'Coba Mode Tata Letak',
      'Fitur Tayangan Opsional',
      'Kosongkan',
      'Seret file',
      'video banner bergerak',
      'pindai QR code',
      'Blank Darurat',
      'Kendala Umum',
    ]) {
      expect(html).toContain(text)
    }
  })
})
