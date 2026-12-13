import {test,expect} from '@playwright/test'
import {pathToFileURL} from 'node:url'
test('standalone review copy runs from file with the network disabled',async({page,context})=>{
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 await context.setOffline(true)
 await page.goto(pathToFileURL('output/Wildrein-Phase-1.html').href)
 await expect(page.locator('canvas')).toBeVisible()
 await page.keyboard.down('w')
 await expect(page.locator('#speed')).not.toHaveText('0')
 await page.keyboard.up('w')
 expect(errors).toEqual([])
})
