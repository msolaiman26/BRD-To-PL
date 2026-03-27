import { defineConfig, devices } from '@playwright/test';

const AUTH_FILE = 'playwright-auth.json';

export default defineConfig({
  globalSetup: './src/scripts/global-setup',
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 2,
  workers: process.env.CI ? 1 : 2,
  
  
  reporter: [
    ['html', { outputFolder: 'playwright-report' , open: 'always' }],
    ['json', { outputFile: 'playwright-report/results.json' }],
    ['list']
  ],

  timeout: 120000,

  use: {
    viewport: { width: 1280, height: 920 },
    baseURL: process.env.BASE_URL || 'https://az-chem-synth.vercel.app/',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    // video: 'retain-on-failure',
    headless: !!process.env.CI,
    acceptDownloads: true,
    // // Pass the download path into the browser's launch options
    // launchOptions: {
    //   downloadsPath: './test-results/downloads',
    // },

    // Load saved authentication state (for Microsoft MFA)
    // Run `npm run auth:setup` once to generate this file
    storageState: AUTH_FILE,
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    // {
    //   name: 'firefox',
    //   use: { ...devices['Desktop Firefox'] },
    // },
    // {
    //   name: 'webkit',
    //   use: { ...devices['Desktop Safari'] },
    // },
  ],
});