import assert from 'node:assert/strict'
import {dispatch} from './dispatch.mjs'
import {prepare,clearance} from './porter.mjs'
import {beginMotion,progress,climb} from './snowMotion.js'
import {PerspectiveCamera} from 'three'
const s=dispatch(),cam=new PerspectiveCamera()
prepare(s)
Object.assign(s.car,{x:-82,z:-43})
assert.equal(clearance(s,1),false)
assert.equal(clearance(s,-1),true)
const exit=beginMotion(s,'f')
assert.equal(exit.side,-1)
assert.ok(s.ride)
function test(m,initial){
 let max=0
 while(!progress(m,.01)){
  const handle=climb(cam,initial,m,0,0)
  max=Math.max(max,m.swing)
  assert.ok([...cam.position.toArray(),...cam.quaternion.toArray(),...handle.toArray()].every(Number.isFinite))
 }
 assert.ok(max>1.2&&m.swing===0)
}
test(exit,s)
const enter=beginMotion(exit.next,'f')
assert.equal(enter.side,-1)
test(enter,exit.next)
assert.equal(enter.next.ride,true)
s.car.v=8
assert.equal(beginMotion(s,'f').next,undefined)
console.log('PASS obstructed driver door, passenger entry and exit, moving lockout')
