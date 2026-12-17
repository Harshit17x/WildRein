import {defineConfig} from '@playwright/test'
import base from './playwright.portal.config.ts'
// Exercise the SDK branch from source without packaging or serving the frozen upload.
export default defineConfig({
 ...base,globalSetup:'./tools/portal/preview-dev.mjs',outputDir:'.cache/sdk-checks',
 use:{...base.use,baseURL:'http://127.0.0.1:45132/preview/wildrein/'}
})
