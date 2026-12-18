import assert from 'node:assert/strict'
import {Scene} from 'three'
import {rodeo} from './rodeo.js'
import {valley} from './rangeValley.js'
const p={x:10,y:0,z:16,angle:-Math.PI/2},scene=new Scene(),state={coins:25}
const {solid}=valley(scene)
const r=rodeo(scene,state,solid)
let t=0
function run(n,held=false){for(let i=0;i<n;i++){r.update(1/60,t+=1/60,p,p.angle,held)}}
run(12,true)
assert(r.aimed)
console.log(r.cast(p,p.angle))
run(33)
assert(r.tethered)
for(let i=0;i<90;i++){p.x+=.05;run(1)}
run(120)
console.log(r.message,state.catches)
assert.equal(state.catches,1)
assert.equal(state.coins,45)
assert(!r.busy)
run(70)
assert.equal(state.coins,45)
assert(r.actors.every(a=>Number.isFinite(a.x+a.z)))
console.log('PASS lasso, tow, gate payout, no duplicate')
p.x=3;p.z=8;p.angle=Math.PI
r.cast(p,p.angle);run(72)
assert(!r.busy)
p.x=0;p.z=16;p.mounted=true
const cow=r.actors.find((a,i)=>i===4)
p.angle=Math.atan2(cow.x-p.x,cow.z-p.z)
run(1,true)
assert(r.aimed)
r.cast(p,p.angle);run(48)
assert(r.tethered)
assert.equal(r.cast(p,p.angle),'Rope released')
assert(!r.busy)
const copy=JSON.parse(JSON.stringify(state))
const other=rodeo(new Scene(),copy,solid)
other.update(.1,1,p,p.angle,false)
assert.equal(copy.catches,1)
assert(copy.rangeHerd[2].rest>0)
console.log('PASS miss, mounted cast, early release and recovery')
