import { useEffect, useState } from 'react'

export function useSingleLayerTransition(activeKey: string, durationMs = 440): string | null {
  const [transition, setTransition] = useState<{
    currentKey: string
    outgoingKey: string | null
  }>({
    currentKey: activeKey,
    outgoingKey: null,
  })

  if (transition.currentKey !== activeKey) {
    setTransition({
      currentKey: activeKey,
      outgoingKey: transition.currentKey,
    })
  }

  useEffect(() => {
    if (!transition.outgoingKey) return
    const timer = window.setTimeout(() => {
      setTransition((prev) => (prev.outgoingKey ? { ...prev, outgoingKey: null } : prev))
    }, durationMs)
    return () => window.clearTimeout(timer)
  }, [durationMs, transition.currentKey, transition.outgoingKey])

  return transition.outgoingKey
}
