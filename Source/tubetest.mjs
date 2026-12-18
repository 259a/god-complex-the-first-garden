import {traveller} from './traveller.js'
import {Scene} from 'three'
import assert from 'node:assert/strict'
const world=new Scene(),data={}
world.userData.flow=()=>({level:12,width:6,offset:0,lake:0,fall:0,dx:1,dz:0})
const a=traveller(world,(x,z)=>12-z,data,()=>false)
a.start(0,-1);a.tube()
for(let i=0;i<90;i++)a.update(i/60,1/60,{w:true},0,false,null)
assert(a.p.tubing)
let x=a.p.x
for(let i=90;i<160;i++)a.update(i/60,1/60,{},0,false,null)
assert(a.p.x>x+1)
for(let i=160;i<370;i++)a.update(i/60,1/60,{s:true},0,false,null)
assert(!a.p.tubing&&a.p.z<0)
console.log('Launch, current and beaching passed')
