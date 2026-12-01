import { describe, expect, it } from 'vitest'
import { Slot } from '@/domain/entities/slot'
import { EmptySlotNameError, InvalidPdfPageError, UnsupportedMediaTypeError } from '@/domain/errors'
import { MediaSource } from '@/domain/value-objects/media-source'
import { SlotId } from '@/domain/value-objects/slot-id'

describe('Slot & MediaSource', () => {
  it('menolak nama slot kosong atau hanya spasi', () => {
    expect(() => Slot.create({ id: SlotId.create('slot-1'), name: '   ' })).toThrow(
      EmptySlotNameError,
    )
  })

  it('merapikan nama slot dan mengatur halaman awal PDF ke 1', () => {
    const slot = Slot.create({ id: SlotId.create('slot-1'), name: '  Pembicara 1  ' })
    expect(slot.name).toBe('Pembicara 1')
    expect(slot.page).toBe(1)
    expect(slot.active).toBe(false)
    expect(slot.volume.value).toBe(100)
  })

  it('memvalidasi halaman PDF agar tidak kurang dari 1 atau melebihi total halaman', () => {
    const pdf = MediaSource.fromFilePath('C:/materi/paparan.pdf', 5)
    const slot = Slot.create({
      id: SlotId.create('slot-1'),
      name: 'Paparan',
      media: pdf,
    })

    expect(slot.setPage(3).page).toBe(3)
    expect(() => slot.setPage(0)).toThrow(InvalidPdfPageError)
    expect(() => slot.setPage(6)).toThrow(InvalidPdfPageError)
  })

  it('menolak format file yang tidak didukung', () => {
    expect(() => MediaSource.fromFilePath('C:/materi/paparan.pptx')).toThrow(
      UnsupportedMediaTypeError,
    )
  })

  it('mengatur zoom, rotasi 90 derajat, dan mode tampilan halaman dengan batas aman', () => {
    const slot = Slot.create({ id: SlotId.create('slot-1'), name: 'Paparan' })
    expect(slot.zoom).toBe(1)
    expect(slot.rotation).toBe(0)
    expect(slot.fitMode).toBe('page')

    const zoomed = slot.setZoom(5)
    expect(zoomed.zoom).toBe(3)
    expect(slot.setZoom(0.1).zoom).toBe(0.5)

    const rotated = slot.rotateClockwise().rotateClockwise()
    expect(rotated.rotation).toBe(180)
    expect(rotated.rotateClockwise().rotateClockwise().rotation).toBe(0)

    const widthMode = zoomed.setFitMode('width')
    expect(widthMode.fitMode).toBe('width')

    const reset = widthMode.rotateClockwise().resetView()
    expect(reset.zoom).toBe(1)
    expect(reset.rotation).toBe(0)
    expect(reset.fitMode).toBe('page')
  })
})
