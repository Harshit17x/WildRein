// An unavailable optional pack must leave the solo ride playable and accept a second request.
import {chromium} from '@playwright/test'
import {preview} from 'vite'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const server=await preview({base:'/sprint/',preview:{host:'127.0.0.1',port:0}})
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 let requests=0
 await page.route('**/packs/valley/field.bin',route=>++requests===1?route.abort('failed'):route.continue())
 await page.goto(server.resolvedUrls.local[0]+'?review')
 await page.locator('canvas[aria-label]').waitFor()
 assert.equal(requests,0)
 await page.keyboard.press('g')
 await page.getByText(/Race unavailable/).waitFor({timeout:5000})
 await page.keyboard.down('w')
 await page.waitForFunction(()=>rideReview.h.speed>1&&!rideReview.race)
 await page.keyboard.up('w')
 await page.keyboard.press('g')
 await page.waitForFunction(()=>rideReview.race?.tick<0)
 const ids=await page.evaluate(()=>rideReview.group.crew.map(e=>e.m.root.name))
 assert.equal(ids.length,5)
 await page.keyboard.press('r')
 await page.waitForFunction(()=>rideReview.race?.seed===2)
 assert.equal(requests,2)
 assert.deepEqual(errors,[])
 console.log({requests,ids,errors})
 await writeFile('review/P04/retry.json',JSON.stringify({requests,ids,errors},null,2))
}finally{await browser.close();await server.close()}
