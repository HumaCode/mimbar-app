import type { Slot } from '../entities/slot'

export type LayoutMode = 'single' | 'columns' | 'grid' | 'spotlight'

export interface LayoutCell {
  slotId: string
  columnStart: number
  columnSpan: number
  rowStart: number
  rowSpan: number
}

export interface StageLayout {
  mode: LayoutMode | 'empty'
  columns: number
  rows: number
  cells: readonly LayoutCell[]
}

export interface LayoutCalculator {
  calculate(activeSlots: readonly Slot[], mode?: LayoutMode): StageLayout
}

export class ColumnsLayoutCalculator implements LayoutCalculator {
  calculate(activeSlots: readonly Slot[], mode: LayoutMode = 'single'): StageLayout {
    if (activeSlots.length === 0) {
      return {
        mode: 'empty',
        columns: 0,
        rows: 0,
        cells: [],
      }
    }

    if (mode === 'single') {
      return {
        mode: 'single',
        columns: 1,
        rows: 1,
        cells: [
          {
            slotId: activeSlots[0].id.value,
            columnStart: 1,
            columnSpan: 1,
            rowStart: 1,
            rowSpan: 1,
          },
        ],
      }
    }

    if (mode === 'grid') {
      return calculateGridLayout(activeSlots)
    }

    if (mode === 'spotlight') {
      return calculateSpotlightLayout(activeSlots)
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

function calculateGridLayout(activeSlots: readonly Slot[]): StageLayout {
  const count = activeSlots.length
  const columns = count === 1 ? 1 : count <= 4 ? 2 : 3
  const rows = Math.ceil(count / columns)

  return {
    mode: 'grid',
    columns,
    rows,
    cells: activeSlots.map((slot, index) => ({
      slotId: slot.id.value,
      columnStart: (index % columns) + 1,
      columnSpan: 1,
      rowStart: Math.floor(index / columns) + 1,
      rowSpan: 1,
    })),
  }
}

function calculateSpotlightLayout(activeSlots: readonly Slot[]): StageLayout {
  if (activeSlots.length === 1) {
    return {
      mode: 'spotlight',
      columns: 1,
      rows: 1,
      cells: [
        {
          slotId: activeSlots[0].id.value,
          columnStart: 1,
          columnSpan: 1,
          rowStart: 1,
          rowSpan: 1,
        },
      ],
    }
  }

  const sideCount = activeSlots.length - 1
  return {
    mode: 'spotlight',
    columns: 3,
    rows: sideCount,
    cells: activeSlots.map((slot, index) => {
      if (index === 0) {
        return {
          slotId: slot.id.value,
          columnStart: 1,
          columnSpan: 2,
          rowStart: 1,
          rowSpan: sideCount,
        }
      }
      return {
        slotId: slot.id.value,
        columnStart: 3,
        columnSpan: 1,
        rowStart: index,
        rowSpan: 1,
      }
    }),
  }
}
