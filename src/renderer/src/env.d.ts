/// <reference types="vite/client" />
import type { MimbarApi } from '@shared/ipc-contract'

declare global {
  interface Window {
    mimbarApi?: MimbarApi
  }
}

export {}
