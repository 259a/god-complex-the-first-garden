import {random,clamp} from './world.mjs'
import {normalize,POLE,LOOP} from './geography.js'

// A basin owns its whole river. Bounds fit inside one cell, so two chunks
// asking about the same waterfall always agree, even after cache eviction.
const size=3456,half=size/2,sq=x=>x*x
const smooth=t=>(t=clamp(t),t*t*(3-2*t))
const mix=(a,b,t)=>a+(b-a)*t

export function watersheds(geo){
 if(geo.waters)return geo
 const base=geo.height,oldRiver=geo.river,cache=new Map()
 function make(i,j,id){
  const rand=random(geo.seed^Math.imul(i,849175)^Math.imul(j,153791)^317947)
  const X=i*size,Z=j*size
  let source,outlet,best=-Infinity
  if(!i&&!j){
   // Keep the outlet beyond the founding island mesh. Choose a high spine
   // facing the harbour and favour approaches with dry foothills.
   for(let k=0;k<24;k++){
    const a=(k+rand())*Math.PI/12,x=1430*Math.cos(a),z=1430*Math.sin(a)
    const score=base(x,z)+.44*base(x*.68,z*.68)+.26*base(x*.37,z*.37)
    if(score>best){
     best=score;source={x,z}
     const f=186/Math.max(Math.abs(x),Math.abs(z))
     outlet={x:x*f,z:z*f}
    }
   }
  }else{
   if(Math.abs(Z)+half>POLE||Math.abs(X)+half>LOOP/2)return null
   const hills=[],sea=[]
   for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){
    const x=X+a*420+rand()*120-60,z=Z+b*420+rand()*120-60,h=base(x,z)
    if(h>32)hills.push({x,z,h})
    else if(h< -4)sea.push({x,z,h})
   }
   if(!sea.length||!hills.length)return null
   for(const s of hills)for(const o of sea){
    const l=Math.hypot(s.x-o.x,s.z-o.z)
    if(l<1140||l>2350)continue
    const score=s.h+Math.min(-o.h,20)+l*.016
    if(score>best){best=score;source=s;outlet=o}
   }
   if(!source)return null
   // Reject island chains where a raised river would cross open ocean.
   let dry=0
   for(let k=1;k<=10;k++)if(base(mix(source.x,outlet.x,k/12),mix(source.z,outlet.z,k/12))>0)dry++
   if(dry<8)return null
  }
  const {x,z}=source,length=Math.hypot(outlet.x-x,outlet.z-z)
  const ux=(outlet.x-x)/length,uz=(outlet.z-z)/length
  const points=[],N=Math.ceil(length/4),step=length/N
  const A=24+rand()*21,B=9+rand()*9,phase=rand()*6.28
  const peak=76+rand()*15,drop=19+rand()*6,ledge=.44+rand()*.086
  let down=0,extent=0
  for(let k=0;k<=N;k++){
   const f=k/N,u=k*step
   const v=Math.sin(Math.PI*f)*(A*Math.sin(f*11+phase)+B*Math.sin(f*24-phase))
   const lake=smooth((f-.147)/.098)*smooth((.369-f)/.093)
   const width=8.7+4.5*f+1.2*Math.sin(f*37)+lake*38+3.3*smooth(1-f/.042)+6*smooth((f-.88)/.12)
   const fall=smooth(.5+(u-ledge*length)/17)
   const level=Math.max(0,peak-15*smooth(f/.153)-drop*fall-
       9*smooth((f-.36)/.23)-(peak-drop-24)*smooth((f-.544)/.418))*smooth((.93-f)/.072)
   const px=x+ux*u-uz*v,pz=z+uz*u+ux*v
   if(k)down+=Math.hypot(step,v-points[k-1].v)
   extent=Math.max(extent,Math.abs(v))
   points.push({x:px,z:pz,v,level:level<1e-5?0:level,down,lake,width,fall:0})
  }
  for(let k=0;k<=N;k++){
   const a=points[Math.max(0,k-1)],b=points[Math.min(N,k+1)],l=Math.hypot(b.x-a.x,b.z-a.z)
   const p=points[k]
   p.dx=(b.x-a.x)/l;p.dz=(b.z-a.z)/l
   p.fall=clamp((a.level-b.level)/l)
   if(!(k%8)&&geo.nearby?.(p.x,p.z)?.some(c=>Math.hypot(p.x-c.x,p.z-c.z)<(c.port?300:196)))return null
  }
  return {id,x,z,ux,uz,length,step,points,extent,ledge,name:geo.name(x,z).split(' ')[0]}
 }
 function basin(i,j){
  const id=i*4096+j
  if(!cache.has(id)){
   if(cache.size>=64)cache.delete(cache.keys().next().value)
   cache.set(id,make(i,j,String(id)))
  }
  return cache.get(id)
 }
 function sample(x,z,bed){
  const c=basin(Math.round(x/size),Math.round(z/size))
  if(!c)return null
  const X=x-c.x,Z=z-c.z,u=X*c.ux+Z*c.uz,v=Z*c.ux-X*c.uz
  const limit=bed?204:108
  if(u< -limit||u>c.length+limit||Math.abs(v)>c.extent+limit)return null
  // Project to the local centreline before measuring bank distance. A
  // second correction keeps the outer bend of a lake close to the ribbon.
  const pts=c.points,N=pts.length-1
  let index=clamp(u/c.step,0,N),a,b,t
  for(let k=0;k<3;k++){
   const n=Math.min(N-1,Math.floor(index))
   a=pts[n];b=pts[n+1];t=index-n
   if(k<2){
    const m=(b.v-a.v)/c.step
    index=clamp((u+m*(v-a.v+m*n*c.step))/(1+m*m)/c.step,0,N)
   }
  }
  const lateral=v-mix(a.v,b.v,t)
  const d=Math.sqrt(sq(lateral)+sq(u-index*c.step))
  const width=mix(a.width,b.width,t)
  if(d>(bed?width+146:width*2))return null
  const vx=mix(a.dx,b.dx,t),vz=mix(a.dz,b.dz,t),speed=Math.sqrt(vx*vx+vz*vz)
  return {level:mix(a.level,b.level,t),width,offset:lateral<0?-d:d,down:mix(a.down,b.down,t),remaining:pts[N].down-mix(a.down,b.down,t),
    dx:vx/speed,dz:vz/speed,fall:mix(a.fall,b.fall,t),lake:mix(a.lake,b.lake,t)}
 }
 function flow(x,z){
  if(Math.abs(x)>=LOOP/2||Math.abs(z)>POLE)[x,z]=normalize(x,z)
  if(Math.max(Math.abs(x),Math.abs(z))<174)return null
  return sample(x,z,false)
 }
 geo.height=(x,z)=>{
  if(Math.abs(x)>=LOOP/2||Math.abs(z)>POLE)[x,z]=normalize(x,z)
  const h=base(x,z),q=Math.max(Math.abs(x),Math.abs(z))
  if(q<174)return h
  const p=sample(x,z,true)
  if(!p)return h
  const d=Math.abs(p.offset),r=d/p.width
  const foot=Math.max(0,d-p.width)
  const bank=p.level+Math.min(5,3.2*(r*r-1))
  const shoulder=bank+Math.min(17,.19*foot)*smooth(foot/33)+Math.sin(.066*x+.037*z)*2*smooth(foot/26)
  const blend=(1-smooth((foot-10)/136))*smooth((q-174)/24)
  // Keep dry banks beside elevated water. Only widen into the sea once
  // the current has descended to the tide plane.
  const estuary=1-smooth((p.remaining-10)/66)
  const target=mix(shoulder,Math.min(h,bank),estuary)
  return mix(h,target,blend)
 }
 geo.flow=flow
 geo.river=(x,z)=>{
  const p=flow(x,z)
  return p?1-smooth((Math.abs(p.offset)/p.width-.63)/.66):oldRiver(x,z)
 }
 geo.waters=(x,z,radius=2048)=>{
  const out=[]
  for(let i=Math.round((x-radius)/size);i<=Math.round((x+radius)/size);i++)
   for(let j=Math.round((z-radius)/size);j<=Math.round((z+radius)/size);j++){
    const c=basin(i,j)
    if(c&&c.points.some(p=>sq(p.x-x)+sq(p.z-z)<=sq(radius+p.width+3)))out.push(c)
   }
  return out
 }
 geo.destination=(kind,x=0,z=0)=>{
  const courses=geo.waters(x,z,5200)
  if(!courses.length)courses.push(basin(0,0))
  let best=Infinity,out
  for(const c of courses){
   // Keep the entire itinerary on the current catchment when possible.
   const proximity=c.points.reduce((d,p)=>Math.min(d,sq(p.x-x)+sq(p.z-z)),Infinity)
   const f=({river:.68,mouth:.918,lake:.254,falls:c.ledge+19/c.length,spring:.029})[kind]
   if(f==null)return null
   const p=c.points[Math.round(f*(c.points.length-1))]
   const aim=c.points[Math.round((kind==='mouth'?.99:kind==='falls'?c.ledge:kind==='spring'?0:f+.026)*(c.points.length-1))]
   for(const side of [1,-1]){
    const d=side*(p.width+5),X=p.x-p.dz*d,Z=p.z+p.dx*d
    const h=geo.height(X,Z),cost=proximity+.001*(sq(x-X)+sq(z-Z))
    if(cost>=best||h<p.level+.55||geo.zone?.(X,Z))continue
    best=cost;out={x:X,z:Z,a:Math.atan2(aim.x-X,aim.z-Z),name:c.name+' '+({river:'River',mouth:'Estuary',lake:'Lake',falls:'Falls',spring:'Spring'})[kind]}
   }
  }
  return out
 }
 return geo
}
