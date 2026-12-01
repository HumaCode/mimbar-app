import type { Slot } from '../../domain/entities/slot'

export interface MediaPlayerPort {
  load(slot: Slot): Promise<void> | void
  play(slotId: string): Promise<void> | void
  pause(slotId: string): Promise<void> | void
  dispose(slotId: string): Promise<void> | void
}

