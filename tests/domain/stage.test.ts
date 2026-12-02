import { describe, expect, it } from 'vitest'
import { MAX_SLOTS, Stage } from '@/domain/entities/stage'
import { MinimumSlotRequiredError, SlotLimitReachedError, SlotNotFoundError } from '@/domain/errors'
import { SlotId } from '@/domain/value-objects/slot-id'

describe('Stage', () => {
  it('dimulai dengan minimal 1 slot default', () => {
    const stage = Stage.create()
    expect(stage.slots).toHaveLength(1)
    expect(stage.slots[0].name).toBe('Materi 1')
    expect(stage.selectedSlotId.value).toBe('slot-1')
  })

  it('mengizinkan tambah slot hingga maksimal 6 dan menolak lebih dari itu', () => {
    let stage = Stage.create()
    for (let i = 2; i <= MAX_SLOTS; i += 1) {
      stage = stage.addSlot()
    }
    expect(stage.slots).toHaveLength(6)
    expect(() => stage.addSlot()).toThrow(SlotLimitReachedError)
  })

  it('menolak penghapusan slot terakhir dan memperbarui slot terpilih saat slot aktif dihapus', () => {
    const single = Stage.create()
    expect(() => single.removeSlot(SlotId.create('slot-1'))).toThrow(MinimumSlotRequiredError)

    const twoSlots = single.addSlot()
    expect(twoSlots.selectedSlotId.value).toBe('slot-2')

    const afterRemove = twoSlots.removeSlot(SlotId.create('slot-2'))
    expect(afterRemove.slots).toHaveLength(1)
    expect(afterRemove.selectedSlotId.value).toBe('slot-1')
    expect(afterRemove.spotlightSlotId.value).toBe('slot-1')
  })

  it('melempar SlotNotFoundError saat mengakses slot yang tidak ada', () => {
    const stage = Stage.create()
    expect(() => stage.toggleSlot(SlotId.create('slot-99'))).toThrow(SlotNotFoundError)
  })
})
