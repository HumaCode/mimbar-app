import { useEffect } from 'react'
import { useStageStore } from '../store/stage.store'

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  const tagName = target.tagName.toLowerCase()
  if (tagName === 'textarea' || tagName === 'select') return true
  if (tagName === 'input') {
    const type = (target as HTMLInputElement).type.toLowerCase()
    return type !== 'range' && type !== 'checkbox' && type !== 'radio' && type !== 'button'
  }
  return false
}

export function useHotkeys(): void {
  const outputOpen = useStageStore((state) => state.dto.outputOpen)
  const toggleSlotByIndex = useStageStore((state) => state.toggleSlotByIndex)
  const toggleAudioPlayback = useStageStore((state) => state.toggleAudioPlayback)
  const stepSelectedSlotVolume = useStageStore((state) => state.stepSelectedSlotVolume)
  const stepSelectedPdfPage = useStageStore((state) => state.stepSelectedPdfPage)
  const toggleOutput = useStageStore((state) => state.toggleOutput)
  const closeOutput = useStageStore((state) => state.closeOutput)
  const toggleSelectedSlotVideo = useStageStore((state) => state.toggleSelectedSlotVideo)
  const stepSelectedSlotZoom = useStageStore((state) => state.stepSelectedSlotZoom)
  const resetSelectedSlotView = useStageStore((state) => state.resetSelectedSlotView)
  const blankFreezeEnabled = useStageStore((state) => state.show.features.blankFreeze)
  const toggleBlank = useStageStore((state) => state.toggleBlank)
  const toggleFreeze = useStageStore((state) => state.toggleFreeze)

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) {
        return
      }

      if (event.key === 'Escape' && outputOpen) {
        event.preventDefault()
        void closeOutput()
        return
      }

      if (isEditableElement(event.target)) {
        return
      }

      if (event.key >= '1' && event.key <= '6') {
        event.preventDefault()
        void toggleSlotByIndex(Number(event.key) - 1)
        return
      }

      switch (event.key) {
        case 'n':
        case 'N':
          event.preventDefault()
          void toggleAudioPlayback()
          break
        case 'ArrowUp':
          event.preventDefault()
          stepSelectedSlotVolume(5)
          break
        case 'ArrowDown':
          event.preventDefault()
          stepSelectedSlotVolume(-5)
          break
        case 'ArrowLeft':
          event.preventDefault()
          stepSelectedPdfPage(-1)
          break
        case 'ArrowRight':
          event.preventDefault()
          stepSelectedPdfPage(1)
          break
        case 'f':
        case 'F':
          event.preventDefault()
          void toggleOutput()
          break
        case ' ':
          event.preventDefault()
          void toggleSelectedSlotVideo()
          break
        case '+':
        case '=':
          event.preventDefault()
          stepSelectedSlotZoom(0.25)
          break
        case '-':
        case '_':
          event.preventDefault()
          stepSelectedSlotZoom(-0.25)
          break
        case '0':
          event.preventDefault()
          resetSelectedSlotView()
          break
        case 'b':
        case 'B':
          if (!blankFreezeEnabled) break
          event.preventDefault()
          toggleBlank()
          break
        case 'z':
        case 'Z':
          if (!blankFreezeEnabled) break
          event.preventDefault()
          toggleFreeze()
          break
      }
    }

    window.addEventListener('keydown', handleKeyDown, { capture: true })
    return () => {
      window.removeEventListener('keydown', handleKeyDown, { capture: true })
    }
  }, [
    blankFreezeEnabled,
    toggleBlank,
    toggleFreeze,
    closeOutput,
    outputOpen,
    resetSelectedSlotView,
    stepSelectedPdfPage,
    stepSelectedSlotVolume,
    stepSelectedSlotZoom,
    toggleAudioPlayback,
    toggleOutput,
    toggleSelectedSlotVideo,
    toggleSlotByIndex,
  ])
}
