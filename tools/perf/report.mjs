import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {chromium} from '@playwright/test'
import {pathToFileURL} from 'node:url'
const dir='review/P08/'
const read=async file=>JSON.parse(await readFile(dir+file+'.json','utf8'))
const budget=await read('budget'),sha=createHash('sha256').update(await readFile('output/Wildrein-Phase-8.html')).digest('hex')
assert.equal(sha,budget.sha256)
const table=[]
for(const channel of ['chrome','msedge']){
 const perf=await read(channel+'-route')
 assert.ok(!perf.quick&&perf.soakSeconds>=1200&&perf.rows.length===16&&perf.errors.length===0)
 assert.equal(perf.sha256,sha)
 for(const preset of ['safe','balanced','high','auto']){
  const rows=perf.rows.filter(r=>r.rep>0&&r.preset===preset)
  assert.ok(rows.length===3&&rows.every(r=>r.seconds>=90&&r.turns>1&&r.fordMetres>=90&&r.raceMetres>300))
  const max=k=>Math.max(...rows.map(r=>r[k]))
  const sum=k=>rows.reduce((s,r)=>s+r[k],0)
  const [fps,p95,p99,calls,triangles,mb]=preset==='safe'?[30,36,50,95,260000,128]:preset==='high'?[60,18.5,25,210,950000,352]:[60,18.5,25,150,550000,224]
  const minimum=Math.min(...rows.map(r=>r.fps))
  const issues=[]
  if(Math.round(minimum)<fps)issues.push('cadence')
  for(const [key,target] of Object.entries({p95,p99,calls,triangles,estimatedMiB:mb}))if(max(key)>target)issues.push(key)
  const row={channel,preset,fps:minimum,p50:max('p50'),p95:max('p95'),p99:max('p99'),calls:max('calls'),triangles:max('triangles'),
   mb:max('estimatedMiB'),over50:sum('over50'),over100:sum('over100'),stall:max('longest'),changes:sumChanges(rows),issues}
  table.push(row)
 }
}
function sumChanges(rows){return rows.reduce((a,b)=>a+b.sizes.length-1,0)}
console.table(table)
await writeFile(dir+'matrix.json',JSON.stringify(table,null,2))
const labels={safe:'Safe',high:'High',balanced:'Balanced',auto:'Adaptive'}
const photos=[
 ['field','Race','Red Sail Sprint · Five rivals share the first bend.'],
 ['dusk','Crossing','Bellwater · Follow the lanterns across the stone road.'],
 ['mirror','Touch','800 × 450 · Mirrored touch layout with larger riding instruments.'],
 ['bindings','Controls','Select a key and press its replacement. Assigned keys swap.'],
 ['mix','Audio','Mute the valley, keep hoofbeats and bells, or ride by visual cues alone.'],
 ['safe','Safe','Oak Bridge · 960 × 540 drawing buffer.'],
 ['balanced','Balanced','Oak Bridge · 1280 × 720 drawing buffer.'],
 ['high','High','Oak Bridge · 1920 × 1080 drawing buffer.'],
 ['fallback','Fallback','Simulated loss of all four WebP images. Check the route and obstacles.']
]
const lines=table.map(r=>'<tr><th>'+ (r.channel==='chrome'?'Chrome':'Edge')+'</th><td>'+labels[r.preset]+'</td><td>'+r.fps+'</td><td>'+r.p95+'</td><td>'+r.p99+'</td><td>'+r.over100+'</td><td class="'+(r.issues.length?'miss':'pass')+'">'+(r.issues.length?'Below target':'Met target')+'</td></tr>').join('')
const body=`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Wildrein · Device review</title>
<style>
*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 60% 0,#244e40,#0d211e 75%);color:#fff3d8;font:16px/1.5 system-ui,sans-serif}
main{width:min(94%,1100px);margin:auto;padding:32px 0 50px}header,nav,footer{display:flex;align-items:center;flex-wrap:wrap;gap:7px}header,footer{justify-content:space-between}
h1,h2{font:normal clamp(30px,5vw,52px)/1.1 Georgia,serif;margin:6px 0}h2{font-size:28px;margin-top:32px}
small{color:#f5c983;letter-spacing:.18em;text-transform:uppercase;font-weight:650}
a{color:#ffdc98}header a,button{border:1px solid #ffe8a833;border-radius:6px;padding:10px 13px;background:#132822;font:600 14px system-ui;color:#fff4dc;cursor:pointer;text-decoration:none}
button[aria-pressed=true],header a,button:hover{background:#f7d496;color:#0a2e28}nav{margin:20px 0 12px}
figure{background:#0b1e1c;border-radius:9px;overflow:hidden;margin:0;border:1px solid #ffd59a47}
img{display:block;width:100%;height:min(52vw,60vh);object-fit:contain}figcaption{padding:14px}
p,footer{color:#dfddc7;font-size:14px}section{overflow:auto}table{width:100%;border-collapse:collapse;white-space:nowrap;font-variant-numeric:tabular-nums;font-size:14px}
th,td{padding:10px;text-align:right;border-bottom:1px solid #e7f5d61c}th:first-child,td:nth-child(2){text-align:left}
.miss{color:#ffbe92}.pass{color:#a7e7bd}footer{margin-top:26px}
</style>
<main><header><div><small>Wildrein · Phase 8</small><h1>Device review</h1></div><a href="../../output/Wildrein-Phase-8.html">Ride offline →</a></header>
<nav aria-label="Review captures"></nav>
<figure><img src="field.png" alt="Red Sail Sprint"><figcaption aria-live="polite"></figcaption></figure>
<h2>Frame pacing on Intel UHD</h2>
<p>Three 90-second rides per setting. Each column shows the worst run for that measure. Stall counts include all three runs.</p>
<section><table><thead><tr><th>Browser</th><th>Preset</th><th>FPS</th><th>p95 ms</th><th>p99 ms</th><th>Stalls &gt;100 ms</th><th>Result</th></tr></thead><tbody>${lines}</tbody></table></section>
<p>Safe aims for 30 FPS. The other settings aim for 60. The tests include five opponents, repeated turns on Oak Bridge and the crossing at dusk. Touch views use browser emulation.</p>
<footer><a href="../../docs/reports/P08.md">Read the report</a><span>Use the arrow keys to change views</span><a href="matrix.json">View measurements</a></footer></main>
<script>
const shots=${JSON.stringify(photos)}
const nav=document.querySelector('nav'),photo=document.querySelector('img')
let index=0
function choose(id){
 index=(id+shots.length)%shots.length
 const [file,name,caption]=shots[index]
 photo.src=file+'.png';photo.alt=name
 document.querySelector('figcaption').textContent=caption
 Array.from(nav.children).forEach((el,i)=>el.setAttribute('aria-pressed',String(i===index)))
}
shots.forEach((s,i)=>{const b=document.createElement('button');b.textContent=s[1];b.onclick=()=>choose(i);nav.append(b)})
addEventListener('keydown',e=>{if(e.key==='ArrowLeft')choose(index-1);if(e.key==='ArrowRight')choose(index+1)})
choose(0)
</script></html>`
await writeFile(dir+'index.html',body)
const browser=await chromium.launch({channel:'chrome'})
try{
 for(const width of [390,1280]){
  const p=await browser.newPage({offline:true,viewport:{width,height:780}})
  await p.goto(pathToFileURL(dir+'index.html').href)
  assert.equal(await p.locator('tbody tr').count(),8)
  for(const b of await p.locator('nav button').all()){
   await b.click()
   await p.locator('img').evaluate(img=>img.decode())
  }
  await p.keyboard.press('ArrowRight')
  assert.equal(await p.locator('img').getAttribute('src'),'field.png')
  assert.equal(await p.evaluate(()=>document.body.scrollWidth),width)
  await p.locator('header a').click()
  await p.locator('canvas[aria-label]').waitFor()
  await p.close()
 }
}finally{await browser.close()}
