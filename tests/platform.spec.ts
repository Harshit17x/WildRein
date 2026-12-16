import {test,expect,type Page} from '@playwright/test'
const url='https://sdk.crazygames.com/crazygames-sdk-v3.js'
const start=['load','ready','start']
const trail='canvas[aria-label="First-person horseback view"]'
const events=(page:Page)=>page.evaluate(()=>(window as any).events)
const requests=new WeakMap<Page,string[]>()
const failures=new WeakMap<Page,string[]>()

test.beforeEach(async({page,baseURL})=>{
 // The SDK route registered by each test below takes priority. Never send
 // candidate traffic to the live portal, even if a URL changes unexpectedly.
 await page.route(/^https?:/,route=>route.request().url().startsWith(baseURL!)?route.continue():route.abort())
 const errors:string[]=[],external:string[]=[]
 failures.set(page,errors);requests.set(page,external)
 page.on('pageerror',err=>errors.push(err.message))
 page.on('request',req=>{if(req.url().startsWith('http')&&!req.url().startsWith(baseURL!))external.push(req.url())})
 page.on('response',res=>{
  const u=res.url().split('?')[0]
  const type=res.headers()['content-type']||''
  if(u.endsWith('.js')&&!type.includes('javascript')||u.endsWith('.css')&&!type.includes('text/css')||res.status()>=400)errors.push(u+' '+type)
 })
})
test.afterEach(({page})=>{
 expect(failures.get(page)).toEqual([])
 expect([...new Set(requests.get(page))]).toEqual([url])
})

async function boot(page:Page,mode='normal'){
 await page.route(url,route=>mode==='network'?route.abort():route.fulfill({contentType:'text/javascript',body:`
  const mode=${JSON.stringify(mode)}
  window.events=[]
  const emit=x=>()=>events.push(x)
  window.CrazyGames={SDK:{
   environment:mode==='disabled'?'disabled':'crazygames',
   async init(){
    if(mode==='late')await new Promise(resolve=>window.finalize=resolve)
    if(mode==='reject')throw Error('init rejected')
   },
   game:{
    settings:{muteAudio:mode==='mute'},addSettingsChangeListener(fn){window.settings=fn},
    loadingStart:emit('load'),loadingStop:emit('ready'),gameplayStart:emit('start'),gameplayStop:emit('stop')
   },
   user:{isUserAccountAvailable:true,addAuthListener(fn){window.login=fn}},
   data:{
    getItem(k){
     if(mode==='denied')throw Error('dataModuleDisabled')
     return sessionStorage.getItem((sessionStorage.user||'guest')+k)
    },
    setItem(k,v){
     if(mode==='quota')throw Error('quota')
     sessionStorage.setItem((sessionStorage.user||'guest')+k,v)
    }
   },
   get ad(){window.touched=true;throw Error('unexpected ad access')}
  }}
 `}))
 await page.goto('./?review#study')
 await expect(page.locator(trail)).toBeVisible()
 expect(await page.evaluate(()=>['rideReview' in window,!!(window as any).touched,localStorage.length])).toEqual([false,false,0])
}

test('nested Basic release pairs real play edges and excludes focus events',async({page})=>{
 await boot(page)
 expect(await events(page)).toEqual(start)
 for(const key of ['p','v','b']){
  await page.keyboard.press(key)
  expect((await events(page)).at(-1)).toBe('stop')
  await page.keyboard.press('Escape')
  expect((await events(page)).at(-1)).toBe('start')
 }
 await page.evaluate(()=>{dispatchEvent(new Event('blur'));dispatchEvent(new Event('focus'))})
 await page.locator('#resume').click()
 expect(await events(page)).toEqual([...start,'stop','start','stop','start','stop','start'])
 await page.keyboard.press('g')
 await expect(page.locator('#sprintHud')).toBeVisible()
 await expect.poll(()=>events(page)).toEqual([...start,'stop','start','stop','start','stop','start','stop','start'])
 await page.keyboard.down('w')
 await expect(page.locator('#speed')).not.toHaveText('0')
 expect(await page.evaluate(()=>!!(window as any).touched)).toBe(false)
})

