import {defineConfig} from '@playwright/test'
export default defineConfig({
 testMatch:'**/platform.spec.ts',workers:1,timeout:60000,expect:{timeout:15500},
 use:{baseURL:'http://127.0.0.1:45129/preview/wildrein/',channel:process.env.BROWSER_CHANNEL||'chrome',viewport:{width:800,height:450}},
 globalSetup:'./tools/portal/serve.mjs'
})
