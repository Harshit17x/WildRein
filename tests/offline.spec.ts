import {test,expect} from '@playwright/test'
import {pathToFileURL} from 'node:url'
test('standalone review copy runs from file with the network disabled',async({page,context})=>{
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 await context.setOffline(true)
 await page.goto(pathToFileURL('output/Wildrein-Forgotten-Jungle.html').href)
 await page.locator('canvas[aria-label]').waitFor()
 await expect(page.locator('canvas')).toBeVisible()
 await page.keyboard.down('w')
 await expect(page.locator('#speed')).not.toHaveText('0')
 await page.keyboard.up('w')
 expect(errors).toEqual([])
})
