import { defineConfig } from '@playwright/test';
// LIVE=https://… npm run smoke tests a published copy instead of the local build.
const live = process.env.LIVE;
export default defineConfig({
  testDir: 'tests', testMatch: '*.spec.ts', timeout: 150_000, workers: 3, fullyParallel: true, reporter: 'list',
  use: { channel: process.env.CI ? undefined : 'chrome', baseURL: live || 'http://localhost:5198/', viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, serviceWorkers: 'block' },
  webServer: live ? undefined : { command: 'npm run preview', port: 5198, reuseExistingServer: false },
});
