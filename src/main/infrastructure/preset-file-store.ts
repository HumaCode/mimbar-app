import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'

const presetSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  updatedAt: z.string(),
  layoutMode: z.enum(['single', 'columns', 'grid', 'spotlight']).optional(),
  slots: z.array(
    z.object({
      id: z.string().min(1),
      name: z.string().min(1),
      active: z.boolean(),
      volume: z.number().min(0).max(100),
      page: z.number().int().min(1),
      media: z
        .object({
          type: z.enum(['video', 'image', 'pdf']),
          fileName: z.string().min(1),
          location: z.string().min(1),
          totalPages: z.number().int().min(1).optional(),
        })
        .optional(),
    }),
  ),
  audioChannel: z.object({
    track: z
      .object({
        fileName: z.string().min(1),
        location: z.string().min(1),
      })
      .optional(),
    playlist: z
      .array(
        z.object({
          fileName: z.string().min(1),
          location: z.string().min(1),
        }),
      )
      .optional(),
    currentTrackIndex: z.number().int().min(0).optional(),
    volume: z.number().min(0).max(100),
    loop: z.boolean(),
  }),
  // Opsional agar preset lama (tanpa pengaturan tayangan) tetap valid.
  show: z
    .object({
      tickerText: z.string().max(500).optional(),
      tickerSpeed: z.enum(['slow', 'normal', 'fast']).optional(),
      countdownLabel: z.string().max(120).optional(),
      speakerDurationMs: z
        .number()
        .min(60_000)
        .max(5 * 3_600_000)
        .optional(),
      speakerShowOnOutput: z.boolean().optional(),
      blankMode: z.enum(['black', 'background']).optional(),
    })
    .optional(),
})

export type StoredPreset = z.infer<typeof presetSchema>

export class PresetFileStore {
  private readonly baseDir: string

  constructor(baseDir: string) {
    this.baseDir = baseDir
  }

  async list(): Promise<StoredPreset[]> {
    await mkdir(this.baseDir, { recursive: true })
    const entries = await readdir(this.baseDir, { withFileTypes: true })
    const jsonEntries = entries.filter((entry) => entry.isFile() && entry.name.endsWith('.json'))

    const loaded = await Promise.all(
      jsonEntries.map(async (entry) => {
        try {
          const raw = await readFile(join(this.baseDir, entry.name), 'utf-8')
          const parsed = presetSchema.safeParse(JSON.parse(raw))
          return parsed.success ? parsed.data : null
        } catch {
          // Abaikan file preset yang rusak agar preset lain tetap terbaca
          return null
        }
      }),
    )

    const presets = loaded.filter((item): item is StoredPreset => item !== null)
    return presets.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  }

  async save(rawPreset: unknown): Promise<void> {
    const preset = presetSchema.parse(rawPreset)
    await mkdir(this.baseDir, { recursive: true })
    const filePath = this.resolvePresetPath(preset.id)
    await writeFile(filePath, JSON.stringify(preset, null, 2), 'utf-8')
  }

  async load(id: string): Promise<StoredPreset | null> {
    try {
      const raw = await readFile(this.resolvePresetPath(id), 'utf-8')
      const parsed = presetSchema.safeParse(JSON.parse(raw))
      return parsed.success ? parsed.data : null
    } catch {
      return null
    }
  }

  async remove(id: string): Promise<void> {
    await rm(this.resolvePresetPath(id), { force: true })
  }

  private resolvePresetPath(id: string): string {
    const safeId = id.replaceAll(/[^a-zA-Z0-9_-]/g, '_')
    return join(this.baseDir, `${safeId}.json`)
  }
}
