import {defineConfig} from '@playwright/test'
import base from './playwright.portal.config.ts'
// Exercise the SDK branch from source without packaging or serving the frozen upload.
export default defineConfig({
 ...base,globalSetup:undefined,outputDir:'.cache/sdk-checks',
 webServer:{
  command:'npm run preview -- --outDir .cache/engagement-site --base /preview/wildrein/ --port 45131 --strictPort',
  url:'http://127.0.0.1:45131/preview/wildrein/'
 },
 use:{...base.use,baseURL:'http://127.0.0.1:45131/preview/wildrein/'}
})
