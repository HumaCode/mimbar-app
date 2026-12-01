import { describe, expect, it } from 'vitest'
import { Slot } from '@/domain/entities/slot'
import { ColumnsLayoutCalculator } from '@/domain/services/layout-calculator'
import { SlotId } from '@/domain/value-objects/slot-id'

describe('ColumnsLayoutCalculator', () => {
  const calculator = new ColumnsLayoutCalculator()

  it('menghasilkan layout kosong bila tidak ada slot aktif', () => {
    const layout = calculator.calculate([])
    expect(layout).toEqual({
      mode: 'empty',
      columns: 0,
      rows: 0,
      cells: [],
    })
  })

  it('menghasilkan N kolom sejajar untuk N slot aktif', () => {
    const activeSlots = [
      Slot.create({ id: SlotId.create('slot-1'), name: 'Materi 1', active: true }),
      Slot.create({ id: SlotId.create('slot-2'), name: 'Materi 2', active: true }),
      Slot.create({ id: SlotId.create('slot-3'), name: 'Materi 3', active: true }),
    ]

    const layout = calculator.calculate(activeSlots)
    expect(layout.mode).toBe('columns')
    expect(layout.columns).toBe(3)
    expect(layout.rows).toBe(1)
    expect(layout.cells).toEqual([
      { slotId: 'slot-1', columnStart: 1, columnSpan: 1, rowStart: 1, rowSpan: 1 },
      { slotId: 'slot-2', columnStart: 2, columnSpan: 1, rowStart: 1, rowSpan: 1 },
      { slotId: 'slot-3', columnStart: 3, columnSpan: 1, rowStart: 1, rowSpan: 1 },
    ])
  })
})

