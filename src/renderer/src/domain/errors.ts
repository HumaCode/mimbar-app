export class DomainError extends Error {
  readonly code: string

  constructor(code: string, message: string) {
    super(message)
    this.name = 'DomainError'
    this.code = code
  }
}

export class EmptySlotNameError extends DomainError {
  constructor() {
    super('EMPTY_SLOT_NAME', 'Nama slot tidak boleh kosong.')
  }
}

export class SlotLimitReachedError extends DomainError {
  constructor(maxSlots: number) {
    super('SLOT_LIMIT_REACHED', `Jumlah slot maksimal adalah ${maxSlots}.`)
  }
}

export class MinimumSlotRequiredError extends DomainError {
  constructor(minSlots: number) {
    super('MINIMUM_SLOT_REQUIRED', `Minimal harus ada ${minSlots} slot.`)
  }
}

export class SlotNotFoundError extends DomainError {
  constructor(slotId: string) {
    super('SLOT_NOT_FOUND', `Slot "${slotId}" tidak ditemukan.`)
  }
}

export class InvalidPdfPageError extends DomainError {
  constructor(page: number, totalPages?: number) {
    const limitInfo = totalPages !== undefined ? ` (maksimal ${totalPages})` : ''
    super('INVALID_PDF_PAGE', `Halaman PDF ${page} tidak valid${limitInfo}.`)
  }
}

export class UnsupportedMediaTypeError extends DomainError {
  constructor(fileName: string) {
    super('UNSUPPORTED_MEDIA_TYPE', `Format file "${fileName}" tidak didukung.`)
  }
}

