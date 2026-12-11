import { createHash } from 'node:crypto'
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  BinaryChecksumError,
  downloadBinaryOnce,
  parseSha256Sums,
  ytDlpChecksumLoader,
} from '../../src/main/infrastructure/youtube-service'

const sha = (text: string) => createHash('sha256').update(text).digest('hex')
const respond = (body: string, status = 200) =>
  (async () => new Response(body, { status })) as unknown as typeof fetch

let dir: string
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'mimbar-bin-'))
})
afterEach(async () => {
  await rm(dir, { recursive: true, force: true })
})

describe('verifikasi checksum biner yt-dlp / ffmpeg', () => {
  it('membaca SHA2-256SUMS resmi yt-dlp', () => {
    const sums = [
      `${'a'.repeat(64)}  yt-dlp`,
      `${'B'.repeat(64)}  yt-dlp.exe`,
      `${'c'.repeat(64)}  yt-dlp.tar.gz`,
    ].join('\n')
    expect(parseSha256Sums(sums, 'yt-dlp.exe')).toBe('b'.repeat(64))
    expect(parseSha256Sums(sums, 'yt-dlp')).toBe('a'.repeat(64))
    expect(parseSha256Sums(sums, 'yt-dlp_linux')).toBeNull()
    expect(parseSha256Sums('bukan checksum', 'yt-dlp')).toBeNull()
  })

  it('memasang biner hanya bila checksum cocok', async () => {
    const target = join(dir, 'yt-dlp.exe')
    await downloadBinaryOnce(
      target,
      'https://x/yt',
      'gagal',
      async () => sha('BINER'),
      respond('BINER'),
    )
    expect(await readFile(target, 'utf8')).toBe('BINER')
  })

  it('menolak biner yang isinya berbeda dan tidak meninggalkan sisa file', async () => {
    const target = join(dir, 'ffmpeg.exe')
    await expect(
      downloadBinaryOnce(
        target,
        'https://x/ff',
        'gagal',
        async () => sha('ASLI'),
        respond('PALSU'),
      ),
    ).rejects.toBeInstanceOf(BinaryChecksumError)
    expect(await readdir(dir)).toEqual([])
  })

  it('tidak mengunduh bila checksum resmi tidak bisa diambil', async () => {
    const target = join(dir, 'yt-dlp')
    const loader = ytDlpChecksumLoader('yt-dlp', respond('', 404))
    await expect(
      downloadBinaryOnce(target, 'https://x/yt', 'gagal', loader, respond('BINER')),
    ).rejects.toThrow('checksum')
    expect(await readdir(dir)).toEqual([])
  })

  it('loader yt-dlp mengambil digest untuk aset yang tepat', async () => {
    const loader = ytDlpChecksumLoader(
      'yt-dlp.exe',
      respond(`${sha('A')}  yt-dlp\n${sha('B')}  yt-dlp.exe\n`),
    )
    expect(await loader()).toBe(sha('B'))
  })
})
