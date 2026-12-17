import { defineConfig } from '@playwright/test'
const baseURL = 'http://127.0.0.1:5180'
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  use: { baseURL },
  webServer: {
    command: 'npm run dev',
    url: baseURL + '/api/session',
    reuseExistingServer: !process.env.CI,
    timeout: 60000,
  },
})
