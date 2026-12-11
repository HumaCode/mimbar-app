import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  downloadViaTempDir,
  findDownloadedByTag,
} from '../../src/main/infrastructure/media-file-utils'
import { detectLinkSource } from '../../src/main/infrastructure/media-link-service'

let dir: string

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'mimbar-dl-'))
})

afterEach(async () => {
  await rm(dir, { recursive: true, force: true })
})

describe('downloadViaTempDir', () => {
  it('memindahkan file jadi ke folder unduhan dan membersihkan folder sementara', async () => {
    const result = await downloadViaTempDir({
      downloadsDir: dir,
      tag: 'hd-abc',
      run: async (tempDir) => {
        await writeFile(join(tempDir, 'Judul [hd-abc].f137.mp4'), 'potongan')
        await writeFile(join(tempDir, 'Judul [hd-abc].mp4'), 'lengkap')
      },
    })

    expect(result.name).toBe('Judul [hd-abc].mp4')
    expect(await readdir(dir)).toEqual(['Judul [hd-abc].mp4'])
  })

  it('tidak meninggalkan file setengah jadi saat unduhan gagal', async () => {
    await expect(
      downloadViaTempDir({
        downloadsDir: dir,
        tag: 'hd-abc',
        run: async (tempDir) => {
          await writeFile(join(tempDir, 'Judul [hd-abc].mp4'), 'setengah')
          throw new Error('koneksi putus')
        },
      }),
    ).rejects.toThrow('koneksi putus')

    expect(await readdir(dir)).toEqual([])
    expect(await findDownloadedByTag(dir, 'hd-abc')).toBeNull()
  })

  it('resetTempDir membuang sisa percobaan sebelumnya', async () => {
    const result = await downloadViaTempDir({
      downloadsDir: dir,
      tag: 'vid',
      run: async (tempDir, resetTempDir) => {
        await writeFile(join(tempDir, 'Lama [vid].webm'), 'rusak')
        await resetTempDir()
        await writeFile(join(tempDir, 'Baru [vid].m4a'), 'ok')
      },
    })
    expect(result.name).toBe('Baru [vid].m4a')
    expect(await readdir(dir)).toEqual(['Baru [vid].m4a'])
  })

  it('gagal bila tidak ada file lengkap yang dihasilkan', async () => {
    await expect(
      downloadViaTempDir({
        downloadsDir: dir,
        tag: 'x',
        run: async (tempDir) => {
          await writeFile(join(tempDir, 'A [x].mp4.part'), '...')
        },
      }),
    ).rejects.toThrow('tidak ditemukan')
    expect(await readdir(dir)).toEqual([])
  })
})

describe('findDownloadedByTag', () => {
  it('mengabaikan sisa unduhan lama yang belum jadi', async () => {
    await writeFile(join(dir, 'A [hd-1].f137.mp4'), '')
    await writeFile(join(dir, 'A [hd-1].mp4.part'), '')
    await writeFile(join(dir, 'A [hd-1].mp4.ytdl'), '')
    expect(await findDownloadedByTag(dir, 'hd-1')).toBeNull()

    await writeFile(join(dir, 'A [hd-1].mp4'), '')
    expect((await findDownloadedByTag(dir, 'hd-1'))?.name).toBe('A [hd-1].mp4')
  })
})

describe('detectLinkSource', () => {
  it('mengembalikan URL yang sudah dinormalisasi untuk diteruskan ke yt-dlp', () => {
    const tiktok = detectLinkSource('  tiktok.com/@akun/video/123  ')
    expect(tiktok?.kind).toBe('tiktok')
    expect(tiktok?.url).toBe('https://tiktok.com/@akun/video/123')

    const ig = detectLinkSource('https://www.instagram.com/reel/abc/')
    expect(ig?.url.startsWith('https://')).toBe(true)
  })

  it('menolak ID Google Drive yang berisi karakter path', () => {
    expect(detectLinkSource('https://drive.google.com/uc?id=../../evil')).toBeNull()
    expect(detectLinkSource('https://drive.google.com/uc?id=abc_DEF-123')?.id).toBe('abc_DEF-123')
  })
})
