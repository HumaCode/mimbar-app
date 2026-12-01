import { describe, expect, it } from 'vitest'
import { IPC_CHANNELS } from '@shared/ipc-contract'

describe('Fondasi proyek MIMBAR', () => {
  it('mendefinisikan kanal IPC dasar', () => {
    expect(IPC_CHANNELS.APP_GET_VERSION).toBe('app:get-version')
  })
})

