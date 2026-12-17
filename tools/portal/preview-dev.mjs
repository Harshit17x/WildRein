import {preview} from 'vite'

// Keep the preview in the runner process so shutdown also works in a sandbox
// without process-tree access. Never serve or generate the upload archive.
export default async function setup(){
 const server=await preview({
  base:'/preview/wildrein/',
  build:{outDir:'.cache/engagement-site'},
  preview:{host:'127.0.0.1',port:45132,strictPort:true}
 })
 return ()=>server.close()
}
