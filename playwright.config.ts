import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'tests',
  forbidOnly: !!process.env.CI,
  use: {
    baseURL: 'http://localhost:5173',
    channel: 'chrome',
    screenshot: 'only-on-failure',
  },
  // Starts whatever isn't running yet
  webServer: [
    {
      command: 'npx -y firebase-tools@16 emulators:start --only auth --project demo-baaki',
      url: 'http://127.0.0.1:9099',
      timeout: 180_000,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: 'npm run dev',
      url: 'http://localhost:5173',
      reuseExistingServer: !process.env.CI,
    },
  ],
})
