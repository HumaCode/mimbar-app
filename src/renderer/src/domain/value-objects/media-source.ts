import { UnsupportedMediaTypeError } from '../errors'

export type MediaType = 'video' | 'image' | 'pdf'

export interface MediaSourceProps {
  type: MediaType
  fileName: string
  location: string
  totalPages?: number
}

const VIDEO_EXTENSIONS = new Set(['.mp4', '.webm', '.mov', '.mkv', '.avi', '.m4v'])
const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp', '.svg'])
const PDF_EXTENSIONS = new Set(['.pdf'])

export function inferMediaTypeFromFileName(fileName: string): MediaType {
  const dotIndex = fileName.lastIndexOf('.')
  const ext = dotIndex >= 0 ? fileName.slice(dotIndex).toLowerCase() : ''

  if (PDF_EXTENSIONS.has(ext)) return 'pdf'
  if (IMAGE_EXTENSIONS.has(ext)) return 'image'
  if (VIDEO_EXTENSIONS.has(ext)) return 'video'

  throw new UnsupportedMediaTypeError(fileName)
}

export class MediaSource {
  readonly type: MediaType
  readonly fileName: string
  readonly location: string
  readonly totalPages?: number

  private constructor(props: MediaSourceProps) {
    this.type = props.type
    this.fileName = props.fileName
    this.location = props.location
    this.totalPages = props.totalPages
  }

  static create(props: MediaSourceProps): MediaSource {
    const fileName = props.fileName.trim()
    const location = props.location.trim()
    if (!fileName || !location) {
      throw new UnsupportedMediaTypeError(props.fileName || 'kosong')
    }
    const totalPages =
      props.type === 'pdf' && props.totalPages !== undefined
        ? Math.max(1, Math.floor(props.totalPages))
        : undefined

    return new MediaSource({
      type: props.type,
      fileName,
      location,
      totalPages,
    })
  }

  static fromFilePath(filePath: string, totalPages?: number): MediaSource {
    const segments = filePath.split(/[/\\]/)
    const fileName = segments[segments.length - 1] ?? filePath
    const type = inferMediaTypeFromFileName(fileName)
    return MediaSource.create({
      type,
      fileName,
      location: filePath,
      totalPages,
    })
  }

  withTotalPages(totalPages: number): MediaSource {
    if (this.type !== 'pdf') return this
    return MediaSource.create({
      type: this.type,
      fileName: this.fileName,
      location: this.location,
      totalPages,
    })
  }
}

