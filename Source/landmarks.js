import * as T from 'three'
import {normalize,LOOP,POLE,TILE} from './geography.js'
import {random} from './world.mjs'
const {sin,cos,hypot,abs,max,floor,atan2}=Math
export function entrances(geo){
 // Grade only the first few metres at the foot of each rock face.
 // Query the unmodified sampler when deciding whether this tile has a doorway.
 const base=geo.height,raw={...geo},cache=new Map()
 geo.opening=(i,j)=>{
  const id=i*65536+j
  if(cache.has(id))return cache.get(id)
  const q=opening(raw,i,j)||null
  if(cache.size>=1024)cache.delete(cache.keys().next().value)
  cache.set(id,q)
  return q
 }
 geo.threshold=(x,z)=>{
  const q=geo.opening(floor(x/128),floor(z/128))
  return q&&(x-q.x)**2+(z-q.z)**2<27
 }
 geo.height=(x,z)=>{
  const q=geo.opening(floor(x/128),floor(z/128))
  if(!q)return base(x,z)
  const u=x-q.x,v=z-q.z,r=u*u+v*v
  const across=Math.abs(u*q.dz-v*q.dx),down=u*q.dx+v*q.dz
  if(down<=0){
   if(r>=100)return base(x,z)
   if(r<=33)return q.y
   const f=(r-33)/67
   return q.y+(base(x,z)-q.y)*f*f*(3-2*f)
  }
  const natural=base(x,z)
  if(across>=44||down>=84)return natural
  // Rock cover above the buried chambers, feathered into the surrounding ridge.
  const cover=Math.min(1,(44-across)/7,(84-down)/8)
  const roof=q.y+Math.max(-.7,5.4-.55*down)
  const rampart=q.y+4.4
  const hood=Math.max(0,Math.min(1,(12-across)*.125,(12-down)*.125))
  return natural+Math.max(0,Math.max(roof,rampart*hood+roof*(1-hood))-natural)*cover

 }
}
export function opening(geo,i,j){
 if(geo.opening)return geo.opening(i,j)
 if(abs(i*128)>=LOOP/2-128||abs(j*128)>=POLE-128)return
 const [x,z]=normalize(i*TILE+64,j*TILE+64)
 if(max(abs(x),abs(z))<420||geo.nearby?.(x,z)||geo.hamlet?.(x,z))return
 const seed=(geo.seed^Math.imul(x,93683)^Math.imul(z,53653)^0xbc7128)>>>0,r=random(seed)
 if(r()>.31)return
 const mine=r()<.48,h=geo.height
 for(let n=0;n<42;n++){
  const u=x+4*(floor(r()*19)-9),v=z+4*(floor(r()*19)-9),y=h(u,v)
  if(y<4||geo.hamlet?.(u,v)||geo.zone?.(u,v))continue
  const a=floor(r()*4)*Math.PI/2,dx=Math.round(sin(a)),dz=Math.round(cos(a))
  const front=h(u-4*dx,v-4*dz),rise=h(u+4*dx,v+4*dz)-y
  if(rise<.9||front<2||abs(front-y)>1.7||abs(h(u-4*dz,v+4*dx)-y)>3.1||abs(h(u+4*dz,v-4*dx)-y)>3.1)continue
  // Keep the complete cave and its overburden in a single tile, away from open water.
  const forward=(u-x)*dx+(v-z)*dz,cross=(u-x)*dz-(v-z)*dx
  if(y<8||forward> -20||abs(cross)>20)continue
  let safe=true
  for(let l=0;l<=80&&safe;l+=8)for(let k=-40;k<=40;k+=8){
   const X=u+l*dx+k*dz,Z=v+l*dz-k*dx
   if(h(X,Z)<2||geo.flow?.(X,Z)||geo.river?.(X,Z)>.36){safe=false;break}
  }
  if(!safe)continue
  return {x:u,z:v,y,a,dx,dz,mine,seed,key:geo.seed+'/'+u+'/'+v,name:geo.name(u,v).split(' ')[0]+(mine?' Mine':' Caverns')}
 }
}
export function portal(group,q){
 const r=random(q.seed),o=new T.Object3D(),c=new T.Color()
 const make=(g,n,m=new T.MeshStandardMaterial({flatShading:true}))=>{
  const b=new T.InstancedMesh(g,m,n);b.count=0;b.position.set(q.x,q.y,q.z);b.rotation.y=q.a;b.castShadow=true;b.receiveShadow=true;group.add(b);return b}
 const rock=make(new T.DodecahedronGeometry(.58),44),timber=make(new T.BoxGeometry(),32)
 const glow=make(new T.BoxGeometry(),6,new T.MeshBasicMaterial())
 glow.userData.noCollision=true
 function put(m,x,y,z,w,h,d,color,roll=0,yaw=0){
  o.position.set(x,y,z);o.rotation.set(0,yaw,roll);o.scale.set(w,h,d);o.updateMatrix()
  m.setMatrixAt(m.count,o.matrix);m.setColorAt(m.count++,c.set(color))
 }
 const shades=[0x625957,0x4a4645,0x787074,0x817867,0x555460]
 for(let j=0;j<2;j++)for(let n=0;n<15;n++){
  const a=n*Math.PI/14,x=cos(a)*(2.67+j*1.5),y=sin(a)*(3.32+j*.96)
  put(rock,x,y-.2,j*1.8+.42,1.72+r()*.8,2+r()*.8,2+r(),shades[floor(r()*5)],a+r()*.47,r())
 }

 for(const k of [-1,1]){
  for(let j=0;j<5;j++)put(rock,k*(2.24+r()*2),-.33,r()*-1.5,.56+r(),1.23+r(),1.45,shades[j],r())
  if(q.mine){
   put(timber,k*1.14,.64,-.76,.31,3.42,.39,0x724323)
   put(timber,k*.88,1.96,-.77,.214,.96,.3,0x87532d,k*.8)
   for(const y of [.43,1.97])put(timber,k*1.14,y,-.76,.345,.138,.435,0x343941)
  }
  const x=k*1.43
  put(timber,x,.16,-1.37,.145,2.39,.15,0x59362a)
  put(glow,x,1.43,-1.37,.18,.32,.18,q.mine?0xffc059:0x8bfbea)
  for(const dy of [-.19,.19])put(timber,x,1.43+dy,-1.37,.28,.078,.28,0x332631)
 }
 if(q.mine){
  put(timber,0,2.33,-.76,2.91,.31,.41,0x905b36)
  for(let j=0;j<7;j++)put(timber,0,.036,-.34-j*.55,1.66,.072,.2,j%2?0x77533a:0x654932)
  for(const k of [-1,1])put(timber,.52*k,.095,-2,.079,.074,3.97,0x5e646c)
 }
}
export const landmarks=['Caverns','Abandoned mine','Village','Riverbank','Cliffs','Ocean shore','Waterfall','Mountain lake','Headwaters','River mouth']
export function findLandmark(geo,settlements,type,x=0,z=0,skip=0){
 const kind=({3:'river',6:'falls',7:'lake',8:'spring',9:'mouth'})[type]
 if(kind&&geo.destination){
  const view=geo.destination(kind,x,z)
  if(view||type!==3)return view
 }
 const h=geo.height,match=(i,j)=>{
  if(type===2){
   const c=settlements.site(i,j)
   if(c)return {x:c.x+4.6,z:c.z-3.8,a:-.88,name:c.name}
  }else if(type<2){
   const q=opening(geo,i,j)
   if(q&&q.mine===!!type)return {...q,x:q.x-q.dx*3,z:q.z-q.dz*3}
  }else{
   const u=i*128+64,v=j*128+64
   if(max(abs(u),abs(v))<450||geo.nearby?.(u,v)||geo.hamlet?.(u,v))return
   for(let n=0;n<7;n++){
    let X=u+((n*28)%96)-48,Z=v+((n*44)%96)-48,y=h(X,Z)
    if(type===3?(y>-.85||geo.river(X,Z)<.78):type===4?(geo.cliff(X,Z)<.55||y<10):y> -3)continue
    for(let k=0;k<8;k++){
     const dx=Math.round(sin(k*Math.PI/4)),dz=Math.round(cos(k*Math.PI/4))
     for(let s=4;s<=40;s+=4){
      const U=X+dx*s,V=Z+dz*s,Y=h(U,V)
      if(type===4?Y<2||y-Y<12||s>24:Y<.9||Y>6)continue
      if(type===5&&(geo.river(U,V)>.15||h(X-dx*80,Z-dz*80)>-4))continue
      if(abs(h(U+4*dx,V+4*dz)-Y)>2.4||geo.hamlet?.(U,V)||geo.zone?.(U,V))continue
      return {x:U,z:V,a:atan2(-dx,-dz),name:geo.name(U,V)+' · '+landmarks[type]}
     }
    }
   }
  }
 }
 for(let [u,v] of [[x,z],[0,0]]){
  const a=floor(u/128),b=floor(v/128)
  for(let d=0;d<=(u||v?12:62);d++){
   for(let k=-d;k<=d;k++)for(const [i,j] of d===0?[[a,b]]:[[a+k,b+d],[a+k,b-d],...(abs(k)<d?[[a+d,b+k],[a-d,b+k]]:[])]){
    if(abs(i*128)>LOOP/2-320||abs(j*128)>POLE-320)continue
    const spot=match(i,j)
    if(spot&&(!skip||hypot(spot.x-x,spot.z-z)>80))return spot
   }
  }
 }
}
