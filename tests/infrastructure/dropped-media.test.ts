import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { fromMediaUrl, mediaPathRegistry } from '../../src/main/infrastructure/media-protocol'
import { authorizeDroppedMaterial } from '../../src/main/ipc/dialog-handlers'

let dir: string

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'mimbar-drop-'))
})

afterEach(async () => {
  await rm(dir, { recursive: true, force: true })
})

describe('authorizeDroppedMaterial', () => {
  it('mengizinkan PDF, gambar, dan video yang ada', async () => {
    for (const [name, type] of [
      ['paparan.pdf', 'pdf'],
      ['foto.JPG', 'image'],
      ['klip.mp4', 'video'],
    ] as const) {
      const filePath = join(dir, name)
      await writeFile(filePath, 'x')
      const result = await authorizeDroppedMaterial(filePath)
      expect(result?.mediaType).toBe(type)
      expect(result?.fileName).toBe(name)
      expect(fromMediaUrl(result!.location)).toBe(filePath)
      expect(mediaPathRegistry.isAuthorized(filePath)).toBe(true)
    }
  })

  it('menolak format lain, folder, file yang tidak ada, dan input bukan string', async () => {
    const exe = join(dir, 'setup.exe')
    await writeFile(exe, 'x')
    const folder = join(dir, 'materi.pdf')
    await mkdir(folder)

    expect(await authorizeDroppedMaterial(exe)).toBeNull()
    expect(mediaPathRegistry.isAuthorized(exe)).toBe(false)
    expect(await authorizeDroppedMaterial(folder)).toBeNull()
    expect(await authorizeDroppedMaterial(join(dir, 'hilang.pdf'))).toBeNull()
    expect(await authorizeDroppedMaterial({ path: exe })).toBeNull()
    expect(await authorizeDroppedMaterial('')).toBeNull()
  })
})
