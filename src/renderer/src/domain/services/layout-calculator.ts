import type { Slot } from '../entities/slot'

export interface LayoutCell {
  slotId: string
  columnStart: number
  columnSpan: number
  rowStart: number
  rowSpan: number
}

export interface StageLayout {
  mode: 'columns' | 'empty'
  columns: number
  rows: number
  cells: readonly LayoutCell[]
}

export interface LayoutCalculator {
  calculate(activeSlots: readonly Slot[]): StageLayout
}

export class ColumnsLayoutCalculator implements LayoutCalculator {
  calculate(activeSlots: readonly Slot[]): StageLayout {
    if (activeSlots.length === 0) {
      return {
        mode: 'empty',
        columns: 0,
        rows: 0,
        cells: [],
      }
    }

    return {
      mode: 'columns',
      columns: activeSlots.length,
      rows: 1,
      cells: activeSlots.map((slot, index) => ({
        slotId: slot.id.value,
        columnStart: index + 1,
        columnSpan: 1,
        rowStart: 1,
        rowSpan: 1,
      })),
    }
  }
}

