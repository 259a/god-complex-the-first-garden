import {Group,InstancedMesh,BoxGeometry,ConeGeometry,MeshLambertMaterial,Object3D,Color} from 'three'
import {civic} from './civic.js'
import {releaseGroup} from './frontier.js'
import {random} from './world.mjs'
import {TILE,LOOP,POLE} from './geography.js'
import {meal} from './domestic.js'

const first='Ana Ivo Mira Cora Kai Jon Mai Luz Fia Alva Edda Asha Elio Jan Noor Hana Nola Asa Sol Lea Yara Wren'.split(' ')
const last='Green Briar Fen Lee Kestrel Flint Oak Pike Hallow Dove Reed Hawke Finch Moss Hart Shore Aspen Vale Dale Lake'.split(' ')
const shifts=[4,7,6,7,8,7,6,19,8,13,6,5]
const traits=['Resourceful','Cautious','Generous','Sociable','Thrifty','Ambitious']

function families(seed){
 const r=random(seed^0x8bdb2f),a=Math.floor(r()*first.length),b=Math.floor(r()*last.length)
 return shifts.map((start,i)=>{
  const surname=last[(b+i*7)%last.length],kin=[]
  if(i===0||r()>.34){
   const child=r()<.5
   kin.push({role:child?'Child':'Spouse',name:first[(a+i+9)%first.length]+' '+surname,
    age:child?6+Math.floor(r()*9):24+Math.floor(r()*28),bond:55+Math.floor(r()*43)})
  }
  return {id:i,name:first[(a+i)%first.length]+' '+surname,kin,shift:start+r(),hours:8+r()*2,
    coins:9+Math.floor(r()*22),health:85+Math.floor(r()*16),food:56+Math.floor(r()*33),
    happiness:55+Math.floor(r()*34),trait:traits[Math.floor(r()*traits.length)],income:0,produced:0}
 })
}

// Batch the distant house silhouettes so a village still reads as a village
// before its full interiors and inhabitants come into view.
function skyline(world){
 const root=new Group(),o=new Object3D(),color=new Color()
 root.name='Village skyline'
 world.add(root)
 function batch(shape){
  const mesh=new InstancedMesh(shape,new MeshLambertMaterial({flatShading:true}),1536)
  mesh.count=0;mesh.userData.noCollision=true;root.add(mesh)
  return mesh
 }
 const walls=batch(new BoxGeometry()),roofs=batch(new ConeGeometry(.76,1,4))
 function house(mesh,x,y,z,w,h,a,tint){
  o.position.set(x,y,z);o.scale.set(w,h,w);o.rotation.y=a;o.updateMatrix()
  mesh.setMatrixAt(mesh.count,o.matrix);mesh.setColorAt(mesh.count++,color.set(tint))
 }
 function refresh(x,z,sites,active){
  walls.count=roofs.count=0
  root.position.set(x,0,z)
  for(const q of sites){
   if(active.has(q.id))continue
   const rng=random(q.seed)
   for(let n=0;n<16;n++){
    const a=(n%8+.5)*Math.PI/4,d=n<8?16.93:29.67
    const u=q.x-x+Math.sin(a)*d,v=q.z-z+Math.cos(a)*d,h=n===4?9:rng()>.55?5:3
    house(walls,u,q.y+h/2-1,v,5.8,h+2,a,0xdca671)
    house(roofs,u,q.y+h+1,v,6.4,2,a+Math.PI/4,q.biome==='polar'?0xe1e7ed:n%3?0xab4933:0x335866)
   }
  }
  for(const m of [walls,roofs]){
   m.instanceMatrix.needsUpdate=true
   if(m.instanceColor)m.instanceColor.needsUpdate=true
   m.boundingSphere=null
  }
 }
 return {root,refresh}
}

