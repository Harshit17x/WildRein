import * as T from 'three'
import {SunRoad} from './sun/story.ts'
import {sunWorld} from './sun/world.ts'
import {sunChart} from './sun/chart.ts'
import {GhostRoad} from './hollow/story.ts'
import {hollowWorld} from './hollow/world.ts'
import {woodMap} from './hollow/map.ts'
import type {Ride} from './coast/watch.ts'
import {Voyage} from './coast/voyage.ts'
import {seaChart} from './coast/chart.ts'
import {coastWorld} from './coast/world.ts'
import {leadEast} from './jungle/deliveryRoad.ts'
import {arrival} from './jungle/voyage.ts'
import {guide} from './jungle/guide.ts'
import {Expedition,unlocked} from './jungle/expedition.ts'
import {jungleWorld} from './jungle/world.ts'
import {start as jungleGate} from './jungle/land.ts'
import './jungle/guide.css'
import { Clock } from './app/clock.ts'
import { Session } from './app/session.ts'
import {connect,type Portal} from './platform/crazygames.ts'
import { local } from './platform/local.ts'
import { Actions,rideKeys } from './input/actions.ts'
import { horse,patHorse,stepHorse,type RideEvent } from './ride/horse.ts'
import {nearestUndiscovered,ScoutPulse} from './ride/instinct.ts'
import {fireflyDrift} from './view/fireflies.ts'
import {patLine,ensureCare} from './progress/care.ts'
import {recordFlowBonus} from './progress/ladder.ts'
import {trackForContext} from './audio/music.ts'
import {shouldShowWelcome,showWelcome} from './ui/welcome.ts'
import {createDialogue} from './ui/dialogue.ts'
import {Telemetry} from './platform/telemetry.ts'
import {AdManager} from './platform/ads.ts'
import {OakVisit,post as oakPost} from './discovery/oak.ts'
import {oakLights,signalHouse} from './view/oak.ts'
import {saddleUp,seeking,lightBridge} from './progress/keepsakes.ts'
import { Lookout } from './ride/lookout.ts'
import {HomePair} from './ride/homePair.ts'
import { Trail,length as trailLength } from './ride/trail.ts'
import { world } from './world/surface.ts'
import { landscape } from './view/valley/assets.ts'
import { valley } from './view/valley.ts'
import { obstacles } from './view/efforts.ts'
import { mount, mareAsset } from './view/horse.ts'
import { mount as proxy } from './view/proxy.ts'
import { study } from './view/study.ts'
import {wake} from './view/wake.ts'
import {hoofDust} from './view/hoofDust.ts'
import { RiderCamera } from './view/camera.ts'
import { RideSound } from './audio/ride.ts'
import { panRelativeToCamera } from './audio/synth.ts'
import {mapped,options,usesTouch,keyName} from './ui/options.ts'
import { $,hud } from './ui/ride.ts'
import {mountWorldCards} from './ui/worlds.ts'

import {Save} from './progress/save.ts'
import {settle,bond} from './progress/rewards.ts'
import {stable} from './ui/stable/index.ts'
import {barn} from './view/barn.ts'
import {livery,reinTrim} from './view/livery.ts'
import {silks} from './view/silks.ts'
import {journey} from './discovery/journey.ts'
import {atlas} from './ui/atlas.ts'
import {route,selectCourse,contracts,lap,laps} from './race/course.ts'
import {Sprint} from './race/race.ts'
import {field,fieldIndices} from './view/field.ts'
import {track} from './view/sprint.ts'
import {sprintHud} from './ui/sprint.ts'
import './ui/valley.css'
import './ui/engagement.css'
import {dayNumber,featured,recordRace,ribbonNews,stamp} from './progress/journal.ts'
import {championship,headline} from './ui/cup.ts'
import {bit,postHeat,score,togetherTicks,homecoming} from './progress/cup.ts'
import {riders} from './race/opponent.ts'
import {horses,rank,ranks,levels} from './progress/profile.ts'
import {nextCourses} from './progress/performance.ts'

import {prepareLand,prepareCourse} from './view/generation/client.ts'
import {yieldToBrowser} from './app/yield.ts'
// Submit shader work while the CPU is building the rest of the scene.
// A missing parallel extension uses the existing on-demand renderer path.
function warmPrograms(renderer:T.WebGLRenderer,objects:T.Object3D,camera:T.Camera,target:T.Scene){
 if(renderer.extensions.has('KHR_parallel_shader_compile')&&!renderer.getContext().isContextLost())
  return renderer.compileAsync(objects,camera,target)
}
async function prepareValley(canvas:HTMLCanvasElement,gl:WebGL2RenderingContext,horse:ReturnType<typeof mareAsset>){
 const scene=new T.Scene()
 const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true})
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFShadowMap
 const {maps,ready}=landscape(texture=>{
  if(!gl.isContextLost())renderer.initTexture(texture)
 })
 const geometry=prepareLand()
 performance.mark('land-sent')
 const camera=new T.PerspectiveCamera()
 let landShaders:ReturnType<typeof warmPrograms>
 const building=valley(scene,maps,geometry,()=>{landShaders=warmPrograms(renderer,scene,camera,scene)})
 const coat=horse.then(asset=>{
  performance.mark('horse-parsed')
  return warmPrograms(renderer,asset.scene,camera,scene)
 })
 void ready.then(()=>performance.mark("textures"))
 const effects=obstacles(scene)
 const [environment]=await Promise.all([building,ready,coat])
 await landShaders
 return {scene,maps,environment,renderer,effects}
}
const portalBuild=import.meta.env.MODE==='basic'
const game=$('game')
const canvas=document.createElement('canvas')
const gl=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'})
if(!gl)game.innerHTML='<p role="alert">Wildrein needs WebGL 2. Enable hardware acceleration in your browser, then reload this page.</p>'
else {
 const loadingKeys=new Set<string>()
 const down=(e:KeyboardEvent)=>{if(!e.ctrlKey&&!e.metaKey&&!e.altKey)loadingKeys.add(e.code)}
 const up=(e:KeyboardEvent)=>loadingKeys.delete(e.code)
 const release=()=>loadingKeys.clear()
 window.addEventListener('keydown',down)
 window.addEventListener('keyup',up)
 window.addEventListener('blur',release)
 const inspect=!portalBuild&&(location.hash==='#study'||document.body.hasAttribute('data-study'))
 const connection=portalBuild?connect():undefined
 performance.mark('saddling')
 const horseAsset=mareAsset(inspect)
 Promise.all([horseAsset,inspect?undefined:prepareValley(canvas,gl,horseAsset),connection]).then(([asset,prepared,portal])=>{
  performance.mark('valley-ready')
  game.replaceChildren()
  if(!prepared)study(game,canvas,gl,asset)
  else start(gl,asset,loadingKeys,prepared,portal)
 }).catch(error=>{
  void connection?.then(p=>p.loaded())
  console.error(error)
  game.innerHTML='<p role="alert">Sienna could not load. Check your connection.</p><button id="retryLoad">Try again</button>'
  $('retryLoad').onclick=()=>location.reload()
 }).finally(()=>{
  window.removeEventListener('keydown',down)
  window.removeEventListener('keyup',up)
  window.removeEventListener('blur',release)
 })
}

