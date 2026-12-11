import { useState, type DragEvent } from 'react'

const isFileDrag = (event: DragEvent) => event.dataTransfer.types.includes('Files')

/**
 * Zona drag & drop file dari Explorer. `dragging` true selama file diseret di atas zona.
 * Penghitung kedalaman mencegah kedip saat kursor melewati elemen anak.
 */
export function useFileDrop(onFiles: (files: File[]) => void, disabled = false) {
  const [depth, setDepth] = useState(0)

  return {
    dragging: depth > 0 && !disabled,
    dropProps: {
      onDragEnter: (event: DragEvent) => {
        if (!isFileDrag(event)) return
        event.preventDefault()
        setDepth((d) => d + 1)
      },
      onDragOver: (event: DragEvent) => {
        if (!isFileDrag(event)) return
        event.preventDefault()
        event.dataTransfer.dropEffect = disabled ? 'none' : 'copy'
      },
      onDragLeave: (event: DragEvent) => {
        if (!isFileDrag(event)) return
        setDepth((d) => Math.max(0, d - 1))
      },
      onDrop: (event: DragEvent) => {
        if (!isFileDrag(event)) return
        event.preventDefault()
        setDepth(0)
        const files = Array.from(event.dataTransfer.files)
        if (!disabled && files.length > 0) onFiles(files)
      },
    },
  }
}