test('existing SDK profile wins on login and guest returns on logout',async({page})=>{
 await page.addInitScript(()=>{
  const key='accountwildrein.stable.rider'
  if(!sessionStorage[key])sessionStorage[key]=JSON.stringify({version:1,gold:135,xp:0})
 })
 await boot(page)
 await page.keyboard.press('m')
 await expect(page.locator('#mute')).toHaveAttribute('aria-label','Enable audio')
 const guest=await page.evaluate(()=>sessionStorage['guestwildrein.stable.rider'])
 expect(JSON.parse(guest).primary.settings.mute).toBe(true)
 await Promise.all([page.waitForEvent('load'),page.evaluate(()=>{
  sessionStorage.user='account'
  ;(window as any).login()
  dispatchEvent(new KeyboardEvent('keydown',{code:'KeyM'}))
 })])
 await expect(page.locator(trail)).toBeVisible()
 await expect(page.locator('#mute')).toHaveAttribute('aria-label','Mute audio')
 await page.keyboard.press('b')
 await expect(page.locator('#purse')).toContainText('135 gold')
 await page.keyboard.press('Escape')
 await page.keyboard.press('c')
 expect(await page.evaluate(()=>JSON.parse(sessionStorage['accountwildrein.stable.rider']).primary.gold)).toBe(135)
 await page.evaluate(()=>sessionStorage.removeItem('user'))
 await page.reload()
 await expect(page.locator(trail)).toBeVisible()
 await expect(page.locator('#mute')).toHaveAttribute('aria-label','Enable audio')
 expect(await page.evaluate(()=>[sessionStorage['guestwildrein.stable.rider'],localStorage.length])).toEqual([guest,0])
})

test('portal mute survives local toggles, unmuting respects user and menu',async({page})=>{
 await page.addInitScript(()=>{
  const create=AudioContext.prototype.createGain
  AudioContext.prototype.createGain=function(){
   const node=create.call(this)
   ;(window as any).output??=node.gain
   return node
  }
 })
 await boot(page,'mute')
 const gain=()=>page.evaluate(()=>(window as any).output.value)
 await page.keyboard.down('w')
 await expect.poll(gain).toBeLessThan(.001)
 await page.keyboard.press('m')
 await page.evaluate(()=>(window as any).settings({muteAudio:false}))
 await expect.poll(gain).toBeLessThan(.001)
 await page.keyboard.press('m')
 await expect.poll(gain).toBeGreaterThan(.6)
 await page.keyboard.press('p')
 await page.evaluate(()=>(window as any).settings({muteAudio:false}))
 await expect.poll(gain).toBeLessThan(.001)
 await page.locator('#resume').click()
 await expect.poll(gain).toBeGreaterThan(.6)
 await page.evaluate(()=>(window as any).settings({muteAudio:true}))
 await expect.poll(gain).toBeLessThan(.001)
})

for(const mode of ['network','disabled','denied','reject','late','quota']){
 test('playable without persistence · '+mode,async({page})=>{
  await boot(page,mode)
  await page.keyboard.press('m')
  await expect(page.locator('#saveState')).toContainText(mode==='quota'?'Unsaved':'Temporary')
  if(mode==='late')await page.evaluate(()=>(window as any).finalize())
  await page.keyboard.down('w')
  await expect(page.locator('#speed')).not.toHaveText('0')
  expect(await page.evaluate(()=>[sessionStorage.length,localStorage.length])).toEqual([0,0])
  if(mode==='late'||mode==='disabled')expect(await events(page)).toEqual([])
 })
}

test('one preload, playable after failure and direct retry of the required horse',async({page})=>{
 let failed=true,requests=0
 await page.route('**/sienna.glb.gz',route=>{
  requests++
  return failed?route.abort():route.continue()
 })
 await page.route(url,route=>route.abort())
 await page.goto('./')
 await expect(page.locator('#retryLoad')).toBeVisible()
 failed=false
 const before=requests
 await page.locator('#retryLoad').click()
 await expect(page.locator(trail)).toBeVisible()
 expect(requests-before).toBe(1)
})

test('race settlement and rematch in the shipped game preserve one payout',async({page})=>{
 test.setTimeout(220000)
 await boot(page)
 await page.keyboard.press('g')
 await expect(page.locator('#sprintHud')).toBeVisible()
 await page.keyboard.down('w')
 await expect(page.locator('#podium')).toBeVisible({timeout:190000})
 await page.keyboard.up('w')
 const result=()=>page.evaluate(()=>JSON.parse(sessionStorage['guestwildrein.stable.rider']).primary)
 const profile=await result()
 if(test.info().config.configFile?.endsWith('playwright.development.config.ts')){
  expect(profile.book.days).toBe(1)
  expect(profile.book.traces[0].length).toBeGreaterThan(200)
  await expect(page.locator('#continueRace')).toContainText('Ride Alba')
 }
 expect(profile.sequence).toBe(1)
 expect(profile.gold).toBeGreaterThanOrEqual(25)
 expect(profile.xp).toBe(50)
 expect((await events(page)).at(-1)).toBe('stop')
 await page.locator('#again').click()
 expect((await events(page)).at(-1)).toBe('start')
 expect((await result()).sequence).toBe(1)
 await page.reload()
 await expect(page.locator(trail)).toBeVisible()
 await page.keyboard.press('b')
 await expect(page.locator('#purse')).toContainText(profile.gold+' gold')
 expect(await page.evaluate(()=>!!(window as any).touched)).toBe(false)
})
