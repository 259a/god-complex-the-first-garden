import assert from 'node:assert/strict'
import {prepare,toggleSeat,transfer,walk,dockPoint,rear} from './porter.mjs'
import {dispatch,drive,handle} from './dispatch.mjs'
let s=dispatch()
prepare(s)
const go=(x,z)=>{
 const p=s.p
 for(let i=0;i<600&&Math.hypot(x-p.x,z-p.z)>.06;i++){
  p.a=Math.atan2(x-p.x,z-p.z);walk(s,{w:true},.015)
 }
 assert.ok(Math.hypot(x-p.x,z-p.z)<.1,JSON.stringify(p))
}
function lift(){
 const text=transfer(s)
 console.log(text)
 s=JSON.parse(JSON.stringify(s));prepare(s)
}
assert.equal(transfer(s).startsWith('F'),true)
handle(s,'g');toggleSeat(s)
assert.equal(s.ride,false)
for(let i=0;i<2;i++){
 go(-3,-3);lift();assert.ok(s.carry)
 toggleSeat(s);assert.ok(!s.ride)
 go(-3,0);lift();assert.equal(s.bed,i+1)
}
toggleSeat(s);assert.equal(s.ride,true)
handle(s,'t');handle(s,'g')
const tick=(n,k)=>{for(let i=0;i<n;i++)drive(s,.01,k)}
tick(170,{w:true});tick(16,{w:true,a:true});tick(16,{w:true,d:true});tick(340,{w:true});tick(100,{' ':true})
console.log(s.car.x,s.car.z,s.car.a)
assert.ok(s.loaded&&s.secured)
handle(s,'g');handle(s,'t');toggleSeat(s)
const target=dockPoint(s),back=rear(s)
for(let i=0;i<2;i++){
 go(back.x-.42,s.car.z-1.95);go(back.x-.42,back.z);lift();assert.ok(s.carry)
 go(back.x-.42,s.car.z-1.95);go(target.x,target.z);lift()
}
assert.ok(s.done===1&&s.cash>90&&!s.loaded&&!s.carry&&!s.handed)
console.log('PASS full walking and driving loop with saves')
