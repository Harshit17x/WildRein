import test from 'node:test'
import assert from 'node:assert/strict'
import {defaults,bind,resolve,preferences} from '../src/input/preferences.ts'
import {Actions} from '../src/input/actions.ts'
import {Save} from '../src/progress/save.ts'
import {fresh} from '../src/progress/profile.ts'
test('remapping swaps conflicts and preserves an escape route',()=>{
 const keys=defaults()
 assert.equal(bind(keys,'Space','KeyE'),true)
 assert.equal(resolve(keys,'KeyE'),'Space')
 assert.equal(resolve(keys,'Space'),'KeyE')
 assert.equal(bind(keys,'KeyE','Escape'),false)
 assert.equal(bind(keys,'KeyW','F5'),false)
 assert.equal(bind(keys,'KeyW','Digit1'),true)
 assert.equal(resolve(keys,'KeyW'),'')
 assert.equal(resolve(keys,'Digit1'),'KeyW')
 assert.equal(resolve(keys,'ArrowUp'),'ArrowUp')
 assert.equal(resolve(defaults(),'KeyW'),'KeyW')
})
test('touch release does not cancel a held keyboard action and clear removes both',()=>{
 const input=new Actions()
 input.press('KeyF');input.press('KeyF','touch')
 assert.ok(input.readCommand(1).sprintTap)
 input.release('KeyF','touch')
 assert.ok(input.readCommand(2).sprint)
 input.press('KeyE','touch')
 input.release('KeyE')
 assert.ok(input.readCommand(3).duck)
 input.clear()
 assert.ok(!input.readCommand(4).duck&&!input.readCommand(4).sprint)
})
test('legacy profiles retain progression, corrupt preferences fall back independently',()=>{
 const old={...fresh(),gold:73,access:undefined}
 let raw=JSON.stringify({primary:old,backup:old})
 const storage={getItem:()=>raw,setItem:(_:string,v:string)=>{raw=v}}
 const save=new Save(storage)
 assert.equal(save.p.gold,73)
 const opts=preferences(save.p.access)
 opts.mirror=true;opts.ambience=0;bind(opts.keys,'Space','KeyJ')
 assert.ok(save.change(p=>{p.access=opts}))
 assert.deepEqual(preferences(new Save(storage).p.access),opts)
 opts.keys.KeyA='KeyD';opts.ambience=-10
 const recovered=preferences(opts)
 assert.deepEqual(recovered.keys,defaults())
 assert.equal(recovered.ambience,100)
 assert.equal(recovered.mirror,true)
})
