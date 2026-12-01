import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { MemoryPresetRepository } from '@/infrastructure/persistence/memory-preset-repository'
import {
  fromMediaUrl,
  getMimeType,
  MediaPathRegistry,
  toMediaUrl,
} from '../../src/main/infrastructure/media-protocol'

describe('Infrastruktur Media & Persistensi', () => {
  it('mengonversi path lokal ke media:// dan memvalidasi daftar izin', () => {
    const registry = new MediaPathRegistry()
    const rawPath = 'C:/acara/paparan.pdf'
    const mediaUrl = registry.authorize(rawPath)

    expect(mediaUrl.startsWith('media://local/file?')).toBe(true)
    expect(fromMediaUrl(mediaUrl)).toBe(resolve(rawPath))
    expect(registry.isAuthorized(rawPath)).toBe(true)
    expect(registry.isAuthorized('C:/acara/rahasia.pdf')).toBe(false)
    expect(toMediaUrl(rawPath)).toBe(mediaUrl)
    expect(getMimeType('materi.pdf')).toBe('application/pdf')
    expect(getMimeType('video.mp4')).toBe('video/mp4')
  })

  it('menyimpan, memuat, dan menghapus preset di MemoryPresetRepository', async () => {
    const repo = new MemoryPresetRepository()
    await repo.save({
      id: 'p1',
      name: 'Forum Pagi',
      updatedAt: '2026-12-01T08:00:00.000Z',
      slots: [],
      audioChannel: { volume: 80, loop: true },
    })

    const list = await repo.list()
    expect(list).toHaveLength(1)
    expect(list[0].name).toBe('Forum Pagi')

    const loaded = await repo.load('p1')
    expect(loaded?.id).toBe('p1')

    await repo.remove('p1')
    expect(await repo.load('p1')).toBeNull()
  })
})

