import { defineConfig } from '@playwright/test'

const published = process.env.MARBLEWORKS_TEST_URL
const local = 'http://127.0.0.1:4189/'
export default defineConfig({
  testDir: './tests/browser',
  workers: 1,
  use: { baseURL: published || local, browserName: 'firefox', hasTouch: true },
  webServer: published
    ? undefined
    : {
        command:
          'vite build --outDir node_modules/.cache/responsive-site && vite preview --outDir node_modules/.cache/responsive-site --host 127.0.0.1 --port 4189 --strictPort',
        url: local,
      },
})
