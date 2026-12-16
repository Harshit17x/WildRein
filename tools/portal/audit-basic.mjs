// Inspect a Vite Basic build in memory without creating any release files.
import {build} from 'vite'
import {readdir,stat} from 'node:fs/promises'
import assert from 'node:assert/strict'
const built=await build({mode:'basic',logLevel:'error',build:{write:false}})
const files=(Array.isArray(built)?built:[built]).flatMap(result=>result.output)
const scripts=files.filter(f=>f.type==='chunk').map(f=>f.code).join('')
for(const token of ['https://sdk.crazygames.com/crazygames-sdk-v3.js','gameplayStart','gameplayStop','loadingStart','loadingStop','wildrein.stable.']){
 assert.ok(scripts.includes(token),token)
}
for(const token of ['requestAd','hasAdblock','Watch ad','adFinished','rewarded','rideReview']){
 assert.equal(scripts.includes(token),false,token)
}
let bytes=files.reduce((sum,f)=>sum+Buffer.byteLength(f.type==='chunk'?f.code:f.source),0)
const packs=await readdir('public/packs',{recursive:true})
let count=files.length
for(const path of packs){
 const s=await stat('public/packs/'+path)
 if(s.isFile()&&!path.endsWith('contacts.json')){bytes+=s.size;count++}
}
assert.ok(bytes<5_000_000&&count<1500)
console.log(JSON.stringify({mode:'basic',write:false,count,bytes,loaderAndGameEvents:true,advertisingAndDebugTokensAbsent:true},null,2))
