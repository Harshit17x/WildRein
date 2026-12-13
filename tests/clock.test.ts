import test from 'node:test'
import assert from 'node:assert/strict'
import { Clock } from '../src/app/clock.ts'
import { Session } from '../src/app/session.ts'
import { Actions } from '../src/input/actions.ts'

test('1,800 ticks at all presentation rates',()=>{
 for(const hz of [30,60,120,144,165]){
  const clock=new Clock()
  let n=0
  for(let i=0;i<30*hz;i++) clock.advance(1/hz,()=>n++)
  assert.equal(n,1800)
 }
})
test('long gap is bounded, reset removes accumulated debt',()=>{
 const c=new Clock()
 let n=0
 c.advance(8,()=>n++)
 assert.equal(n,5)
 assert.ok(c.dropped>7)
 c.reset()
 c.advance(0.001,()=>n++)
 assert.equal(n,5)
})
test('pause reasons compose and resume needs focus',()=>{
 const edges:boolean[]=[]
 const s=new Session({active:value=>edges.push(value)})
 s.pause('blur')
 s.pause('hidden')
 s.clear('blur')
 assert.equal(s.resume(),false)
 s.clear('hidden')
 assert.equal(s.paused,true)
 assert.equal(s.resume(),true)
 assert.deepEqual(edges,[true,false,true])
})
test('jump, back, sprint edges occur once, reset removes held axes',()=>{
 const a=new Actions()
 for(const code of ['KeyS','Space','ShiftLeft']) a.press(code)
 const cmd=a.readCommand(1)
 assert.ok(cmd.backTap && cmd.jump && cmd.sprintTap)
 a.press('Space')
 assert.equal(a.readCommand(2).jump,false)
 a.clear()
 assert.equal(a.readCommand(3).drive,0)
 assert.equal(a.readCommand(4).sprint,false)
})
