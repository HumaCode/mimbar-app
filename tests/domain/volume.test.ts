import { describe, expect, it } from 'vitest'
import { Volume } from '@/domain/value-objects/volume'

describe('Volume', () => {
  it('membatasi nilai volume antara 0 dan 100', () => {
    expect(Volume.create(-25).value).toBe(0)
    expect(Volume.create(0).value).toBe(0)
    expect(Volume.create(55.6).value).toBe(56)
    expect(Volume.create(100).value).toBe(100)
    expect(Volume.create(150).value).toBe(100)
  })

  it('menangani nilai non-finite dengan 0 dan menghitung nilai ternormalisasi', () => {
    expect(Volume.create(Number.NaN).value).toBe(0)
    expect(Volume.create(Number.POSITIVE_INFINITY).value).toBe(0)
    expect(Volume.create(50).toNormalized()).toBe(0.5)
  })
})

