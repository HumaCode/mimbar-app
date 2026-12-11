import { z } from 'zod'
import type { RemoteCommand } from '@shared/ipc-contract'

const slotId = z.string().min(1).max(64)
const ratio = z.number().min(0).max(1)

const remoteCommandSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('selectSlot'), slotId }),
  z.object({ type: z.literal('setSpotlightSlot'), slotId }),
  z.object({ type: z.literal('toggleSlot'), slotId }),
  z.object({ type: z.literal('setSlotVolume'), slotId, volume: z.number().min(0).max(100) }),
  z.object({
    type: z.literal('stepPdfPage'),
    slotId,
    delta: z.union([z.literal(-1), z.literal(1)]),
  }),
  z.object({ type: z.literal('stepSlotZoom'), slotId, delta: z.number().min(-10).max(10) }),
  z.object({ type: z.literal('rotateSlot'), slotId }),
  z.object({ type: z.literal('toggleSlotFitMode'), slotId }),
  z.object({ type: z.literal('resetSlotView'), slotId }),
  z.object({ type: z.literal('setSlotScroll'), slotId, leftRatio: ratio, topRatio: ratio }),
  z.object({ type: z.literal('toggleSlotVideo'), slotId }),
  z.object({ type: z.literal('toggleSlotVideoAutoplay'), slotId }),
  z.object({ type: z.literal('seekSlotVideo'), slotId, time: z.number().min(0) }),
  z.object({
    type: z.literal('reportSlotVideoMetrics'),
    slotId,
    currentTime: z.number().min(0),
    duration: z.number().min(0),
  }),
  z.object({ type: z.literal('toggleAudio') }),
  z.object({ type: z.literal('nextAudio') }),
  z.object({ type: z.literal('previousAudio') }),
  z.object({ type: z.literal('setAudioVolume'), volume: z.number().min(0).max(100) }),
  z.object({ type: z.literal('openOutput') }),
  z.object({ type: z.literal('closeOutput') }),
  z.object({
    type: z.literal('setLayoutMode'),
    mode: z.enum(['single', 'columns', 'grid', 'spotlight']),
  }),
  z.object({ type: z.literal('toggleBlank') }),
  z.object({ type: z.literal('toggleFreeze') }),
  z.object({ type: z.literal('speakerStart') }),
  z.object({ type: z.literal('speakerPause') }),
  z.object({ type: z.literal('speakerReset') }),
  z.object({ type: z.literal('speakerAdjust'), minutes: z.number().min(-60).max(60) }),
  z.object({ type: z.literal('countdownStart'), minutes: z.number().min(1).max(300) }),
  z.object({ type: z.literal('countdownAdjust'), minutes: z.number().min(-60).max(60) }),
  z.object({ type: z.literal('countdownStop') }),
  z.object({ type: z.literal('setTickerVisible'), visible: z.boolean() }),
  z.object({ type: z.literal('rundownNext') }),
  z.object({ type: z.literal('rundownPrevious') }),
])

/** Mengurai pesan mentah dari klien remote; null jika tidak valid. */
export function parseRemoteCommand(raw: unknown): RemoteCommand | null {
  const result = remoteCommandSchema.safeParse(raw)
  return result.success ? (result.data as RemoteCommand) : null
}
