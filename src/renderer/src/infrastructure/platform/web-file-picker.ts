import type { FilePickerPort } from '../../application/ports/file-picker.port'
import type { AudioTrack } from '../../domain/entities/audio-channel'
import { inferMediaTypeFromFileName, MediaSource } from '../../domain/value-objects/media-source'

export class WebFilePicker implements FilePickerPort {
  async pickMedia(): Promise<MediaSource | null> {
    const file = await openBrowserFileDialog(
      '.pdf,.png,.jpg,.jpeg,.webp,.gif,.bmp,.mp4,.webm,.mov,.mkv,.m4v',
    )
    if (!file) return null

    const type = inferMediaTypeFromFileName(file.name)
    const objectUrl = URL.createObjectURL(file)
    return MediaSource.create({
      type,
      fileName: file.name,
      location: objectUrl,
    })
  }

  async pickAudio(): Promise<AudioTrack | null> {
    const file = await openBrowserFileDialog('.mp3,.wav,.ogg,.m4a,.aac,.flac')
    if (!file) return null

    const objectUrl = URL.createObjectURL(file)
    return {
      fileName: file.name,
      location: objectUrl,
    }
  }

  async pickAudioList(): Promise<AudioTrack[]> {
    const files = await openBrowserMultiFileDialog('.mp3,.wav,.ogg,.m4a,.aac,.flac')
    return files.map((file) => ({
      fileName: file.name,
      location: URL.createObjectURL(file),
    }))
  }
}

function openBrowserMultiFileDialog(accept: string): Promise<File[]> {
  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = accept
    input.multiple = true
    input.style.display = 'none'

    let settled = false
    const finish = (files: File[]) => {
      if (settled) return
      settled = true
      input.remove()
      resolve(files)
    }

    input.addEventListener('change', () => {
      finish(input.files ? [...input.files] : [])
    })

    window.addEventListener(
      'focus',
      () => {
        setTimeout(() => {
          if (!settled) {
            finish(input.files ? [...input.files] : [])
          }
        }, 300)
      },
      { once: true },
    )

    document.body.appendChild(input)
    input.click()
  })
}

function openBrowserFileDialog(accept: string): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = accept
    input.style.display = 'none'

    let settled = false
    const finish = (file: File | null) => {
      if (settled) return
      settled = true
      input.remove()
      resolve(file)
    }

    input.addEventListener('change', () => {
      finish(input.files?.[0] ?? null)
    })

    window.addEventListener(
      'focus',
      () => {
        setTimeout(() => {
          if (!settled) {
            finish(input.files?.[0] ?? null)
          }
        }, 300)
      },
      { once: true },
    )

    document.body.appendChild(input)
    input.click()
  })
}
