import assert from 'node:assert/strict'
import {create,step,terrain,cast} from './world.mjs'
for(let i=0;i<6;i++){
let s=create(i,741+77*i),{h}=terrain(s.seed),bs=s.stones
for(let j=0;!s.end&&j<1900;j++){
if([10,40,70].includes(j))cast(s,2,bs[(j-10)/30])
if(i===3&&[200,320].includes(j)){
 let b=s.stones.filter(b=>b.p<1).sort((a,b)=>a.n-b.n)[0]
 if(b)cast(s,2,b)
}
if(i&&j%450===270)cast(s,3,bs[2])
if(i&&j%450===350)cast(s,1,bs[2])
if((i===2||i===5)&&j%450===180)cast(s,4,bs[2])
if(i&&j%450===80&&j>450)cast(s,1,bs[2])
step(s,h)
if(j===95)s=JSON.parse(JSON.stringify(s))
}
assert.equal(s.end,'Ascension')
console.log('Island',i+1,s.time,s.end)}
let s=create(0),{h}=terrain(s.seed)
while(!s.end)step(s,h)
assert.equal(s.end,'Nightfall')
s=create(2);s.herd=s.herd.filter(a=>a.k);step(s,h);assert.equal(s.end,'Extinction')
console.log('Loss conditions passed')
