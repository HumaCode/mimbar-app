export const IPC_CHANNELS = {
  APP_GET_VERSION: 'app:get-version',
} as const

export interface MimbarApi {
  getAppVersion: () => Promise<string>
}

