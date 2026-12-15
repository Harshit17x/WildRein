import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {chromium} from '@playwright/test'
import {paint} from './paint.mjs'
import {shades,herbs} from '../../src/world/planting.ts'
import {cellIds,survey,sight,stages,millHeight,archHeight} from '../../src/world/land.ts'
import {millX,millZ} from '../../src/world/surface.ts'
const out='public/packs/valley/'
await mkdir(out,{recursive:true})
await mkdir('review/P07.2',{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 const textures=await page.evaluate(paint,{shades:shades(),mask:survey.mask})
 const source=(await readFile('assets-src/valley/alpine.png')).toString('base64')
 textures.alpine=await page.evaluate(async source=>{
  const img=new Image()
  img.src='data:image/png;base64,'+source
  await img.decode()
  const c=document.createElement('canvas');c.width=img.width;c.height=img.height
  c.getContext('2d').drawImage(img,0,0)
  return c.toDataURL('image/webp',.94).split(',')[1]
 },source)
 for(const [name,data] of Object.entries(textures)){
  console.log(name,Buffer.byteLength(data,'base64'))
  await writeFile(out+name+'.webp',Buffer.from(data,'base64'))
 }
}finally{await browser.close()}
for(const id of cellIds){
 const rows=herbs(id,true)
 const bytes=Buffer.alloc(rows.length*8)
 for(const [i,[x,s,t,w,h,k]] of rows.entries()){
  const j=i*8
  bytes.writeInt16LE(Math.round(x*100),j)
  bytes.writeUInt16LE(Math.round((s+64)*100),j+2)
  bytes[j+4]=t;bytes[j+5]=w*100;bytes[j+6]=h*100;bytes[j+7]=k*100
 }
 await writeFile(out+'meadow'+id+'.bin',bytes)
}
const table=stages.slice(0,3).map(s=>({s,mill:sight(s,millX,-millZ,millHeight),bell:sight(s,survey.arch.x,survey.arch.s,archHeight)}))
await writeFile('review/P07.2/survey.json',JSON.stringify(table,null,2))
if(table.some(t=>t.mill.min<=0||t.bell.min<=0))throw Error('obstructed sightline')
