import { defineConfig } from 'vite'

export default defineConfig(({mode})=>({
 base:'./',
 build:{target:'es2022',chunkSizeWarningLimit:700,assetsInlineLimit:65536},
 // Basic gets the same hint from the portal packager. Standalone embeds the bytes.
 plugins:mode==='basic'?[]:[{
  name:'sienna-preload',
  transformIndexHtml(html:string){
   return html.replace('</head>','<link rel="preload" href="./packs/mustang/sienna.glb.gz" as="fetch" crossorigin></head>')
  }
 }]
}))
