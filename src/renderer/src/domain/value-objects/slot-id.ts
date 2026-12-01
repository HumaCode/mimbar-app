import { DomainError } from '../errors'

export class SlotId {
  readonly value: string

  private constructor(value: string) {
    this.value = value
  }

  static create(raw: string): SlotId {
    const trimmed = raw.trim()
    if (!trimmed) {
      throw new DomainError('INVALID_SLOT_ID', 'ID slot tidak boleh kosong.')
    }
    return new SlotId(trimmed)
  }

  equals(other: SlotId): boolean {
    return this.value === other.value
  }

  toString(): string {
    return this.value
  }
}

