import {test,expect} from '@playwright/test'
test('nested production entry renders once, resizes and stays local', async({page,baseURL})=>{
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  // Inline Vite workers use blob URLs whose origin must match the game.
  const origin=new URL(baseURL!).origin
  page.on('request',r=>{
    const url=new URL(r.url())
    if(url.protocol!=='data:'&&url.origin!==origin)errors.push(r.url())
  })
  await page.goto('./',{waitUntil:'networkidle'})
  await expect(page.locator('canvas')).toHaveCount(1)
  await page.setViewportSize({width:821,height:462})
  await expect(page.locator('canvas')).toHaveCSS('width','821px')
  await expect(page.locator('canvas')).toHaveCount(1)
  expect(errors).toEqual([])
})
test('unsupported WebGL is explained',async({page,baseURL})=>{
  await page.addInitScript(()=>{HTMLCanvasElement.prototype.getContext=(()=>null) as typeof HTMLCanvasElement.prototype.getContext})
  await page.goto('./')
  await expect(page.getByRole('alert')).toContainText('WebGL 2')
})

