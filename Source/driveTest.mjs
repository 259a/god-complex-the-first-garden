import assert from 'node:assert/strict'
import {drive,dispatch,atDock,handle} from './dispatch.mjs'
let s
function tick(n,k){for(let i=0;i<n;i++)drive(s,.01,k,()=>{})}
function run(tie){
 s=dispatch()
 for(const k of tie?['g','e','t','g']:['g','e','g'])handle(s,k)
 assert.ok(s.loaded)
 tick(170,{w:true});tick(16,{a:true,w:true});tick(16,{d:true,w:true});tick(340,{w:true});tick(100,{' ':true})
 console.log(s.car.x,s.car.z,s.health,s.integrity)
 assert.ok(atDock(s)&&s.health===100)
 return s.integrity
}
assert.ok(run(false)<run(true))
for(const k of ['g','t','e'])handle(s,k)
assert.equal(s.done,1)
assert.ok(s.cash>97)
for(let i=0;i<5;i++){
 handle(s,'e');assert.ok(s.loaded)
 Object.assign(s.car,{x:s.sites[s.to].x,z:s.sites[s.to].z})
 handle(s,'e');assert.equal(s.done,2+i)
}
s=dispatch();tick(400,{w:true});assert.ok(s.health<100)
const x=s.car.x;tick(100,{r:true});assert.ok(s.car.x<x-2&&s.car.reverse)
handle(s,'rescue')
assert.equal(s.health,100);assert.equal(s.car.v,0);assert.equal(s.car.reverse,false)
assert.ok(atDock(s))
tick(60,{arrowleft:true});assert.equal(s.car.a,Math.PI/2)
tick(60,{arrowup:true,arrowleft:true});assert.ok(s.car.a>Math.PI/2)
const speed=s.car.v
tick(5,{s:true});assert.ok(s.car.braking&&s.car.v<speed)
tick(100,{s:true});assert.ok(s.car.reverse&&s.car.signed<0)
for(const k of ['r','arrowdown']){
 s=dispatch()
 tick(80,{[k]:true,arrowleft:true});assert.ok(s.car.a<Math.PI/2)
}
s=dispatch();tick(155,{w:true,shift:true});assert.ok(s.car.v>13)
tick(115,{' ':true});assert.ok(s.car.v<.01)
console.log('PASS route, load safety, six payouts, impact, reverse, steering, braking, boost, tow')
