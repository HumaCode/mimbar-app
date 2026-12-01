import { useCallback, useEffect, useRef, useState } from 'react'

export function useHudVisibility(
  enabled: boolean,
  hideDelayMs = 2500,
): {
  visible: boolean
  reveal: () => void
} {
  const [idleHidden, setIdleHidden] = useState(false)
  const timerRef = useRef<number | null>(null)

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const scheduleHide = useCallback(() => {
    clearTimer()
    if (!enabled) return
    timerRef.current = window.setTimeout(() => {
      setIdleHidden(true)
    }, hideDelayMs)
  }, [clearTimer, enabled, hideDelayMs])

  const reveal = useCallback(() => {
    setIdleHidden(false)
    scheduleHide()
  }, [scheduleHide])

  useEffect(() => {
    if (!enabled) {
      clearTimer()
      return
    }

    scheduleHide()

    const handleActivity = () => reveal()
    window.addEventListener('mousemove', handleActivity)
    window.addEventListener('mousedown', handleActivity)
    window.addEventListener('keydown', handleActivity)

    return () => {
      clearTimer()
      window.removeEventListener('mousemove', handleActivity)
      window.removeEventListener('mousedown', handleActivity)
      window.removeEventListener('keydown', handleActivity)
    }
  }, [clearTimer, enabled, reveal, scheduleHide])

  return { visible: enabled && !idleHidden, reveal }
}
