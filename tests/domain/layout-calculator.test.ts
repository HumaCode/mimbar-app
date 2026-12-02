import { describe, expect, it } from 'vitest'
import { Slot } from '@/domain/entities/slot'
import { ColumnsLayoutCalculator } from '@/domain/services/layout-calculator'
import { SlotId } from '@/domain/value-objects/slot-id'

function makeSlots(count: number): Slot[] {
  return Array.from({ length: count }, (_, i) =>
    Slot.create({ id: SlotId.create(`slot-${i + 1}`), name: `Materi ${i + 1}`, active: true }),
  )
}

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

  it('menghasilkan layout tunggal secara default', () => {
    const layout = calculator.calculate(makeSlots(3))
    expect(layout.mode).toBe('single')
    expect(layout.columns).toBe(1)
    expect(layout.rows).toBe(1)
    expect(layout.cells).toEqual([
      { slotId: 'slot-1', columnStart: 1, columnSpan: 1, rowStart: 1, rowSpan: 1 },
    ])
  })

  it('menghasilkan N kolom sejajar untuk N slot aktif', () => {
    const layout = calculator.calculate(makeSlots(3), 'columns')
    expect(layout.mode).toBe('columns')
    expect(layout.columns).toBe(3)
    expect(layout.rows).toBe(1)
    expect(layout.cells).toEqual([
      { slotId: 'slot-1', columnStart: 1, columnSpan: 1, rowStart: 1, rowSpan: 1 },
      { slotId: 'slot-2', columnStart: 2, columnSpan: 1, rowStart: 1, rowSpan: 1 },
      { slotId: 'slot-3', columnStart: 3, columnSpan: 1, rowStart: 1, rowSpan: 1 },
    ])
  })

  it('menghasilkan layout grid 2x2 untuk 4 slot dan 3x2 untuk 6 slot', () => {
    const grid4 = calculator.calculate(makeSlots(4), 'grid')
    expect(grid4.mode).toBe('grid')
    expect(grid4.columns).toBe(2)
    expect(grid4.rows).toBe(2)
    expect(grid4.cells[3]).toEqual({
      slotId: 'slot-4',
      columnStart: 2,
      columnSpan: 1,
      rowStart: 2,
      rowSpan: 1,
    })

    const grid6 = calculator.calculate(makeSlots(6), 'grid')
    expect(grid6.columns).toBe(3)
    expect(grid6.rows).toBe(2)
  })

  it('menghasilkan layout sorot utama dengan 1 slot besar di kiri dan pendukung di kanan', () => {
    const spotlight = calculator.calculate(makeSlots(3), 'spotlight')
    expect(spotlight.mode).toBe('spotlight')
    expect(spotlight.columns).toBe(3)
    expect(spotlight.rows).toBe(2)
    expect(spotlight.cells[0]).toEqual({
      slotId: 'slot-1',
      columnStart: 1,
      columnSpan: 2,
      rowStart: 1,
      rowSpan: 2,
    })
    expect(spotlight.cells[1]).toEqual({
      slotId: 'slot-2',
      columnStart: 3,
      columnSpan: 1,
      rowStart: 1,
      rowSpan: 1,
    })
    expect(spotlight.cells[2]).toEqual({
      slotId: 'slot-3',
      columnStart: 3,
      columnSpan: 1,
      rowStart: 2,
      rowSpan: 1,
    })

    const spotlightSecond = calculator.calculate(makeSlots(3), 'spotlight', 'slot-2')
    expect(spotlightSecond.cells[0]).toEqual({
      slotId: 'slot-2',
      columnStart: 1,
      columnSpan: 2,
      rowStart: 1,
      rowSpan: 2,
    })
    expect(spotlightSecond.cells[1].slotId).toBe('slot-1')
    expect(spotlightSecond.cells[2].slotId).toBe('slot-3')
  })
})
