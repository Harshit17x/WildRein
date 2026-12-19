import { defineConfig, type Plugin } from 'vite'
import { copyFileSync, createReadStream, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'

function musicAssets(): Plugin {
 const musicDir = resolve('assets-web/music')
 return {
  name: 'wildrein-music-assets',
  configureServer(server) {
   server.middlewares.use('/music/', (req, res, next) => {
    const clean = (req.url ?? '').split('?')[0].replace(/^\/+/, '')
    if (!/^[a-z0-9-]+\.mp3$/i.test(clean)) return next()
    const file = join(musicDir, clean)
    if (!existsSync(file)) return next()
    res.setHeader('Content-Type', 'audio/mpeg')
    res.setHeader('Content-Length', String(statSync(file).size))
    res.setHeader('Accept-Ranges', 'bytes')
    createReadStream(file).pipe(res)
   })
  },
  closeBundle() {
   if (!existsSync(musicDir)) return
   const outDir = resolve('dist/music')
   mkdirSync(outDir, { recursive: true })
   for (const name of readdirSync(musicDir)) {
    if (name.endsWith('.mp3')) copyFileSync(join(musicDir, name), join(outDir, name))
   }
  }
 }
}

export default defineConfig(({mode})=>({
 base:'./',
 build:{target:'es2022',chunkSizeWarningLimit:700,assetsInlineLimit:65536},
 // Basic gets the same hint from the portal packager. Standalone embeds the bytes.
 plugins:mode==='basic'?[]:[
  {
   name:'sienna-preload',
   transformIndexHtml(html:string){
    return html.replace('</head>','<link rel="preload" href="./packs/mustang/sienna.glb.gz" as="fetch" crossorigin></head>')
   }
  },
  musicAssets()
 ]
}))
