import * as T from 'three'
import assert from 'node:assert/strict'
import {sight} from './sight.js'
import {civic} from './civic.js'
import {biosphere} from './biosphere.js'
import {outpost} from './outpost.js'
import {harvest} from './harvest.js'
import {ranch} from './ranch.js'
import {bedNear} from './rooms.js'
let scene=new T.Scene(),s=sight(),o=new T.Object3D()
let fence=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial(),1)
scene.add(fence)
o.scale.set(8,2,.22);o.rotation.y=Math.PI/4;o.position.y=1;o.updateMatrix();fence.setMatrixAt(0,o.matrix)
assert(s.solid(scene,0,0,0));assert(!s.solid(scene,2,0,2))
fence.position.x=9;assert(!s.solid(scene,0,0,0));assert(s.solid(scene,9,0,0))
fence.userData.noCollision=true;assert(!s.solid(scene,9,0,0))
scene=new T.Scene()
const h=()=>3.2,city={name:'Port',x:0,z:0,pop:4444,port:true,seed:741,biome:'forest'}
civic(scene,h,city)
s.refresh(scene)
let gates=0
scene.traverse(g=>{
 for(let p of g.userData.entrances||[]){
  for(let d=-.88;d<=.93;d+=.05)assert(!s.solid(scene,p.x+Math.sin(p.angle)*d,3.2,p.z+Math.cos(p.angle)*d))
  gates++
 }
 for(let b of g.userData.beds||[])assert(bedNear(scene,{x:b.x,y:3.2,z:b.z}))
})
assert(gates>20)
const w=biosphere(scene,h,741,null,s)
let birds=0
for(let i=0;i<150;i++){
 w.update(i*.08,.08,12,0,0,'forest')
 for(let a of w.actors)if(a.active&&a.kind==='Swallow'){
  assert(a.y>s.roof(a.x,a.z,.56));birds++
 }
}
assert(birds>0)
const ranchWorld=new T.Scene()
ranch(ranchWorld,h,741)
for(let x of [-26.34,26.34,-20.45,20.45])for(let z=.64;z<2.46;z+=.08)assert(!s.solid(ranchWorld,x,3.2,z),'blocked ranch '+x+' '+z)
const huts=new T.Scene()
outpost(huts,h,0,0,741,'forest')
let count=0
huts.traverse(n=>count+=n.userData.beds?.length||0)
assert.equal(count,7)
console.log('PASS',gates,'civic doors, ranch, outpost beds, rotated barriers,',birds,'roof checks')
