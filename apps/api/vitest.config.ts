import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    globalSetup: ['./test/global-setup.ts'],
    setupFiles: ['./test/setup-env.ts'],
    fileParallelism: false, // one shared test database
    testTimeout: 20000,
    hookTimeout: 30000
  }
})