function start(gl:WebGL2RenderingContext,asset:Awaited<ReturnType<typeof mareAsset>>,held:Set<string>,{maps,scene,environment,renderer,effects}:Awaited<ReturnType<typeof prepareValley>>,portal?:Portal){
 const debug=!portalBuild&&new URLSearchParams(location.search).has('review')
 const view=new RiderCamera()
 const dust=hoofDust(maps,asset.grain)
 const mare=debug&&location.search.includes('proxy')?undefined:mount(scene,asset)
 const drawHorse:ReturnType<typeof mount>['draw']=mare?.draw??proxy(scene)
 performance.mark('mounted')
 const audio=new RideSound()
 portal?.bindMute(value=>audio.platformMute(value))
 // Collapse same-turn menu transfers into one edge, e.g. home to map.
 let queued=false,focusPause=false
 function syncPlay(){
  queued=false
  if(first)return
  const on=!(session.paused||panel.podium.open||ui.home.open||yard.active||map.book.open||loading)
  audio.setBarn(yard.active)
  audio.setTrack(trackForContext({racing:!!race,touring:!!race?.tour,jungle:!!jungle,coast:!!coast,hollow:!!wood,sun:!!sun}))
  local.active(on)
  if(!focusPause)portal?.active(on)
 }
 function changed(){
  if(!queued){queued=true;queueMicrotask(syncPlay)}
 }
 const session=new Session({active:changed})
 const h=horse(),prev=horse(),frame=horse(),events:RideEvent[]=[]
 const a=new Actions(),clock=new Clock()
 renderer.info.autoReset=false
 game.append(canvas)
 const pair=new HomePair()
 const trail=new Trail(),lookout=new Lookout()
 const ui=hud(game,trail,duck=>audio.signal(duck))
 const dialogue=createDialogue(game)
 const scout=new ScoutPulse()
 const wisps=portalBuild?undefined:fireflyDrift(scene)
 const telemetry=portalBuild?undefined:new Telemetry(true)
 const ads=portalBuild?undefined:new AdManager(true,Date.now(),{before:()=>pause('blur'),after:()=>session.clear('blur')})
 telemetry?.track('session_start')
 const panel=sprintHud(game),entry=$<HTMLButtonElement>('raceEntry')
 let race:Sprint|undefined,stage:Awaited<ReturnType<typeof track>>|undefined,group:Awaited<ReturnType<typeof field>>|undefined
 let effects3p:ReturnType<typeof wake>|undefined
 let playerSilks:ReturnType<typeof silks>|undefined
 function trackside(visible:boolean){
  if(!mare||!playerSilks||playerSilks.mesh.visible===visible)return
  playerSilks.mesh.visible=visible
  for(const {grip,ribbon} of mare.tack!.links)grip.visible=ribbon.visible=!visible
 }
 let loading=false,startSeed=1,returnPoint=horse()
 const menu=$<HTMLDialogElement>('pauseTitle').closest('dialog')!
 const quality=$<HTMLSelectElement>('quality')
 let pendingResize=false,scale=1,first=true,last=0,n=0,seconds=0,slow=0,fast=0
 function resize(){
  const max=quality.value==='high'?1920:quality.value==='safe'?960:1280
  const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight)
  const r=Math.min(devicePixelRatio,max/w,max*9/16/h)*(quality.value==='auto'?scale:1)
  renderer.setSize(Math.max(1,Math.round(w*r)),Math.max(1,Math.round(h*r)),false)
  view.camera.aspect=w/h;view.camera.updateProjectionMatrix()
  renderer.shadowMap.enabled=quality.value!=='safe'&&(quality.value!=='auto'||scale>.8)
  $('resolution').textContent=canvas.width+' × '+canvas.height+' · '+(quality.value==='auto'?Math.round(100*scale)+'% adaptive':'Fixed')+
   (renderer.shadowMap.enabled?'':' · Shadows off')
 }
 window.addEventListener('resize',resize)
 quality.onchange=()=>{scale=1;slow=fast=n=seconds=0;resize()}
 resize()
 let drag=-1,px=0,py=0,sticking=-1,moved=false
 function clear(startingRace=false,keepForward=false){
  h.reinTicks=0
  a.clear(startingRace,keepForward);clock.reset();last=0;drag=sticking=-1
  $('stick').firstElementChild!.removeAttribute('style')
 }
 function pause(reason:'blur'|'hidden'|'menu'|'context'='menu'){
  if((reason==='blur'||reason==='hidden')&&!session.paused&&!map.book.open&&!yard.active&&!panel.podium.open&&!ui.home.open)focusPause=true
  if(loading)loadId++
  if(map.book.open)map.close()
  if(ui.home.open||panel.podium.open)return
  session.pause(reason);clear();audio.setMute(audio.muted,true)
  if(!menu.open){
   const away=!!(sun||wood||coast||jungle||race)
   $('pauseStable').hidden=away||mystery.on||ui.home.open||panel.podium.open
   $('pauseReturn').hidden=!away
   settings.open();menu.showModal()
  }
  if(reason==='blur'||reason==='hidden')hadLock=false
  if(document.pointerLockElement)document.exitPointerLock()
 }
 function resume(){
  if(gl.isContextLost()||!session.resume())return
  focusPause=false;changed()
  clear();menu.close();audio.setMute(audio.muted,false);audio.unlock();audio.cue('uiSoft')
 }
 const store=portal?.store??new Save()
 const dress=mare?livery(mare):undefined
 const oak=new OakVisit()
 let lights:ReturnType<typeof oakLights>|undefined,answer:ReturnType<typeof signalHouse>|undefined
 const yard=stable(game,store,()=>barn(asset,maps),audio,on=>{
  clear();Object.assign(prev,h);changed()
  if(on){
   if(document.pointerLockElement)document.exitPointerLock()
   audio.unlock();audio.cue('barnOpen')
   if(store.p.seals.includes(10))audio.chime(0,true)
  }else{audio.cue('barnClose');view.reset()}
 },()=>map.open(true),()=>{
  reset();oak.guided=true
  ui.say('Ride forward to follow the sketch · Steer to leave the guide',5)
 })
 let raceDay=dayNumber(),raceNumber=0,lastSplitCount=1,hadLapBell=false,flyTriggered=false
 const passCooldown=new Int32Array(6)
 const mystery=journey(asset,game,h,mare,scene,maps,audio,store,yard.tell,()=>{
  clear();Object.assign(prev,h);view.reset();ui.reset();trail.reset();lookout.reset();oak.reset();effects.reset();dust.reset()
 })
 $('quitQuest').onclick=()=>{mystery.leave();resume()}
 function placeAtMill(){
  pair.tick(h,0)
  trail.reset();trail.next=3
  Object.assign(h,trail.recover());Object.assign(prev,h);view.reset();ui.reset()
 }
 if(store.p.ground==='mill'){
  placeAtMill()
 }
 mystery.restore()
 function visit(){
  if(!sun&&!wood&&!coast&&!jungle&&!session.paused&&!race&&!loading&&!mystery.on&&!yard.active&&!ui.home.open&&!panel.podium.open)yard.open()
 }
 $('visit').onclick=visit
 const stages=new Map<number,Awaited<ReturnType<typeof track>>>(),crew=new T.Group()
 let indices:ReturnType<typeof fieldIndices>|undefined
 function prepareIndices(){
  return indices??=fieldIndices().catch(error=>{indices=undefined;throw error})
 }
 let preparing:ReturnType<typeof field>|undefined,missedVisit=false
 function prepareRiders(){
  return preparing??=prepareIndices().then(data=>field(crew,asset,data)).then(rows=>group=rows).catch(error=>{
   preparing=undefined
   throw error
  })
 }
 const mounting=document.createElement('div')
 mounting.id='mounting';mounting.hidden=true;mounting.setAttribute('role','status')
 game.append(mounting)
 let loadId=0
 const map=atlas(game,store,(id,tour,post)=>{
  if(sun||wood||coast||jungle)leaveWorld()
  if(race)leave()
  if(post===0||post===1){
   reset()
   if(post===1){
    placeAtMill()
    store.change(p=>{p.ground='mill'})
   }
  }else void enter(id,tour)
 },on=>{
  clear();audio.setMute(audio.muted,on,on);changed()
  if(document.pointerLockElement){hadLock=false;document.exitPointerLock()}
 },()=>{audio.unlock();audio.cue('sketch');audio.cue('waxSeal');audio.chime(0)},kind=>{
  audio.unlock()
  if(kind==='open')audio.cue('mapOpen')
  else if(kind==='close')audio.cue('mapClose')
  else if(kind==='travel')audio.cue('travel')
  else if(kind==='post')audio.cue('post')
  else if(kind==='sketch')audio.cue('sketch')
 })
 if(!portalBuild)map.bindCatalog(previewWorld=>mountWorldCards(store,previewWorld))
 let jungle:Expedition|undefined,forest:ReturnType<typeof jungleWorld>|undefined
 const guidebook=portalBuild?undefined:guide(game,store,()=>void travelJungle(),leaveJungle,()=>map.close(),i=>{
  if(!jungle)return
  if(i===-50&&jungle.wren.memory){
   const beside=jungle.wren.arrival
   jungle.reset(jungle.wren.active)
   jungle.checkpoint=jungle.wren.arrival
   placeInJungle(beside,beside.yaw);audio.cue('travel');return
  }
  if(i<=-20){
   const id=-20-i
   if(id>=12||!(jungle.book.explored&1<<id))return
   jungle.reset();jungle.checkpoint=arrival(id)
   placeInJungle(jungle.checkpoint,jungle.checkpoint.yaw);audio.cue('travel');return
  }
  if(i<0){
   const slot=-1-i,s=jungle.secrets[slot]
   if(!s||!(jungle.book.rumours&1<<slot))return
   jungle.reset();jungle.checkpoint={x:s.x,z:s.z+9}
   placeInJungle(jungle.checkpoint);audio.cue('travel');return
  }
  if(!(jungle.book.known&1<<i))return
  const site=jungle.sites[i]
  const z=site.z+(site.kind==='trial'?24:site.kind==='vault'?46:9)
  jungle.reset();jungle.checkpoint={x:site.x,z}
  placeInJungle(jungle.checkpoint);audio.cue('travel')
 },(mode,bend)=>{
  if(!jungle)return
  const j=jungle
  if(mode==='free'){
   j.delivery.reset();h.listen=0;j.checkpoint={x:h.x,z:h.z,yaw:h.yaw}
  }else if(mode==='recover')j.delivery.recover(h)
  else{
   j.reset()
   if(!j.delivery.start(mode,h,bend))return
   j.checkpoint={x:h.x,z:h.z,yaw:h.yaw}
  }
  resetDeliveryView()
 },()=>showMap())
 function resetDeliveryView(){
  Object.assign(prev,h);view.reset();ui.reset();clear();dust.reset();audio.resetEdges();audio.cue('travel')
 }
 let coast:Voyage|undefined,bayWorld:ReturnType<typeof coastWorld>|undefined
 let wood:GhostRoad|undefined,woods:ReturnType<typeof hollowWorld>|undefined
 const chart=portalBuild?undefined:seaChart(game,travelCoast,leaveCoast,()=>map.close(),placeCoast,coastAction,selectRide)
 const pages=portalBuild?undefined:woodMap(game,enterWood,leaveWood,()=>map.close(),placeWood,side=>{
  if(!wood||session.paused||map.book.open)return
  audio.unlock();wood.choose(side);audio.cue('turn')
 },()=>{
  if(!wood||session.paused||map.book.open)return
  audio.unlock();a.press('KeyH','touch');a.release('KeyH','touch')
 })
 let sun:SunRoad|undefined,desert:ReturnType<typeof sunWorld>|undefined
 const hours=portalBuild?undefined:sunChart(game,enterSun,leaveSun,()=>map.close(),placeSun,()=>{
  if(!sun||session.paused||map.book.open)return
  audio.unlock();a.press('KeyH','touch');a.release('KeyH','touch')
 },guest=>{
  if(!sun||session.paused||map.book.open||!sun.seat(h,guest))return
  audio.unlock();audio.chime(0,true,1.16,2)
 },()=>!!sun&&!session.paused&&!map.book.open)
 function placeSun(i:number){
  if(!sun)return
  const {x,z,yaw}=sun.reset(i),support=sun.track.sampleSupport(x,z)
  Object.assign(h,horse(x,z,yaw),{breed:store.p.mount,y:support.height,surface:support.material,jungle:sun.track})
  Object.assign(prev,h);view.reset();ui.reset();clear();dust.reset();audio.resetEdges()
 }
 function leaveWorld(){
  if(sun)leaveSun()
  if(wood)leaveWood()
  if(coast)leaveCoast()
  if(jungle)leaveJungle()
  if(race)leave()
  if(mystery.on)mystery.leave()
 }
 function enterSun(){
  if(sun){if(map.book.open)map.close();return}
  if(!guidebook||!hours||!mare||loading||session.paused||yard.active||ui.home.open||panel.podium.open)return
  if(map.book.open)map.close()
  leaveWorld()
  audio.unlock();audio.cue('travel')
  if(document.pointerLockElement){hadLock=false;document.exitPointerLock()}
  sun=new SunRoad(store);desert=sunWorld(sun,asset)
  Object.assign(returnPoint,h);desert.scene.add(mare.root)
  guidebook.mode(true);hours.mode(true)
  placeSun(sun.book.step?sun.book.step:-1)
  applied=-1;changed()
 }
 function leaveSun(){
  if(!sun||!desert||!mare)return
  if(map.book.open)map.close()
  scene.add(mare.root);dust.reset();dust.draw(scene,0);audio.stopCall()
  Object.assign(h,returnPoint);Object.assign(prev,h)
  hours!.mode(false);guidebook!.mode(false)
  desert.dispose();sun=desert=undefined;applied=-1
  clear();view.reset();ui.reset();audio.resetEdges();audio.cue('travel');changed()
 }
 function placeWood(post:number){
  if(!wood)return
  const {x,z,yaw}=wood.reset(post),support=wood.ground.sampleSupport(x,z)
  Object.assign(h,horse(x,z,yaw),{breed:store.p.mount,y:support.height,surface:support.material,jungle:wood.ground})
  Object.assign(prev,h);view.reset();ui.reset();clear();dust.reset();audio.resetEdges()
 }
 function enterWood(){
  if(wood){if(map.book.open)map.close();return}
  if(!guidebook||!pages||!mare||loading||session.paused||yard.active||ui.home.open||panel.podium.open)return
  if(map.book.open)map.close()
  leaveWorld()
  audio.unlock();audio.cue('travel')
  if(document.pointerLockElement){hadLock=false;document.exitPointerLock()}
  const journey=new GhostRoad(store)
  woods=hollowWorld(journey,asset);wood=journey
  Object.assign(returnPoint,h);woods.scene.add(mare.root)
  guidebook.mode(true);pages.mode(true)
  placeWood(wood.book.seen?wood.book.step:-1)
  applied=-1;changed()
 }
 function leaveWood(){
  if(!wood||!woods||!mare)return
  if(map.book.open)map.close()
  scene.add(mare.root);dust.reset();dust.draw(scene,0);audio.stopCall()
  Object.assign(h,returnPoint);Object.assign(prev,h)
  pages!.mode(false);guidebook!.mode(false)
  woods.dispose();woods=wood=undefined;applied=-1
  clear();view.reset();ui.reset();audio.resetEdges();audio.cue('travel');changed()
 }
 function placeCoast(post:number){
  if(!coast)return
  if(post===-1){
   if(coast.watch||store.p.sun?.step!==5)return
   coast.free=true
  }else coast.reset(post)
  const {x,z,yaw}=post===-1?{x:14,z:-41,yaw:0}:coast.landing,{height,material}=coast.ground.sampleSupport(x,z)
  Object.assign(h,horse(x,z,yaw),{y:height,surface:material,breed:coast.mount,jungle:coast.ground})
  Object.assign(prev,h);view.reset();ui.reset();clear();dust.reset();audio.resetEdges()
 }
 function travelCoast(){
  if(coast){if(map.book.open)map.close();return}
  if(!guidebook||!chart||!mare||loading||session.paused||yard.active||ui.home.open||panel.podium.open)return
  if(map.book.open)map.close()
  leaveWorld()
  audio.unlock();audio.cue('travel')
  if(document.pointerLockElement){hadLock=false;document.exitPointerLock()}
  const v=new Voyage(store)
  bayWorld=coastWorld(v,asset);coast=v
  Object.assign(returnPoint,h)
  bayWorld.scene.add(mare.root)
  guidebook.mode(true);chart.mode(true);placeCoast(v.book.post);applied=-1;changed()
 }
 function leaveCoast(){
  if(!coast||!mare||!bayWorld)return
  if(map.book.open)map.close()
  scene.add(mare.root);dust.reset();dust.draw(scene,0);audio.stopCall()
  Object.assign(h,returnPoint);Object.assign(prev,h)
  chart!.mode(false);guidebook!.mode(false)
  bayWorld.dispose();bayWorld=coast=undefined;applied=-1
  clear();view.reset();ui.reset();audio.resetEdges();audio.cue('travel');changed()
 }
 function rebuildCoast(post:number){
  if(!coast||!mare||!bayWorld)return
  const old=bayWorld
  bayWorld=coastWorld(coast,asset)
  bayWorld.scene.add(mare.root);dust.draw(bayWorld.scene,0);old.dispose()
  applied=-1;placeCoast(post)
  if(!view.comfort&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
   canvas.animate([{opacity:.3},{opacity:1}],{duration:580})
 }
 function selectRide(mode?:Ride,resume=true){
  if(!coast||!mare||!bayWorld)return
  if(map.book.open)map.close()
  audio.unlock();audio.stopCall()
  coast.select(mode,resume)
  rebuildCoast(coast.book.post)
  audio.cue('travel')
 }
 function coastAction(){
  if(!coast||!bayWorld||!chart||!mare||session.paused||map.book.open||!chart.action(coast,h))return
  audio.unlock()
  if(coast.watch){
   if(coast.watch.trail&&coast.watch.result&&!coast.book.heard){
    coast.watch.reply(h)
    void audio.neigh(3)
   }else showMap()
  }else if(coast.atFort(h)||coast.inspectBoat(h)){
   chart.open(coast,h,true);map.open()
  }else if(coast.changeTide(h)){
   rebuildCoast(1);audio.chime(0,true)
   coast.message(coast.book.high?'The pier rises · Follow the red pennants':'The tide draws back · The hull is open',h.tick)
  }else if(coast.taken&&!coast.done){placeCoast(1);audio.cue('travel')}
  else{chart.open(coast,h,true);map.open()}
 }
 function placeInJungle(at:{x:number,z:number},yaw=0){
  if(!jungle)return
  const {height,material}=jungle.ground.sampleSupport(at.x,at.z)
  Object.assign(h,horse(at.x,at.z,yaw),{y:height,surface:material,breed:store.p.mount,jungle:jungle.ground})
  Object.assign(prev,h);view.reset();ui.reset();clear();dust.reset();audio.resetEdges()
 }
 const cupDesk=portalBuild?undefined:championship(store,id=>{
  map.close()
  if(race)leave()
  void enter(id,false,true)
 },()=>void travelJungle(true))
 async function travelJungle(visit=false){
  if(jungle&&!visit){if(map.book.open)map.close();return}
  if(!guidebook||!mare||session.paused||loading||yard.active||ui.home.open||panel.podium.open)return
  if(map.book.open)map.close()
  leaveWorld()
  audio.unlock();audio.cue('travel')
  if(document.pointerLockElement){hadLock=false;document.exitPointerLock()}
  const request=++loadId
  loading=true;changed();mounting.textContent='Entering the Forgotten Jungle…';mounting.hidden=false
  try{
   await new Promise<void>(done=>requestAnimationFrame(()=>done()))
   await yieldToBrowser()
   if(request!==loadId||session.paused)return
   const expedition=new Expedition(store,s=>{
    if(s.includes('snapping'))audio.cue('turn')
    else if(s.startsWith('The stone sings'))audio.chime(0,false,s.includes('1 /')?.75:1)
    else if(s.startsWith('Gate '))audio.cue('split')
    else audio.chime(0,s.includes('gold')||s.includes('Starwake'),s.startsWith('The Rain Choir')?1.25:1)
   })
   const region=jungleWorld(expedition,asset)
   forest=region;jungle=expedition
   Object.assign(returnPoint,h)
   region.scene.add(mare.root)
   guidebook.mode(true)
   if(visit&&homecoming(store.p)){
    const at=jungle.wren.arrival
    jungle.checkpoint=at;placeInJungle(at,at.yaw)
   }else placeInJungle(jungleGate)
   applied=-1
  }catch(e){console.warn(e);ui.say('Jungle unavailable · Try again',4)}
  finally{loading=false;mounting.hidden=true;last=0;changed()}
 }
 function leaveJungle(){
  if(!jungle||!mare||!forest)return
  if(map.book.open)map.close()
  scene.add(mare.root);dust.reset();dust.draw(scene,0);audio.stopCall()
  Object.assign(h,returnPoint);Object.assign(prev,h)
  guidebook!.mode(false)
  forest.dispose()
  jungle=forest=undefined;applied=-1
  clear();view.reset();ui.reset();audio.resetEdges();audio.cue('travel');changed()
 }
 function showMap(showAll=false){
  cupDesk?.refresh()
  if(sun){
   if(!session.paused&&!loading){hours!.open(sun,h);map.open(false,showAll)}
   return
  }
  if(wood){
   if(!session.paused&&!loading){pages!.open(wood,h);map.open(false,showAll)}
   return
  }
  if(coast){
   if(!session.paused&&!loading){chart!.open(coast,h);map.open(false,showAll)}
   return
  }
  if(jungle){
   if(!session.paused&&!loading){guidebook!.open(jungle,h);map.open(false,showAll)}
   return
  }
  if(!loading&&!session.paused&&!yard.active&&!mystery.on&&!ui.home.open&&!panel.podium.open&&(!race||race.tour))map.open(false,showAll)
 }
 if(guidebook)$('echoCall').onclick=()=>{
  if(!jungle||session.paused||map.book.open)return
  audio.unlock();a.press('KeyH','touch');a.release('KeyH','touch')
 }
 $('valleyMap').onclick=()=>showMap()
 $('trailExit').onclick=leave
 let pairedCue=false
 function launch(tour=false,cup=false){
  pairedCue=false
  changed()
  if(!stage||(!group&&!tour))return
  if(!race)Object.assign(returnPoint,h)
  audio.stopCall()
  trackside(false)
  if(!tour)audio.prepareCall()
  race=new Sprint(startSeed++,tour)
  if(cup&&!tour&&store.p.cup?.heats.length===route)race.cupRival=store.p.cup.rival
  group?.reference(!tour&&store.p.book.ghost?store.p.book.traces[route]:'')
  group?.returnRider()
  crew.visible=!tour;stage.scene.add(crew)
  map.mode(tour)
  raceDay=dayNumber();raceNumber=store.p.sequence+1
  race.assisted=$<HTMLInputElement>('assist').checked
  Object.assign(h,race.player.h);h.breed=store.p.mount;race.player.h=h
  Object.assign(prev,h);stage.scene.add(mare!.root)
  panel.mode(true);ui.reset();view.reset();clear(!tour);effects.reset();dust.reset()
  environment.plants.budget.seek(0,0)
  audio.setMute(audio.muted,false);audio.unlock();audio.resetEdges()
  lastSplitCount=1;hadLapBell=false;flyTriggered=false;passCooldown.fill(0)
  if(!tour)audio.startTone(false)
  entry.blur()
 }
 async function enter(id=0,tour=false,cup=false){
  if(sun||wood||coast||jungle)leaveWorld()
  if(yard.active||mystery.on||loading||race||!mare||session.paused||ui.home.open)return
  audio.unlock()
  if(stages.has(id)&&(tour||group)){
   selectCourse(id);stage=stages.get(id);launch(tour,cup);return
  }
  const request=++loadId
  performance.mark('grid-request')
  loading=true;changed();entry.disabled=true
  mounting.textContent=(tour?'Opening ':'Saddling up for ')+contracts.events[id]+'…'
  mounting.hidden=false
  try{
   await new Promise<void>(done=>requestAnimationFrame(()=>done()))
   await yieldToBrowser()
   if(request!==loadId)return
   selectCourse(id)
   // Use the index download window for track construction. Always settle
   // both jobs before another course can replace the shared route table.
   async function prepareField(){
    if(tour||group)return
    await prepareRiders()
    if(request===loadId)await warmPrograms(renderer,crew,view.camera,scene)
   }
   const jobs=await Promise.allSettled([stages.get(id)??track(maps,prepareCourse(id)),prepareField()])
   if(jobs[0].status==='rejected')throw jobs[0].reason
   stage=jobs[0].value
   stages.set(id,stage)
   if(jobs[1].status==='rejected')throw jobs[1].reason
   if(request!==loadId||session.paused||mystery.on||ui.home.open)return
   launch(tour,cup)
   performance.mark('grid-ready')
  }catch(error){
   console.warn(error);ui.say('Race unavailable  ·  Try again',4)
  }finally{
   mounting.hidden=true;loading=false;changed();entry.disabled=false;last=0
  }
 }
 function leave(){
  if(!race)return
  changed()
  audio.stopCall();trackside(false)
  map.mode(false);race=undefined;scene.add(mare!.root)
  Object.assign(h,returnPoint);Object.assign(prev,h)
  panel.mode(false);clear();ui.reset();view.reset();dust.reset();audio.resetEdges()
  audio.setMute(audio.muted,false);audio.cue('saddle')
  if(session.paused)resume()
 }
 entry.onclick=()=>void enter()
 $('free').onclick=leave
 $('again').onclick=()=>{
  ads?.tryTransitionBreak({nowMs:Date.now(),racing:false,inStoryPause:false},'rematch')
  launch()
 }
 $('roam').onclick=leave
 $('resultJournal').onclick=()=>{leave();map.open(true)}
 function suggestRide(before:typeof store.p){
  const p=store.p,unlocked=p.owned.find(id=>!before.owned.includes(id))
  $('again').textContent=race?.cupRival?'Single rematch':'Rematch ↻'
  if(race?.cupRival&&p.cup&&cupDesk){
   const c=p.cup,r=riders[c.rival],{you,them}=score(c),heat=c.heats.at(-1)!
   $('nextTag').textContent='Three Silks  ·  '+headline(c)+'  ·  You '+you+' – '+them+' '+r.name
   $('nextDetail').textContent=c.heats.length===3?r.name+' left a silk for '+p.names[heat.horse]+'.':
    (heat.paired?'Paired ◆ · ':'')+(heat.place<heat.other?'“I saw your line. I’ll try it next time.”':'“Ride with me. I’ll show you the turn.”')+' — '+r.name
   $('continueRace').textContent=c.heats.length===3?'Open your letter →':'Next · '+contracts.events[c.heats.length]+' →'
   $('continueRace').onclick=()=>{leave();map.open();cupDesk.open()}
   $('alternateRace').hidden=true
   return
  }
  const [missing=-1,alternative]=nextCourses(p.best)
  const goal=featured(),day=dayNumber(),rival=riders[goal.rival]
  const duel=p.book.duel<day
  const explore=unlocked===undefined&&missing<0&&!p.seals.includes(3)&&!duel
  const id=missing>=0?missing:duel?goal.course:(route+1)%3
  const news=ribbonNews(before,p)
  const title=unlocked!==undefined?'New horse':explore?'The third bell':missing>=0?'Next course':duel?'Today’s duel':'Next ride'
  $('nextTag').textContent=[title,news, p.book.duel>before.book.duel?'Duel won':''].filter(Boolean).join('  ·  ')
  $('nextDetail').textContent=unlocked!==undefined?horses[unlocked].trait:explore?'Find the sketch at Oak Bridge and follow the bell.':
   missing>=0&&!p.owned.includes(2)?'Finish a second course to unlock Flint.':
   id===goal.course&&duel?'Finish ahead of '+rival.name+' on '+rival.mount+'.':'Try a clean run or beat your best time.'
  const course=(n:number)=>contracts.events[n]+' · '+(contracts.laps[n]===2?'2 laps':'1 lap')
  const go=(n:number)=>{
   if(!panel.podium.open)return
   leave()
   if(explore){mystery.begin();return}
   if(unlocked!==undefined)store.change(d=>{saddleUp(d,unlocked)})
   void enter(n)
  }
  const other=$('alternateRace')
  other.hidden=alternative===undefined
  if(!other.hidden){
   other.textContent=course(alternative)
   other.onclick=()=>go(alternative)
  }
  $('continueRace').textContent=explore?'Follow the bell →':(unlocked!==undefined?'Ride '+p.names[unlocked]+' · ':'')+course(id)+' →'
  $('continueRace').onclick=()=>go(id)
 }
 panel.podium.oncancel=e=>{e.preventDefault();leave()}
 $('assist').onchange=()=>{if(race){race.assisted=$<HTMLInputElement>('assist').checked;race.player.lane=race.player.d}}
 function reset(recover=false,guided=false){
  oak.reset();dust.reset();audio.resetEdges()
  if(sun){placeSun(sun.below?recover?-3:-4:sun.replay?-2:recover?sun.book.step:-1);return}
  if(wood){placeWood(wood.run?-2:recover?wood.book.step:-1);return}
  if(coast?.watch){selectRide(coast.watch.mode,recover);return}
  if(coast){placeCoast(recover?coast.book.post:0);return}
  if(jungle?.delivery.mode){
   const n=jungle.delivery
   if(recover&&n.active)n.recover(h)
   else n.start(n.mode!,h,n.bend)
   resetDeliveryView();return
  }
  if(jungle){jungle.reset();if(!recover)jungle.checkpoint={...jungleGate};placeInJungle(jungle.checkpoint,jungle.checkpoint.yaw);return}
  if(mystery.on){mystery.recover();return}
  if(race){
   if(recover){race.recover();view.reset();clear();Object.assign(prev,h)}
   else launch(race.tour,!!race.cupRival)
   return
  }
  if(!recover)store.change(p=>{p.ground='rise'})
  if(!recover||trail.complete){trail.reset();lookout.reset();recover=false}
  pair.tick(h,0)
  const backAtRail=recover&&trail.stopped&&!session.paused
  Object.assign(h,recover?trail.recover(guided):horse());Object.assign(prev,h);view.reset()
  clear(false,backAtRail);ui.reset();effects.reset();if(recover)lookout.reset()
  if(backAtRail)ui.say(trail.guided?'Steady approach · Jump on gold':usesTouch()?'Push forward · Jump on gold':'Ride forward · Jump on gold',2)
 }
 const selector=$<HTMLSelectElement>('cameraMode')
 function labelView(){
  game.classList.toggle('chase',view.mode===2)
  canvas.setAttribute('aria-label',view.mode===2?'Third-person horseback view':'First-person horseback view')
 }
 function camera(mode=(view.mode+2)%3){
  if(mode===view.mode)return
  view.mode=mode;selector.value=String(mode);labelView()
  view.reset()
  const label=['Head camera','Body camera','Chase camera'][mode]
  if(!session.paused){
   audio.unlock();audio.cue('camera')
   if(race)panel.message(label,race.tick)
   else ui.say(label)
  }
 }
 selector.onchange=()=>camera(Number(selector.value))
 function mute(){
  audio.setMute(!audio.muted)
  $('mute').classList.toggle('off',audio.muted)
  $('mute').setAttribute('aria-label',audio.muted?'Enable audio':'Mute audio')
  if(!audio.muted){audio.unlock();audio.cue('uiSoft')}
 }
 function depart(choice:string){
  ui.home.close();game.classList.remove('riding')
  reset();audio.setMute(audio.muted,false);audio.unlock();audio.cue('ui');changed()
  if(choice==='homeRace')void enter()
  if(choice==='homeMap')showMap()
  if(choice==='homeStable')visit()
 }
 for(const id of ['homeAgain','homeMap','homeRace','homeStable'])$(id).onclick=()=>depart(id)
 $('pauseAtlas').onclick=()=>{resume();showMap(true)}
 $('pauseStable').onclick=()=>{resume();visit()}
 $('pauseJournal').onclick=()=>{resume();map.open(true)}
 $('pauseReturn').onclick=()=>{leaveWorld();resume()}
 $('steady').onclick=()=>{audio.unlock();audio.cue('saddle');reset(true,true)}
 $('rejoin').onclick=()=>{audio.unlock();audio.cue('saddle');reset(true)}
 $('recover').onclick=()=>{if(yard.active)yard.close();reset(true);resume()}
 $('pause').onclick=()=>pause()
 $('resume').onclick=resume
 $('restart').onclick=()=>{if(yard.active)yard.close();reset();resume()}
 $('view').onclick=()=>camera()
 $('mute').onclick=mute
 $<HTMLInputElement>('comfort').onchange=()=>{
  view.comfort=$<HTMLInputElement>('comfort').checked
  $<HTMLInputElement>('zoom').disabled=view.comfort
 }
 $('zoom').onchange=()=>view.zoom=$<HTMLInputElement>('zoom').checked
 $('fov').oninput=()=>{
  view.fov=Number($<HTMLInputElement>('fov').value)
  $('degrees').textContent=view.fov+'°'
 }
 const check=(id:string)=>$<HTMLInputElement>(id)
 const initial=store.p.settings
 if(!store.p.revision&&matchMedia('(prefers-reduced-motion: reduce)').matches)initial.comfort=true
 quality.value=initial.quality;view.fov=initial.fov;view.zoom=initial.zoom;view.comfort=initial.comfort
 view.mode=initial.camera;selector.value=String(view.mode);check('fov').value=String(initial.fov);$('degrees').textContent=initial.fov+'°'
 for(const id of ['comfort','zoom','assist','dwell'] as const)check(id).checked=initial[id]
 check('zoom').disabled=view.comfort
 if(initial.mute)mute()
 resize()
 const settings=options(menu,store.p.access,audio,()=>recordSettings())
 for(const code of held)if(rideKeys.includes(mapped(code)))a.press(mapped(code))
 function recordSettings(){
  if(check('assist').checked){
   if(coast)coast.free=false
   if(wood)wood.free=false
   if(sun)sun.free=false
  }
  store.change(p=>{
   p.access=structuredClone(settings.value)
   p.settings={mute:audio.muted,comfort:view.comfort,camera:view.mode,quality:quality.value,zoom:view.zoom,
    assist:check('assist').checked,dwell:check('dwell').checked,fov:view.fov}
  })
 }
 menu.addEventListener('change',recordSettings)
 menu.addEventListener('close',recordSettings)
 $('mute').addEventListener('click',recordSettings)
 $('view').addEventListener('click',recordSettings)
 menu.oncancel=e=>{e.preventDefault();resume()}
 window.addEventListener('blur',()=>pause('blur'))
 window.addEventListener('focus',()=>session.clear('blur'))
 document.addEventListener('visibilitychange',()=>document.hidden?pause('hidden'):session.clear('hidden'))
 canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault()
  if(!ui.home.open&&!panel.podium.open)pause('context')
  $('resolution').textContent='Graphics interrupted · Waiting to reconnect'
  check('resume').disabled=true
 })
 canvas.addEventListener('webglcontextrestored',()=>{
  renderer.info.autoReset=false
  session.clear('context');resize();clear()
  check('resume').disabled=false
 })
 window.addEventListener('keydown',e=>{
  if(document.querySelector('#welcomeGate')){
   const active=document.activeElement
   if(active?.id==='welcomeHorse')return
   if(e.code==='KeyW'||e.code==='ArrowUp'){
    document.querySelector<HTMLButtonElement>('#welcomeRide')?.click()
   }else return
  }
  if(document.querySelector('#saltwindMail[open]'))return
  if(menu.open&&settings.capture(e))return
  if(gl.isContextLost()){if(e.code==='Escape')e.preventDefault();return}
  const code=mapped(e.code)
  if(menu.open){
   if(code==='KeyP'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();resume()}
   return
  }
  if(ui.home.open){
   if(e.ctrlKey||e.altKey||e.metaKey)return
   if(code==='KeyR'&&!e.repeat)depart('homeAgain')
   if(code==='Space'&&e.repeat)e.preventDefault()
   return
  }
  if(e.ctrlKey||e.altKey||e.metaKey||panel.podium.open)return
  if(map.book.open){if(code==='KeyV'&&!e.repeat)map.close();return}
  if(yard.active){if(code==='Escape'&&!session.paused)yard.close();return}
  if(code==='KeyK'&&!e.repeat){
   const res=patHorse(h)
   if(res.ok){
    audio.unlock();audio.cue('pet')
    if(res.bonus){store.change(p=>{ensureCare(p).pats++});telemetry?.track('pat_horse')}
    ui.say(patLine(h.breed,store.p.names[store.p.mount],res.bonus),2.8)
   }
   return
  }
  if(code==='KeyL'&&!e.repeat&&!race){
   const now=performance.now()
   if(scout.trigger(now)){
    audio.unlock();audio.chime(0,true,1.18,1)
    ui.say('Lantern scout pulse active · Watch the wisps & ears',3.2)
   }else{
    ui.say('Scout pulse ready in '+scout.cooldownLeftSec(now)+' s',1.8)
   }
   return
  }
  if(code==='KeyV'&&!e.repeat){showMap();return}
  if(code==='KeyB'&&!e.repeat){visit();return}
  if(code==='KeyG'&&!e.repeat){void enter();return}
  if(code==='Escape'||code==='KeyP'){
   e.preventDefault()
   if(!e.repeat){if(session.paused)resume();else pause()}
   return
  }
  if(session.paused)return
  if(sun&&hours&&/^Digit[1-4]$/.test(code)&&!e.repeat&&hours.pick(Number(code.slice(-1))-1))return
  if(race?.tour&&map.near&&code==='KeyE'){if(!e.repeat)map.collect();return}
  if(!portalBuild&&code==='KeyJ'&&!e.repeat&&!race){if(jungle)leaveJungle();else void travelJungle();return}
  if(coast&&code==='KeyE'&&chart?.action(coast,h)){
   e.preventDefault();if(!e.repeat)coastAction();return
  }
  if(!sun&&!wood&&!coast&&!jungle&&!loading&&!race&&code==='KeyN'&&!e.repeat&&!mystery.on){mystery.begin();return}
  if(mystery.on&&(code==='KeyQ'||code==='KeyE'&&mystery.action)){
   e.preventDefault();if(!e.repeat)mystery.perform(code==='KeyQ');return
  }
  if(rideKeys.includes(code)){
   e.preventDefault()
   if(!e.repeat){audio.unlock();a.press(code)}
  }
  if(e.repeat)return
  if(code==='KeyR')reset()
  if(code==='KeyT')reset(true)
  if(code==='KeyC'){camera();recordSettings()}
  if(code==='KeyM'){mute();recordSettings()}
  if(code==='KeyX')view.center()
 })
 window.addEventListener('keyup',e=>a.release(mapped(e.code)))
 let hadLock=false
 document.addEventListener('pointerlockchange',()=>{
  const locked=document.pointerLockElement===canvas
  if(!locked&&hadLock&&!session.paused&&!yard.active&&!race?.result)pause()
  hadLock=locked
 })
 canvas.onpointerdown=e=>{
  if(session.paused||gl.isContextLost())return
  audio.unlock()
  if(e.detail===2||document.pointerLockElement===canvas){view.center();return}
  moved=false;drag=e.pointerId;px=e.clientX;py=e.clientY
  canvas.setPointerCapture(e.pointerId)
 }
 canvas.onpointermove=e=>{
  if(session.paused||e.pointerId!==drag||document.pointerLockElement)return
  if(Math.hypot(e.clientX-px,e.clientY-py)>1)moved=true
  view.look((e.clientX-px)*.0045,(e.clientY-py)*.0045)
  px=e.clientX;py=e.clientY
 }
 document.addEventListener('mousemove',e=>{
  if(document.pointerLockElement===canvas&&!session.paused)view.look(e.movementX*.0022,e.movementY*.0022)
 })
 canvas.onpointerup=e=>{
  if(e.pointerId!==drag)return
  drag=-1
  if(!moved&&e.pointerType==='touch')view.center()
  if(!moved&&e.pointerType==='mouse'&&!session.paused&&!document.pointerLockElement){
   try{Promise.resolve(canvas.requestPointerLock()).catch(()=>ui.say('Drag to look around'))}
   catch{ui.say('Drag to look around')}
  }
 }
 canvas.ondblclick=()=>view.center()
 canvas.onpointercancel=()=>{drag=-1}
 for(const [id,code] of [['jump','Space'],['duck','KeyE'],['sprint','KeyF']]){
  const button=$(id)
  const pointers=new Set<number>()
  button.onpointerdown=e=>{
   e.preventDefault();button.setPointerCapture(e.pointerId)
   pointers.add(e.pointerId);audio.unlock();a.press(code,'touch')
  }
  button.onlostpointercapture=button.onpointerup=button.onpointercancel=e=>{
   if(pointers.delete(e.pointerId)&&!pointers.size)a.release(code,'touch')
  }
  button.onblur=()=>{pointers.clear();a.release(code,'touch')}
 }
 $('neigh').onclick=()=>{
  if(!race||race.tour||session.paused||!race.call.available(race.tick))return
  audio.unlock()
  a.press('KeyH','touch');a.release('KeyH','touch')
 }
 const stick=$('stick')
 function moveStick(e:PointerEvent){
  if(sticking!==e.pointerId)return
  const bounds=stick.getBoundingClientRect()
  const x=e.clientX-bounds.left-bounds.width/2,y=e.clientY-bounds.top-bounds.height/2
  const len=Math.max(1,Math.hypot(x,y)/36)
  stick.firstElementChild!.setAttribute('style',`transform:translate(${(settings.value.mirror?-x:x)/len}px,${y/len}px)`)
  a.stickX=Math.abs(x)<6?0:Math.min(1,Math.max(-1,x/36))
  a.stickY=Math.abs(y)<6?0:Math.min(1,Math.max(-1,-y/32))
 }
 stick.onpointerdown=e=>{if(sticking!==-1)return;audio.unlock();sticking=e.pointerId;stick.setPointerCapture(sticking);moveStick(e)}
 stick.onpointermove=moveStick
 stick.onlostpointercapture=stick.onpointerup=stick.onpointercancel=e=>{
  if(sticking!==e.pointerId)return
  sticking=-1;a.stickX=a.stickY=0;stick.firstElementChild!.removeAttribute('style')
 }
 const samples:unknown[]=[],record:RideEvent[]=[],keys=['x','y','z','yaw','speed','turn','braking','cycle','vy','landing','duck'] as const
 // Fixed steps write the new pose at alpha 1. Rendering interpolates toward it.
 const rideTime=(alpha:number)=>((race?race.tick+181:h.tick)+alpha)/60
 function simulate(){
  if(ui.home.open)return
  Object.assign(prev,h)
  h.breed=coast?.mount??store.p.mount
  const command=a.readCommand(race?race.tick+181:h.tick+1)
  if(race){
   if(race.result)return
   race.step(command)
   map.update(race)
   const t=race.tick
   if(race.player.delay===84)dust.reset()
   dust.burst(h,race.events[0],rideTime(1))
   if(t%60===0&&t<=0)audio.startTone(t===0)
   if(race.cupRival&&race.pairedTicks===togetherTicks&&!pairedCue){
    pairedCue=true;audio.cue('waxSeal');panel.message('◆ Paired with '+riders[race.cupRival].mount,t)
   }
   if(t===46&&!race.cupRival&&!race.tour&&route===featured(raceDay).course&&store.p.book.duel<raceDay)panel.message('Today · Beat '+riders[featured(raceDay).rival].name,t)
   if(t===1&&race.call.strong&&!flyTriggered){flyTriggered=true;audio.cue('fly')}
   if(laps>1&&!hadLapBell&&race.player.s>=lap){hadLapBell=true;audio.cue('finalLap')}
   if(race.player.splits.length>lastSplitCount){
    lastSplitCount=race.player.splits.length
    if(!isFinite(race.player.time)&&!(laps>1&&race.player.s>=lap&&race.player.splits.length===1))audio.cue('split')
   }
   for(let i=1;i<=5;i++){
    const other=race.pack[i]
    if(!other.delay&&Math.abs(other.s-race.player.s)<38)dust.burst(other.h,race.events[i],rideTime(1),true)
    for(const hit of race.events[i])if(hit.type==='hoof'||hit.type==='land'||hit.type==='takeoff'||hit.type==='brush'||hit.type==='splash'||hit.type==='refuse')audio.rival(h,other.h,hit,view.yaw)
    if(!race.tour&&!other.delay&&Math.abs(other.s-race.player.s)<2.2&&Math.abs(other.d-race.player.d)<3.5&&Math.abs(h.speed-other.h.speed)>1.8&&t>passCooldown[i]){
     passCooldown[i]=t+90
     audio.overtake(panRelativeToCamera(other.h.x-h.x,other.h.z-h.z,h.yaw+view.yaw))
    }
   }
   for(const hit of race.events[0]){
    if(hit.type==='neigh'){
     void audio.neigh(h.breed)
     ui.sound(store.p.names[h.breed]+' neighs')
    }
    audio.event(hit,h,view.yaw)
    if(hit.type==='splash'||hit.type==='brush')ui.sound(hit.type==='splash'?'Water splashes':'Branches rustle')
    if(hit.type==='clear'){
     const tag=h.lastClear==='perfect'?'Perfect':h.lastClear==='clean'?'Clean':'Cleared'
     const boost=h.lastGain>0?'  ·  +'+h.lastGain+'% stamina':''
     const chain=h.flow>=2?'  ·  '+h.flow+'× Flow':''
     if(h.flow>=2)audio.chime((h.flow-2)*.22,false,.95+h.flow*.11)
     panel.message(tag+'  ·  '+hit.foot+boost+chain,t)
    }
    if(hit.type==='brush')panel.message('Clipped  ·  '+hit.foot,t)
   }
   if(race.player.delay===84){view.reset();Object.assign(prev,h);audio.resetEdges()}
   return
  }
  if(sun){
   sun.guide(h,command)
   stepHorse(h,command,sun.track,events)
   dust.burst(h,events,rideTime(1))
   for(const e of events)audio.event(e,h,view.yaw)
   events.length=0
   if(command.neigh)void audio.neigh(h.breed)
   sun.tick(h,!!command.neigh)
   if(sun.below){
    const r=sun.below
    if(r.signal==='note')audio.chime((r.chime-1)*.63,false,[.74,1,1.35][r.chime])
    if(r.signal==='miss')audio.cue('turn')
    if(r.signal==='clear')audio.cue('split')
    if(r.signal==='release'||r.signal==='finish'||r.signal==='gift')audio.chime(0,true,r.signal==='gift'?1.34:.87,2)
    r.signal=''
    return
   }
   switch(sun.signal){
    case 'early':audio.cue('turn');break
    case 'herd':audio.chime(.72,false,.68);break
    case 'shade':audio.courier('brass',h,{x:sun.goal.x,z:-sun.goal.s-5},view.yaw);break
    case 'mark':audio.chime(sun.goal.side*.68,false,.82);break
    case 'open':case 'friend':audio.chime(0,true,.76+sun.book.step*.13,2);break
    case 'answer':audio.courier('answer',h,{x:h.x+2.7,z:-sun.friend},view.yaw);break
    case 'reply':audio.chime(.24,true,.81+.17*sun.replies,2);break
    case 'letter':audio.cue('quill');break
   }
   return
  }
  if(wood){
   wood.guide(h,command)
   stepHorse(h,command,wood.ground,events)
   dust.burst(h,events,rideTime(1))
   for(const e of events)audio.event(e,h,view.yaw)
   events.length=0
   if(command.neigh)void audio.neigh(h.breed)
   wood.tick(h,prev,!!command.neigh)
   if(wood.cue==='finish')audio.finish(wood.run!.score<=wood.run!.target?1:2,false)
   if(wood.cue==='fault'||wood.cue==='lost')audio.cue('turn')
   if(wood.cue==='mirror')audio.chime(wood.fork===1?.65:-.65,false,.72,1)
   if(wood.cue==='gate'||wood.cue==='home')audio.chime(0,true,.68+wood.book.step*.09,2)
   if(wood.cue==='scrap')audio.cue('quill')
   if(wood.cue==='answer')audio.courier('answer',h,{x:1,z:-996},view.yaw)
   if(h.tick%750===342)audio.courier('brass',h,{x:h.x+Math.sin(h.tick)*9,z:h.z-19},view.yaw)
   return
  }
  if(coast){
   coast.guide(h,command)
   stepHorse(h,command,coast.ground,events)
   dust.burst(h,events,rideTime(1))
   for(const e of events)audio.event(e,h,view.yaw)
   events.length=0
   if(command.neigh)void audio.neigh(h.breed)
   coast.tick(h,prev)
   const run=coast.watch
   if(run?.answering)audio.courier('answer',h,{x:96,z:-420},view.yaw)
   if(run?.sound)audio.chime(run.trail?Math.sin(run.next*2)*.45:0,run.sound===4,run.sound===1?.72:[.91,1,1.125,1.33,1.5,1.67][run.next%6])
   if(coast.signal)audio.chime(0,coast.signal===3,.82+coast.step*.15)
   return
  }
  if(jungle){
   const n=jungle.delivery
   if(n.mode){
    n.tick(h,prev,command,events,check('assist').checked)
    if(n.signal==='gate')audio.cue('split')
    if(n.signal==='count')audio.cue('post')
    if(n.signal==='go')audio.chime(0,false,1.3)
    if(n.signal==='wait'||n.signal==='finish')audio.chime(.24,true,.84)
    if(n.signal==='wait')audio.courier('greet',h,n.mare,view.yaw)
    if(n.events.length&&Math.abs(n.gap)<36){
     for(const event of n.events)audio.rival(h,n.mare,event,view.yaw)
     dust.burst(n.mare,n.events,rideTime(1),true)
    }
    dust.burst(h,events,rideTime(1))
    for(const event of events)audio.event(event,h,view.yaw)
    events.length=0
    return
   }
   const wren=jungle.wren
   if(jungle.eastbound&&check('assist').checked&&(command.drive??0)>0&&!command.steer){
    command.steer=leadEast(h)
    if(Math.abs(command.steer)>.75&&!command.sprint)command.drive=Math.min(command.drive!, .41)
   }
   wren.checkApproach(h)
   if(!command.sprint&&command.drive&&command.drive>wren.pace)command.drive=wren.pace
   stepHorse(h,command,jungle.ground,events)
   dust.burst(h,events,rideTime(1))
   for(const e of events)audio.event(e,h,view.yaw)
   events.length=0
   const call=!!command.neigh&&jungle.canCall
   if(call)void audio.neigh(h.breed)
   const back=jungle.tick(h,prev,call)
   if(wren.voice)audio.courier(wren.voice,h,wren.body,view.yaw)
   if(wren.events.length&&wren.gap<26){
    for(const event of wren.events)audio.rival(h,wren.body,event,view.yaw)
    dust.burst(wren.body,wren.events,rideTime(1),true)
   }
   if(back){
    placeInJungle(back,jungle.side<0?Math.PI:0)
    jungle.message('The bridge gave way · Try a faster crossing',h.tick)
   }
   return
  }
  if(mystery.river){
   stepHorse(h,command,mystery.ford,events)
   dust.burst(h,events,rideTime(1))
   for(const e of events)audio.event(e,h,view.yaw)
   events.length=0;mystery.tick();return
  }
  const guided=!mystery.on&&(trail.guided||check('assist').checked)
  const input=!mystery.on&&oak.guided?oak.guide(h,command):guided?trail.guide(h,command):command
  stepHorse(h,input,world,events)
  dust.burst(h,events,rideTime(1))
  if(mystery.on){
   mystery.tick();oak.reset()
  }else{
   if(oak.step(h,seeking(store.p))&&store.change(lightBridge)){
    oak.age=0;oak.guided=false
    audio.chime(.38,true)
    ui.say('Three lights for the strays · '+store.p.names[store.p.mount]+' found the brass sun',6)
   }
   if(oak.hold===1)audio.courier('brass',h,oakPost,view.yaw)
   if(lookout.update(h,view.yaw)&&!oak.caption&&oak.age>5)audio.chime()
   if(oak.hold)h.listen=-Math.min(1,oak.hold/24)
  }
  const companion=portalBuild||mystery.on||trail.leg<6?0:store.p.cup?.wear??0
  if(!companion)missedVisit=false
  if(companion&&!group&&!preparing&&!missedVisit)void prepareRiders().catch(()=>{
   missedVisit=true;ui.say('Riding solo · Could not load your companion')
  })
  if(pair.tick(h,group?companion:0)){
   const r=riders[pair.id]
   ui.say(r.name+' · “Come on, '+store.p.names[store.p.mount]+'. Last stretch together.”')
   audio.courier('greet',h,pair.body,view.yaw)
  }
  if(pair.id&&pair.events.length&&Math.hypot(h.x-pair.body.x,h.z-pair.body.z)<32){
   for(const event of pair.events)audio.rival(h,pair.body,event,view.yaw)
   dust.burst(pair.body,pair.events,rideTime(1),true)
  }
  const beforeTrail=store.p,lastStage=trail.next
  const milestone=mystery.on?'':trail.advance(h,prev)
  if(lastStage!==trail.next||trail.complete){
   if(!trail.complete&&lastStage!==trail.next)audio.cue('bond')
   store.change(p=>{
    bond(p,trail.complete?5:lastStage)
    if(!mystery.on&&trail.next===3){p.ground='mill';p.posts|=2}
    if(!mystery.on&&trail.complete){
     if(p.cup&&pair.id&&pair.together)p.cup.homes|=bit(pair.id)
     p.ground='rise';p.book.home++;p.book.trail=Math.max(p.book.trail,trail.clean)
     stamp(p)
    }
   })
  }
  if(milestone&&!trail.complete)ui.say(milestone,1.2)
  for(const e of events){
   if(e.type==='splash'||e.type==='brush')ui.sound(e.type==='splash'?'Water splashes':'Branches rustle')
   const before=trail.clean
   trail.credit(e,h)
   if(trail.clean!==before){audio.cue('bond');store.change(p=>bond(p,6+(trail.next>=3?4:0)+['pool','oak','rail','canvas'].indexOf(e.foot)))}
   effects.burst(e,h)
   audio.event(e,h,view.yaw)
   if(e.type==='clear'){
    const kind=e.foot==='pool'||e.foot==='rail'?'jump':'duck'
    const label=h.lastClear==='perfect'?'Perfect '+kind:'Clean '+kind
    const gain=h.lastGain>0?'   ·   +'+h.lastGain+'% stamina':''
    ui.say(label+gain+'   ·   '+trail.clean+'/8',1.35)
   }
   if(e.type==='splash')ui.say('Splash   ·   Jump to keep speed',1.7)
   if(e.type==='brush')ui.say('Brushed   ·   Duck a little earlier',1.7)
   if(debug)record.push(e)
   if(e.type==='refuse'&&!trail.stopped)ui.say('Easy   ·   Back up or turn away')
  }
  events.length=0
  if(trail.complete){
   clear();Object.assign(prev,h);changed()
   hadLock=false
   if(document.pointerLockElement)document.exitPointerLock()
   $('homeScore').textContent=Math.round(trailLength)+' m route   ·   '+trail.clean+' / 8 clean passes'
   const p=store.p,marks=p.bonds[p.mount].length,tier=rank(marks),next=featured(dayNumber()+1)
   $('bondName').textContent=p.names[p.mount]+' · '+ranks[tier]
   $('bondMarks').textContent=tier===ranks.length-1?'Embroidered tack':marks+' / '+levels[tier+1]+' marks'
   $('bondLine').style.setProperty('--bond',(tier===ranks.length-1?100:Math.min(100,marks*100/levels[tier+1]))+'%')
   $('trailPrize').textContent=ribbonNews(beforeTrail,p)||'Best trail · '+p.book.trail+' / 8 clean'
   $('homeStable').textContent=tier===ranks.length-1?'See tack':'Stable'
   $('tomorrowRide').textContent=store.warning||'Tomorrow (UTC) · '+riders[next.rival].name+' at '+contracts.events[next.course]
   const invitation=portalBuild?'Five rivals await at Red Sail. Open the valley map for today’s duel.':'Valley map · Three races, one rival. Ride for the Three Silks Cup.'
   $('homeNext').textContent=p.owned.includes(1)?invitation:'Finish your first race in any place to unlock Alba, the Royal White.'
   if(pair.id&&pair.together){
    const r=riders[pair.id]
    $('homeNext').textContent=r.name+' walks '+r.mount+' in beside '+p.names[p.mount]+'. “Same time, whenever you’re ready.”'
    audio.playReunion()
   }
   $('destination').textContent='Stable Rise'
   audio.finish(1,true)
   audio.setMute(audio.muted,true,true)
   ui.home.showModal()
  }
  if(debug&&h.tick%6===0)samples.push([h.tick,h.x,h.z,h.speed,h.gait,h.stamina,h.y,h.surface,{...command}])
 }
 const diagnostics={get sun(){return sun},get wood(){return wood},get woods(){return woods},get coast(){return coast},get bayWorld(){return bayWorld},get jungle(){return jungle},get forest(){return forest},store,yard,mystery,silks,get race(){return race},get stage(){return stage},get group(){return group},setSeed:(seed:number)=>{startSeed=seed},environment,asset,lookout,mare,pair,company:()=>mount(scene,asset,false),frame,trail,h,record,samples,intervals:[] as number[],clock,view,renderer,audio,session,frames:0,ms:0}
 if(debug)Object.assign(window,{rideReview:diagnostics})
 // Teach only the immediate action. Hazard cues and active messages have priority.
 function guidance(){
  if(!mystery.on&&seeking(store.p)){
   if(oak.caption)return oak.caption
   if(oak.guided)return 'Ride forward · Follow the green ribbon'
   if(!trail.next&&h.distance<38)return 'Nell’s sketch · Pass the pool on the right'
  }
  if(mystery.on||trail.next||h.distance>38)return ''
  const {book,sequence,seals,cup}=store.p
  if(!portalBuild&&h.distance<1){
   if(homecoming(store.p)&&cup?.returnHorse===undefined)return 'Three Silks Cup · A letter from Saltwind in the Valley map'
   if(cup&&cup.heats.length<3)return 'Valley map · '+riders[cup.rival].name+' is waiting at '+contracts.events[cup.heats.length]
   if(!cup&&sequence)return 'Valley map · Choose your rival for the Three Silks Cup'
  }
  if(book.days||sequence||seals.length){
   if(h.distance>1)return ''
   const next=featured()
   return book.duel<dayNumber()?'Valley map · Challenge '+riders[next.rival].name+' at '+contracts.events[next.course]:'Valley map · See your ride record'
  }
  if(h.distance<2)return usesTouch()?'Push the stick toward Oak Bridge':'Hold '+keyName('KeyW')+' to ride to Oak Bridge'
  if(h.distance<16)return 'Follow the gold arrow to the mill and back'
  return 'Rain pool ahead · Watch for gold'
 }
 let applied=-1,warmed=false
 renderer.setAnimationLoop(now=>{
  if(loading||gl.isContextLost()||session.paused||panel.podium.open||map.book.open||ui.home.open)return
  if(pendingResize){pendingResize=false;resize()}
  renderer.info.reset()
  if(yard.active){yard.frame(renderer,now,quality.value==='safe');audio.stable();return}
  const elapsed=last?(now-last)*.001:0
  last=now
  const alpha=clock.advance(elapsed,simulate)
  Object.assign(frame,h)
  for(const k of keys)frame[k]=prev[k]+(h[k]-prev[k])*alpha
  // These values start new animation clocks. Blending from zero would
  // briefly show the apex on takeoff and replay the entire landing backwards.
  if(h.grounded!==prev.grounded){
   frame.vy=h.vy
   frame.landing=h.landing
  }
  if(h.rear)frame.rear=prev.rear+(h.rear-prev.rear)*alpha
  const time=rideTime(alpha)
  ui.instruments(h)
  view.update(frame,elapsed,!!race)
  if(lights)lights.root.visible=false
  if(race&&stage){
   stage.update(view.camera.position,race.player.s,time,!renderer.shadowMap.enabled)
   if(!race.tour)group?.draw(race,alpha,!renderer.shadowMap.enabled,view.mode===2||frame.rear?view.camera:undefined)
   panel.update(race,duck=>audio.signal(duck))
  }else if(sun&&desert){
   desert.draw(frame,time,quality.value==='safe',!!view.comfort)
   hours!.draw(sun,h)
  }else if(wood&&woods){
   woods.draw(frame,time,quality.value==='safe')
   pages!.draw(wood,h)
  }else if(coast&&bayWorld){
   if(!view.comfort&&view.mode!==2&&!frame.rear){
    const lift=Math.max(0,Math.min(1,(-frame.z-504)/70,(648+frame.z)/46))
    view.camera.rotation.x+=.21*lift*lift*(3-2*lift)
   }
   bayWorld.draw(frame,time,view.camera)
   chart!.draw(coast,h)
  }else if(jungle&&forest){
   forest.draw(frame,time,quality.value==='safe',view.camera,alpha)
   guidebook!.draw(jungle,h)
  }else if(mystery.river){
   mystery.draw(view.camera.position,elapsed)
  }else{
   const riding=(h.distance>18||trail.next>0)&&h.speed>1
   game.classList.toggle('riding',riding&&!mystery.on)
   entry.hidden=riding
   $('quest').hidden=riding&&(trail.next>1||Math.abs(h.z+83)>18||h.speed>5)
   if(wisps){
    const targets=seeking(store.p)?[{x:oakPost.x,z:oakPost.z,label:'Oak Bridge ribbon'}]:!store.p.seals.includes(1)?[{x:0,z:-84,label:'Western path seal'}]:[]
    const near=nearestUndiscovered(h,targets,scout.isActive(now)?360:68)
    h.instinctDir=near?near.side:0
    wisps.update(time,near?{x:near.x,y:world.sampleSupport(near.x,near.z).height,z:near.z}:undefined,scout.isActive(now))
   }
   if(!warmed&&h.distance>12&&!indices){
    warmed=true
    void prepareIndices().catch(()=>{}) // A race request will retry if the network recovers.
   }
   group?.home(scene,pair,frame,alpha,time,view.camera,quality.value==='safe')
   environment.draw(view.camera.position,time,quality.value,renderer.shadowMap.enabled)
   effects.update(frame,time)
   if(!portalBuild&&store.p.coast?.lit!==undefined){
    answer??=signalHouse(scene);answer(time,view.comfort)
   }
   if(!mystery.on&&store.p.homeRail?.sketch){
    lights??=oakLights(scene);lights.root.visible=true
    lights.draw(time,store.p.homeRail.lantern!==undefined,oak.age,store.p.settings.comfort)
   }
   ui.update(h,now,mystery.on||oak.age<5||oak.caption?'':lookout.caption(h),guidance(),!!(store.p.book.days||store.p.sequence||store.p.seals.length))
   if(mystery.on)mystery.draw(view.camera.position,elapsed)
  }
  if(applied!==store.p.revision){
   applied=store.p.revision;dress?.(store.p,coast?.mount,undefined,undefined,!!jungle&&jungle.book.phantom&&unlocked(jungle.book.done),!!wood?.book.coat);yard.warning()
  }
  $('visit').hidden=mystery.on||!!race
  const chase=view.mode===2&&!frame.rear,external=chase||!!frame.rear
  if(external&&mare)playerSilks??=silks(mare.root,mare.motion.b,0)
  if(chase&&mare)effects3p??=wake(mare.root)
  trackside(external)
  drawHorse(frame,time,view.comfort?.26:1,external?0:view.low,true,view.fov)
  if(external&&playerSilks){
   const {outfit,dye}=store.p,breed=coast?.mount??store.p.mount
   playerSilks.dress(outfit,reinTrim(outfit,dye,breed))
   playerSilks(frame,time,race?.pack,race?.player,false,view.comfort?.26:1)
  }
  effects3p?.(frame,chase,!view.comfort&&quality.value!=='safe',view.yaw)
  audio.update(h,view.mode,view.yaw)
  const activeScene=desert?desert.scene:woods?woods.scene:bayWorld?bayWorld.scene:forest?forest.scene:race&&stage?stage.scene:mystery.river?mystery.scene!:scene
  dust.draw(activeScene,time)
  if(first)performance.mark("render-start")
  renderer.render(activeScene,view.camera)
  if(race?.result){
   if(document.pointerLockElement)document.exitPointerLock()
   const result=race.result,old=store.p
   store.change(p=>{
    if(!settle(p,raceNumber,route,result.place,result.ticks))return false
    recordRace(p,route,result,raceDay)
    recordFlowBonus(p,'valley-'+route,result.ticks/60,race!.player.h.maxFlow)
    if(race!.cupRival)postHeat(p,route,result,race!.pairedTicks===togetherTicks)
    if(!old.best[route]||result.ticks<old.best[route])p.book.traces[route]=race!.trace.encode()
    if(route===contracts.challenge.event&&result.order.indexOf(0)<result.order.indexOf(contracts.challenge.rival))p.challenge=true
   })
   const unlock=(store.p.owned.length>old.owned.length?' · '+store.p.names[store.p.owned.at(-1)!]+' unlocked':'')+(store.p.challenge&&!old.challenge?' · Mara beaten':'')
   yard.warning()
   audio.finish(result.place,race.tour)
   suggestRide(old)
   if(store.warning)$('nextDetail').textContent=store.warning
   panel.settle(race,old.best[route],store.p.xp,store.p.names[store.p.mount],unlock,old.medals[route],store.p.sequence);clear();audio.setMute(audio.muted,true,true)
   telemetry?.track('race_finish',{route,place:result.place,flow:race.player.h.maxFlow})
   if(race.cupRival&&store.p.cup?.heats.length===3)audio.playReunion()
   changed()
  }
  if(first){
   first=false;portal?.loaded();changed();diagnostics.ms=performance.now()
   labelView()
   if(shouldShowWelcome(store,debug||portalBuild)){
    showWelcome(game,store,name=>{
     audio.unlock();void audio.neigh(store.p.mount)
     dialogue.show('kit',name+' has been watching the orchard road all morning. Press K anytime to pat her neck.', 'warm', 6200)
     telemetry?.track('welcome_done')
    })
   }
   performance.mark('ride-ready')
  }
  if(debug){
   diagnostics.frames++
   if(elapsed>0)diagnostics.intervals.push(elapsed*1000)
  }
  if(quality.value==='auto'&&elapsed>0){
   seconds+=elapsed;n++
   if(seconds>=2){
    slow=n/seconds<55?slow+1:0
    fast=n/seconds>59?fast+1:0
    const candidate=slow>=2?Math.max(.7,Math.round(scale*100-10)/100):fast>=5?Math.min(1,Math.round(scale*100+5)/100):scale
    if(candidate!==scale){scale=candidate;slow=fast=0;pendingResize=true}
    n=seconds=0
   }
  }
 })
}
