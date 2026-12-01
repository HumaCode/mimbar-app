export const MIN_VOLUME = 0
export const MAX_VOLUME = 100

export class Volume {
  readonly value: number

  private constructor(value: number) {
    this.value = value
  }

  static create(raw: number): Volume {
    if (!Number.isFinite(raw)) {
      return new Volume(MIN_VOLUME)
    }
    const clamped = Math.min(MAX_VOLUME, Math.max(MIN_VOLUME, Math.round(raw)))
    return new Volume(clamped)
  }

  static default(): Volume {
    return new Volume(100)
  }

  toNormalized(): number {
    return this.value / MAX_VOLUME
  }

  equals(other: Volume): boolean {
    return this.value === other.value
  }
}