export function hamlets(geo){
 const base=geo.height,cache=new Map(),active=new Map(),actors=[],records=new Map()
 let disposed=false,horizon,ix,iz,far=[]
 // One candidate in the middle four tiles of each 512 m square. Keep
 // grading entirely inside the selected tile, even across wrapped seams.
 function site(i,j){
  if((i&3)===0||(i&3)===3||(j&3)===0||(j&3)===3)return null
  let s=(geo.seed^Math.imul(i>>2,73856093)^Math.imul(j>>2,19349663))>>>0
  s=Math.imul(s^(s>>>16),0x45d9f3b)>>>0
  if((i&3)!==1+((s>>>11)&1)||(j&3)!==1+((s>>>20)&1))return null
  const k=i*65536+j
  if(cache.has(k))return cache.get(k)
  const x=i*TILE+64,z=j*TILE+64
  let result=null
  if(Math.max(Math.abs(x),Math.abs(z))>350&&Math.abs(x)<LOOP/2-128&&Math.abs(z)<POLE-128&&!geo.nearby?.(x,z)){
   const y=base(x,z)
   let ok=y>2.5&&y<76
   // A site may overlook a valley, but cannot plug the river or
   // bury a cliff. Sample the transition as well as the square.
   for(let radius=16;ok&&radius<60;radius+=14){
    for(let n=0;n<16;n++){
     const a=n*Math.PI/8,u=x+Math.sin(a)*radius,v=z+Math.cos(a)*radius,h=base(u,v)
     if(h<1.2||Math.abs(y-h)>12||geo.river?.(u,v)>.35||geo.zone?.(u,v)){ok=false;break}
    }
   }
   if(ok){
    const seed=(s^Math.imul(i,321763)^Math.imul(j,97127))>>>0
    const biome=geo.climate(x,z)
    const suffix={polar:'watch',alpine:'fell',forest:'wood',tropical:'grove',arid:'well'}[biome]||'stead'
    result={x,z,y,seed,id:'v'+i+'_'+j,biome,pop:24,name:geo.name(x,z).split(' ')[0]+suffix}
   }
  }
  if(cache.size>=2048)cache.delete(cache.keys().next().value)
  cache.set(k,result)
  return result
 }
 function at(x,z){
  const q=site(Math.floor(x/TILE),Math.floor(z/TILE))
  return q&&(x-q.x)**2+(z-q.z)**2<=41*41?q:null
 }
 function height(x,z){
  const q=site(Math.floor(x/TILE),Math.floor(z/TILE))
  if(!q)return base(x,z)
  const d=Math.sqrt((x-q.x)**2+(z-q.z)**2)
  if(d<=41)return q.y
  if(d>=63)return base(x,z)
  const f=(d-41)/22
  return q.y+(base(x,z)-q.y)*f*f*(3-2*f)
 }
 geo.height=height;geo.hamlet=at
 function update(world,t,hour,x,z){
  if(disposed)return
  actors.length=0
  const i=Math.floor(x/TILE),j=Math.floor(z/TILE)
  let changed=false
  if(i!==ix||j!==iz){
   ix=i;iz=j;far=[];changed=true
   horizon??=skyline(world)
   for(let u=i-12;u<=i+12;u++)for(let v=j-12;v<=j+12;v++){
    const q=site(u,v)
    if(q)far.push(q)
   }
  }
  for(const [id,v] of active){
   if((x-v.q.x)**2+(z-v.q.z)**2>405**2){
    for(const a of v.town.actors)a.active=false
    releaseGroup(v.root);active.delete(id);changed=true
   }
  }
  for(let u=i-3;u<=i+3;u++)for(let v=j-3;v<=j+3;v++){
   const q=site(u,v)
   if(!q||active.has(q.id)||(x-q.x)**2+(z-q.z)**2>370**2)continue
   const root=new Group();root.name=q.name;world.add(root)
   const households=records.get(q.id)||families(q.seed)
   records.delete(q.id);records.set(q.id,households)
   if(records.size>96)records.delete(records.keys().next().value)
   const town=civic(root,height,{...q,households})
   for(const a of town.actors)a.villageCenter=q
   changed=true;active.set(q.id,{q,root,town,households})
  }
  if(changed)horizon.refresh(x,z,far,active)
  for(const {town,households} of active.values()){
   for(const f of households){
    const elapsed=(hour+24-f.shift)%24
    f.working=elapsed<f.hours&&!meal(hour,f.id)
    f.sleeping=f.id===7?hour>=8&&hour<15:hour>=21.25||hour<5.85
    f.thirst=8+Math.round(4*(hour%6))
    f.energy=Math.round(94-4*Math.min(elapsed,f.hours)*Math.min(1,(24-elapsed)/11))
    f.produced=Math.floor(t/3600)*4+Math.min(4,Math.floor(elapsed/2))
    f.income=f.produced*2
   }
   town.update(t,hour)
   actors.push(...town.actors)
  }
 }
 function dispose(){
  if(disposed)return
  disposed=true
  for(const v of active.values())releaseGroup(v.root)
  if(horizon)releaseGroup(horizon.root)
  if(geo.height===height)geo.height=base
  if(geo.hamlet===at)delete geo.hamlet
  active.clear();records.clear();cache.clear();actors.length=0
 }
 return {site,actors,update,dispose}
}
