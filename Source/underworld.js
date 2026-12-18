import * as T from 'three'
import {cavern} from './caverns.js'
import {releaseGroup} from './frontier.js'
import {random} from './world.mjs'
const {min,max,abs,hypot}=Math
const run=10.5,drop=6,grade=drop/run
function approach(root,q){
 const rng=random(q.seed^352),verts=[],colors=[],col=new T.Color()
 function quad(a,b,c,d,color){
  col.set(color)
  for(const p of [a,b,c,a,c,d]){verts.push(...p);colors.push(col.r,col.g,col.b)}
 }
 const soil=q.mine?0x67534a:0x46475a
 const timber=0x755038
 // The ramp begins at the actual edge of the surface mesh.
 for(let i=0;i<14;i++){
  const z=i*.75,n=z+.75,y=-z*grade,h=-n*grade
  quad([-1.5,y,z],[-1.5,h,n],[1.5,h,n],[1.5,y,z],i%3?soil:0x594f4b)
  quad([-1.5,y+2.75,z],[1.5,y+2.75,z],[1.5,h+2.75,n],[-1.5,h+2.75,n],0x292637)
  for(const side of [-1,1]){
   const x=side*1.5
   for(let k=0;k<4;k++){
    const b=k*.6875,t=b+.6875
    quad([x,y+b,z],[x,y+t,z],[x,h+t,n],[x,h+b,n],[0x504959,0x4b4050,0x48424b,0x3f3945][rng()*4|0])
   }
   if(q.mine){
    const l=.52*side
    quad([l-.05,y+.06,z],[l-.05,h+.06,n],[l+.05,h+.06,n],[l+.05,y+.06,z],0xb2a4a0)
   }
  }
 }
 // Backfill around the lip. The top joins the original 4 m elevation samples exactly.
 const ht=x=>q.h(x,4)
 for(const s of [-1,1]){
  const a=1.5*s,b=4*s
  quad([a,0,0],[b,0,0],[b,3,0],[a,3,0],0x5f564d)
  quad([0,3,0],[b,3,0],[b,ht(b),4],[0,ht(0),4],0x74685a)
  quad([b,0,0],[b,3,0],[b,ht(b),4],[b,0,0],0x635748)
 }
 quad([-1.5,2.75,0],[1.5,2.75,0],[1.5,3,0],[-1.5,3,0],0x635748)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 root.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})))
 const o=new T.Object3D(),batch=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),80)
 batch.count=0;batch.userData.noCollision=true;root.add(batch)
 function beam(x,y,z,w,b,d,c,pitch=0,roll=0){
  o.position.set(x,y-z*grade,z);o.rotation.set(pitch,0,roll);o.scale.set(w,b,d);o.updateMatrix()
  batch.setMatrixAt(batch.count,o.matrix);batch.setColorAt(batch.count++,col.set(c))
 }
 for(let i=1;i<=13;i++){
  const z=i*.75
  if(q.mine)beam(0,.029,z,1.55,.04,.19,timber,Math.atan(grade))
  if(i%4!==1)continue
  const s=i%8===1?1:-1
  if(q.mine){
   for(let side of [-1,1]){
    beam(side*1.365,1.24,z,.19,2.68,.21,timber)
    beam(side*1.12,2.31,z,.142,.81,.21,0x936a45,0,side*.78)
   }
   beam(0,2.59,z,3,.24,.22,timber)
  }
  beam(s*1.19,1.48,z,.12,.42,.13,0x2b2530)
  beam(s*1.19,1.77,z,.156,.27,.16,q.mine?0xffbf52:0x6cf2ed)
 }
}
export function underworld(world,geo,state){
 const loaded=new Map()
 function create(q){
  const root=new T.Group()
  root.position.set(q.x,q.y,q.z);root.rotation.y=q.a;world.add(root)
  approach(root,{...q,h:(u,v)=>geo.height(q.x+u*q.dz+v*q.dx,q.z-u*q.dx+v*q.dz)-q.y})
  const inner=new T.Group();inner.position.set(0,-drop,12);root.add(inner)
  const cave=cavern(inner,q.seed,q.mine,true)
  root.traverse(m=>{m.userData.noCollision=true})
  for(const i of state.deposits?.[q.key]||[])cave.ores[i]?.collect()
  return {q,cave,root}
 }
 function update(x,z,t){
  for(const [id,v] of loaded){
   if(hypot(x-v.q.x,z-v.q.z)>245){v.cave.dispose();releaseGroup(v.root);loaded.delete(id)}
  }
  const i=Math.floor(x/128),j=Math.floor(z/128)
  for(let a=i-2;a<=i+2;a++)for(let b=j-2;b<=j+2;b++){
   const q=geo.opening(a,b)
   if(q&&hypot(x-q.x,z-q.z)<192&&!loaded.has(q.key))loaded.set(q.key,create(q))
  }
  for(const v of loaded.values())v.cave.update(t)
 }
 function sample(x,y,z){
  for(const {q,cave} of loaded.values()){
   const dx=x-q.x,dz=z-q.z,u=dx*q.dz-dz*q.dx,v=dx*q.dx+dz*q.dz
   if(v<0||v>82||abs(u)>39)continue
   const floor=q.y-min(run,v)*grade
   if(y>floor+1.58)continue
   if(v<run){
    if(abs(u)>1.8)continue
    return {q,cave,u,v,floor,solid:abs(u)>(q.mine?1.04:1.28)}
   }
   if(cave.field(u,v-12)<-.85)continue
   return {q,cave,u,v,floor,solid:cave.solid(u,v-12)}
  }
 }
 function status(p,face,collect=false){
  const room=sample(p.x,p.y,p.z)
  if(!room)return
  const {q,cave,u,v}=room
  let best=2.35,ore
  for(const o of cave.ores){
   const d=hypot(u-o.x,v-12-o.z)
   if(o.taken||d>best)continue
   let blocked=false
   for(let i=1;i<8&&d*(1-i/8)>.65;i++)if(cave.solid(u+(o.x-u)*i/8,v-12+(o.z+12-v)*i/8)){blocked=true;break}
   if(!blocked){ore=o;best=d}
  }
  if(collect&&ore&&ore.collect()){
   const log=state.deposits??={},list=log[q.key]??=[],bag=state.minerals??={}
   list.push(cave.ores.indexOf(ore));bag[ore.name]=(bag[ore.name]||0)+1
   return ore.name
  }
  const bearing=Math.atan2(q.x-p.x,q.z-p.z)-face
  const arrow=['↑','↖','←','↙','↓','↘','→','↗'][(Math.round(bearing*4/Math.PI)+16)%8]
  return {hint:ore?'Gather '+ore.name:'',label:q.name+' · '+(state.deposits?.[q.key]?.length||0)+' / '+cave.ores.length+' deposits · '+arrow+' Mouth '+Math.ceil(hypot(u,v))+' m'}
 }
 function dispose(){
  for(const v of loaded.values()){v.cave.dispose();releaseGroup(v.root)}
  loaded.clear()
 }
 return world.userData.underground={sample,update,status,dispose}
}
