// Diagnostic camera stops. See loop.mjs for an uninterrupted ride using actual inputs.
import {chromium} from '@playwright/test'
import {pathToFileURL} from 'node:url'
import {ground} from '../../src/discovery/ford.ts'
import {B} from '../../src/world/surface.ts'
const root='review/P05/'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1120,height:630},offline:true})
 page.on('pageerror',e=>console.log('error',e.message.slice(0,480)))
 page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log(m.text().slice(0,680))})
 await page.goto(pathToFileURL('output/Wildrein-Phase-5.html').href+'?review')
 await page.waitForFunction(()=>window.rideReview?.frames>4)
 const snap=async name=>{await page.waitForTimeout(270);await page.screenshot({path:root+name+'.png'})}
 const spot=async (x,z,yaw=0)=>{await page.evaluate(o=>{const r=rideReview;Object.assign(r.h,o);r.view.reset()},{x,z,yaw,y:ground(x,z)});await page.waitForTimeout(170)}
 const act=async (code='e')=>{await page.keyboard.press(code);await page.waitForTimeout(330)}
 await snap('start')
 await act('n');await spot(0,-B+4);await snap('bridge');await act();await act()
 await snap('village')
 console.log(await page.evaluate(()=>[rideReview.mystery.river,document.querySelector('#hint').textContent]))
 await spot(-56,92);await act()
 await spot(52,52,Math.PI/2);await snap('orchard');await act()
 await spot(-3,10);await act()
 await spot(8,14,1.75);await snap('stable');await act()
 await snap('shore');await act('q');await page.waitForTimeout(2050)
 await snap('D')
 await spot(0,-59);await snap('midway')
 await spot(0,-100);await snap('arch')
 await act();await spot(0,-102,Math.PI);await snap('home')
 console.log(await page.evaluate(()=>[...rideReview.mystery.journal.seals]))
}finally{await browser.close()}
