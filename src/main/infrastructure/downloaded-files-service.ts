import { copyFile, mkdir, readdir, rm, stat } from 'node:fs/promises'
import { basename, extname, join, resolve } from 'node:path'
import { BrowserWindow, dialog } from 'electron'
import { fromMediaUrl, mediaPathRegistry } from './media-protocol'
import type { PresetFileStore } from './preset-file-store'

export type DownloadedFileCategory = 'materi' | 'video' | 'audio'

export interface DownloadedFileItem {
  id: string
  fileName: string
  location: string
  category: DownloadedFileCategory
  mediaType: 'pdf' | 'image' | 'video' | 'audio'
  sizeBytes: number
  updatedAt: string
}

export interface DownloadedFolder {
  id: string
  name: string
  kind: 'preset' | 'all'
  files: DownloadedFileItem[]
}

function classifyByExtension(fileName: string): {
  category: DownloadedFileCategory
  mediaType: 'pdf' | 'image' | 'video' | 'audio'
} {
  const ext = extname(fileName).toLowerCase()
  if (ext === '.pdf') {
    return { category: 'materi', mediaType: 'pdf' }
  }
  if (['.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp', '.svg'].includes(ext)) {
    return { category: 'materi', mediaType: 'image' }
  }
  if (['.mp3', '.wav', '.ogg', '.m4a', '.aac', '.flac'].includes(ext)) {
    return { category: 'audio', mediaType: 'audio' }
  }
  return { category: 'video', mediaType: 'video' }
}

async function inspectLocalFile(
  filePath: string,
  overrideType?: 'pdf' | 'image' | 'video' | 'audio',
): Promise<DownloadedFileItem | null> {
  try {
    const resolved = resolve(filePath)
    const info = await stat(resolved)
    if (!info.isFile()) return null
    const fileName = basename(resolved)
    const classified = overrideType
      ? {
          category:
            overrideType === 'video'
              ? ('video' as const)
              : overrideType === 'audio'
                ? ('audio' as const)
                : ('materi' as const),
          mediaType: overrideType,
        }
      : classifyByExtension(fileName)

    return {
      id: resolved,
      fileName,
      location: mediaPathRegistry.authorize(resolved),
      category: classified.category,
      mediaType: classified.mediaType,
      sizeBytes: info.size,
      updatedAt: info.mtime.toISOString(),
    }
  } catch {
    return null
  }
}

async function scanDirectory(dir: string): Promise<DownloadedFileItem[]> {
  await mkdir(dir, { recursive: true })
  const entries = await readdir(dir, { withFileTypes: true })
  const items = await Promise.all(
    entries
      .filter(
        (entry) =>
          entry.isFile() && !entry.name.startsWith('.tmp-') && !entry.name.endsWith('.part'),
      )
      .map((entry) => inspectLocalFile(join(dir, entry.name))),
  )
  return items
    .filter((item): item is DownloadedFileItem => item !== null)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

export async function listDownloadedFolders(params: {
  presetStore: PresetFileStore
  slotDownloadsDir: string
  audioDownloadsDir: string
}): Promise<DownloadedFolder[]> {
  const [presets, slotFiles, audioFiles] = await Promise.all([
    params.presetStore.list(),
    scanDirectory(params.slotDownloadsDir),
    scanDirectory(params.audioDownloadsDir),
  ])

  const allFiles = [...slotFiles, ...audioFiles].sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt),
  )

  const folders: DownloadedFolder[] = []

  for (const preset of presets) {
    const seen = new Set<string>()
    const files: DownloadedFileItem[] = []

    for (const slot of preset.slots) {
      const loc = slot.media?.location
      if (!loc || loc.startsWith('youtube:')) continue
      const localPath = loc.startsWith('media://') ? fromMediaUrl(loc) : loc
      if (!localPath || seen.has(localPath)) continue
      seen.add(localPath)
      const item = await inspectLocalFile(localPath, slot.media?.type)
      if (item) files.push(item)
    }

    const playlist =
      preset.audioChannel.playlist ?? (preset.audioChannel.track ? [preset.audioChannel.track] : [])
    for (const track of playlist) {
      if (!track.location || track.location.startsWith('youtube:')) continue
      const localPath = track.location.startsWith('media://')
        ? fromMediaUrl(track.location)
        : track.location
      if (!localPath || seen.has(localPath)) continue
      seen.add(localPath)
      const item = await inspectLocalFile(localPath, 'audio')
      if (item) files.push(item)
    }

    folders.push({
      id: preset.id,
      name: preset.name,
      kind: 'preset',
      files,
    })
  }

  folders.push({
    id: '__all__',
    name: 'Semua File Unduhan',
    kind: 'all',
    files: allFiles,
  })

  return folders
}

export async function exportDownloadedFile(location: string): Promise<boolean> {
  const localPath = location.startsWith('media://') ? fromMediaUrl(location) : location
  if (!localPath) return false

  const parentWindow = BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0]
  const result = await dialog.showSaveDialog(parentWindow, {
    title: 'Simpan Salinan File',
    defaultPath: basename(localPath),
  })
  if (result.canceled || !result.filePath) {
    return false
  }

  await copyFile(localPath, result.filePath)
  return true
}

export async function deleteDownloadedFile(params: {
  location: string
  allowedDirs: string[]
}): Promise<boolean> {
  const localPath = params.location.startsWith('media://')
    ? fromMediaUrl(params.location)
    : params.location
  if (!localPath) return false

  const resolvedTarget = resolve(localPath)
  const isInsideManagedDir = params.allowedDirs.some((dir) => {
    const resolvedDir = resolve(dir)
    return (
      resolvedTarget.startsWith(`${resolvedDir}\\`) || resolvedTarget.startsWith(`${resolvedDir}/`)
    )
  })
  if (!isInsideManagedDir) {
    throw new Error('Hanya file di folder unduhan MIMBAR yang dapat dihapus dari menu ini.')
  }

  await rm(resolvedTarget, { force: true })
  return true
}
