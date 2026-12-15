import {preview} from 'vite'
import manifest from '../../output/P09/basic.json' with {type:'json'}
export default async function serve(){
 const server=await preview({base:'/preview/wildrein/',build:{outDir:'.cache/check/'+manifest.sha256},preview:{host:'127.0.0.1',port:45129,strictPort:true}})
 return ()=>server.close()
}
