import {watersheds} from './watersheds.js'
import {geography,LOOP,POLE} from './geography.js'
import {society} from './society.js'
import assert from 'node:assert/strict'
const home=(x,z)=>10+.1*x-.4*z
function verify(c,g){
 const P=c.points
 let prev=P[0],falls=0,lake=0
 assert(prev.level>63)
 for(const p of P){
  assert(p.level<=prev.level+1e-8&&p.down>=prev.down)
  assert(Math.abs(Math.hypot(p.dx,p.dz)-1)<.0001)
  assert(p.width>6&&p.width<53)
  if(p.fall>.6)falls++
  if(p.lake>.8)lake++
  const w=g.flow(p.x,p.z)
  assert(w&&Math.abs(w.offset)<.05&&Math.abs(w.level-p.level)<.02)
  const h=g.height(p.x,p.z)
  assert(h<p.level-1,'Bed '+h+' at '+JSON.stringify(p))
  if(p.level>9&&p.fall<.1){
   for(let side of [1,-1]){
    let x=p.x-side*p.dz*p.width*1.35,z=p.z+side*p.dx*p.width*1.35
    const bank=g.flow(x,z)
    assert(bank&&bank.offset*side>p.width&&g.height(x,z)>bank.level)
   }
  }
  prev=p
 }
 assert(prev.level===0&&falls>1&&lake>8)
}
let total=0
for(const seed of [741,1,8261,65,87,23,58,1123,14922,712011]){
 const g=watersheds(geography(seed,home))
 if(seed===741)society(g)
 for(let x=-108;x<=108;x+=4)for(let z=-108;z<=108;z+=4)assert(g.height(x,z)===home(x,z))
 const core=g.waters(0,0,1800)[0]
 verify(core,g)
 for(const k of ['spring','falls','lake','river','mouth']){
  const p=g.destination(k)
  assert(p)
  const f=g.flow(p.x,p.z)
  assert(f&&Math.abs(f.offset)>f.width&&g.height(p.x,p.z)>f.level+.5)
  assert(Math.abs(g.height(p.x,p.z)-g.height(p.x+LOOP,p.z))<1e-6)
 }
 for(let j=0;j<120;j++){
  let x=(j%11-5)*38773,z=(j*7919%203991)-106441
  for(const c of g.waters(x,z,1320)){
   verify(c,g)
   total++
  }
 }
 assert.deepEqual(g.waters(0,0,1800)[0],core)
}
assert(total>5)
console.log('PASS 10 seeded mountain springs and',total,'remote waterways, flow profiles, flood banks, lakes, falls, mouths and cached regeneration')
