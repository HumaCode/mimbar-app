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
})

