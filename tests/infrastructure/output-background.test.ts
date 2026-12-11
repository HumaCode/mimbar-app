import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { isVideoBackground } from '@/presentation/components/OutputBackdrop'
import {
  fromMediaUrl,
  mediaPathRegistry,
  toMediaUrl,
} from '../../src/main/infrastructure/media-protocol'
import {
  backgroundMediaType,
  OutputBackgroundStore,
} from '../../src/main/infrastructure/output-background-store'

describe('isVideoBackground', () => {
  it('mengenali video dari URL media:// dan data:', () => {
    expect(isVideoBackground(toMediaUrl('C:/acara/banner.mp4'))).toBe(true)
    expect(isVideoBackground(toMediaUrl('C:/acara/banner.WEBM'))).toBe(true)
    expect(isVideoBackground('data:video/mp4;base64,AAAA')).toBe(true)
  })

  it('menganggap gambar dan wallpaper data:image sebagai bukan video', () => {
    expect(isVideoBackground(toMediaUrl('C:/acara/latar.jpg'))).toBe(false)
    expect(isVideoBackground('data:image/png;base64,AAAA')).toBe(false)
  })
})

describe('backgroundMediaType', () => {
  it('membedakan gambar, video, dan format tak didukung', () => {
    expect(backgroundMediaType('a.png')).toBe('image')
    expect(backgroundMediaType('a.MP4')).toBe('video')
    expect(backgroundMediaType('a.pdf')).toBeNull()
  })
})

describe('OutputBackgroundStore', () => {
  let dir: string

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'mimbar-bg-'))
  })

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true })
  })

  it('menyimpan pilihan dan mengizinkan ulang file saat dimuat (setelah restart)', async () => {
    const video = join(dir, 'banner.mp4')
    await writeFile(video, 'video')
    const store = new OutputBackgroundStore(join(dir, 'settings', 'output-background.json'))

    await store.save(video)
    const loaded = await store.load()

    expect(loaded?.mediaType).toBe('video')
    expect(fromMediaUrl(loaded!.location)).toBe(video)
    expect(mediaPathRegistry.isAuthorized(video)).toBe(true)
  })

  it('mengembalikan null bila file sudah dihapus atau pilihan direset', async () => {
    const image = join(dir, 'latar.png')
    await writeFile(image, 'img')
    const store = new OutputBackgroundStore(join(dir, 'output-background.json'))

    await store.save(image)
    await rm(image)
    expect(await store.load()).toBeNull()

    await writeFile(image, 'img')
    await store.save(image)
    await store.clear()
    expect(await store.load()).toBeNull()
  })
})
