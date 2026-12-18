import assert from 'node:assert/strict'
import {fresh,act,step,build,clock} from './whiteout.mjs'
const s=fresh()
const simulate=(n,k={})=>{for(let i=0;i<n*30;i++)step(s,1/30,k,()=>{},()=>{},()=>{})}
act(s,'e');assert.equal(s.wood,13)
simulate(1.15,{d:true});act(s,'f');assert.ok(s.ride)
simulate(1.4,{d:true});assert.ok(s.p.x>18);act(s,'f')
for(const b of s.sites.slice(1)){
 Object.assign(s.p,{x:b.x,z:b.z});act(s,'e');act(s,'e')
}
assert.equal(s.crew.length,5)
Object.assign(s.p,{x:0,z:1})
for(const i of [0,3,1])build(s,i)
assert.ok(s.radio&&s.stove&&s.wall)
s.crew[2].job=1;s.crew[3].job=2;s.crew[4].job=3
simulate(60)
console.log('crew distances',s.crew.map(u=>Math.round(Math.hypot(u.x,u.z))))
simulate(485,{' ':true})
console.log(s.end,s.t,s.hp,s.base,s.kills,clock(s))
assert.equal(s.end,'Rescue arrived')
const doomed=fresh()
for(let i=0;i<7000;i++)step(doomed,.04,{},()=>{},()=>{},()=>{})
assert.ok(doomed.end)
console.log('PASS')

