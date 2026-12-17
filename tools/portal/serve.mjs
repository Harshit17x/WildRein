import {preview} from 'vite'
import {readFile} from 'node:fs/promises'
const kit=process.env.WILDREIN_CANDIDATE==='1'?'.cache/portal/candidate':'output/P09'
export const manifest=JSON.parse(await readFile(kit+'/basic.json','utf8'))
export default async function serve(){
 const server=await preview({base:'/preview/wildrein/',build:{outDir:'.cache/check/'+manifest.sha256},preview:{host:'127.0.0.1',port:45129,strictPort:true}})
 return ()=>server.close()
}
