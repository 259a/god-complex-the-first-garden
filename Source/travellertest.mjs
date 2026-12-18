import {Group} from 'three'
import {traveller} from './traveller.js'
import {LOOP} from './geography.js'
import assert from 'node:assert/strict'
const data={},a=traveller(new Group(),(x,z)=>z>6?-4:1,data,(_,x)=>x< -2&&x> -10)
a.start(0,0,0)
assert(a.canRest())
a.jump()
let max=0
for(let i=0;i<90;i++){a.update(i/60,1/60,{d:true},0,false,false);max=Math.max(a.p.y,max)}
assert(max>1.8&&a.p.y===1&&a.p.x>=-2)
for(let i=0;i<180;i++)a.update(i/60,1/60,{w:true,shift:true},0,true,null)
assert.equal(a.p.activity,'Swimming')
assert(!a.canRest()&&!a.root.visible)
a.start(LOOP/2-.5,0,0)
for(let i=0;i<60;i++)a.update(i/60,1/60,{w:true},Math.PI/2,false,false)
assert(a.p.x<0&&data.distance<40)
a.update(3,.05,{},0,false,true)
assert.equal(a.p.activity,'Sleeping under the stars')
console.log('Jump, wall collision, swim, POV, longitude wrap and camp passed')

