import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: 'tests', testMatch: '*.spec.ts', timeout: 150_000, workers: 3, fullyParallel: true, reporter: 'list',
  use: { channel: process.env.CI ? undefined : 'chrome', baseURL: 'http://localhost:5198/', viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, serviceWorkers: 'block' },
  webServer: { command: 'npm run preview', port: 5198, reuseExistingServer: false },
});
