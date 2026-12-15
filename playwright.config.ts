import { defineConfig } from '@playwright/test'
export default defineConfig({
  testMatch:'**/*.spec.ts', testIgnore:'**/platform.spec.ts', workers:1, timeout:45000, expect:{timeout:12000},
  use:{baseURL:`http://127.0.0.1:${process.env.TEST_PORT||45127}/preview/wildrein/`,channel:process.env.BROWSER_CHANNEL || 'chrome', viewport:{width:1280,height:720}},
  globalSetup:'./tools/serve.mjs'
})

