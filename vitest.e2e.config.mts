import { defineConfig } from 'vitest/config'

/** Uji e2e terhadap build Electron asli; dijalankan terpisah lewat `pnpm test:e2e`. */
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/e2e/**/*.e2e.ts'],
    testTimeout: 30_000,
    hookTimeout: 60_000,
    fileParallelism: false,
  },
})
