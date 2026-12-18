import {random} from './world.mjs'
export const streets=[-85,-62,-31,0,31,62,85],avenues=[-80,-62,-31,0,28,56,80]
export function city(sites){
 const blocks=[],cars=[],lights=[],rng=random(7719),buckets=new Map()
 const key=(x,z)=>Math.floor(x/10)+100*Math.floor(z/10)
 function obstacle(x,z,w,d){
  const rect={x,z,w:w/2,d:d/2}
  for(let i=Math.floor((x-w/2-3)/10);i<=Math.floor((x+w/2+3)/10);i++)for(let j=Math.floor((z-d/2-3)/10);j<=Math.floor((z+d/2+3)/10);j++){
   const k=i+j*100
   if(!buckets.has(k))buckets.set(k,[])
   buckets.get(k).push(rect)
  }
 }
 for(const a of sites){
  const x=a.x,z=a.z-10
  obstacle(x,z-2.58,9,.84)
  for(const k of [-1,1]){
   obstacle(x+4*k,z,1,6)
   obstacle(x+2.9*k,z+2.82,3.2,.36)
  }
 }
 for(let i=1;i<streets.length;i++)for(let j=1;j<avenues.length;j++){
  const left=streets[i-1],top=avenues[j-1],W=streets[i]-left,D=avenues[j]-top
  if((left===-31||left===0)&&top===28)continue
  const nx=W>26?2:1,nz=D>26?2:1
  for(let a=0;a<nx;a++)for(let b=0;b<nz;b++){
   const w=(W-13-(nx-1)*2.4)/nx,d=(D-11-(nz-1)*2.4)/nz
   const x=left+6.5+w/2+a*(w+2.4),z=top+5.5+d/2+b*(d+2.4)
   if(Math.abs(x)<30&&Math.abs(z-28)<d/2+7)continue
   const h=6+Math.floor(rng()*5)*3
   blocks.push({x,z,w,d,h,id:blocks.length});obstacle(x,z,w,d)
  }
  if(D>24){
   const x=left+4.65,z=top+D*.5
   if(!sites.some(b=>Math.abs(x-b.x)<8&&Math.abs(z-b.z+10)<9)){
    cars.push({x,z,a:0,kind:cars.length%5});obstacle(x,z,2,4.5)
   }
  }
  if(W>26&&top!==28){
   const x=left+W*.55,z=top+3.95
   cars.push({x,z,a:Math.PI/2,kind:cars.length%5});obstacle(x,z,4.5,2)
  }
  lights.push({x:left+5.85,z:top+5.1,a:-Math.PI/2})
 }
 function solid(x,z,r=.37){
  if(Math.abs(x)>89-r||Math.abs(z)>83-r)return true
  const row=buckets.get(key(x,z))
  if(row)for(const b of row)if(Math.abs(b.x-x)<b.w+r&&Math.abs(b.z-z)<b.d+r)return true
  return false
 }
 function clear(a,b,r=.12){
  const n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)*2)
  for(let i=1;i<n;i++)if(solid(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n,r))return false
  return true
 }
 // Shared walkability grid. A short line-of-sight test lets agents skip intermediate corners.
 const width=181,N=181*169,index=(x,z)=>Math.round(x)+90+width*(Math.round(z)+84)
 const cell=i=>({x:i%width-90,z:Math.floor(i/width)-84})
 const open=new Uint8Array(N),cache=new Map()
 for(let i=0;i<N;i++){const {x,z}=cell(i);open[i]=+!solid(x,z,.42)}
 function nearest(p){
  const at=index(p.x,p.z)
  if(open[at])return at
  for(let i=1;i<12;i++)for(let z=-i;z<=i;z++)for(let x=-i;x<=i;x++)if(open[at+x+z*width])return at+x+z*width
  return index(0,0)
 }
 function route(a,b){
  if(clear(a,b,.39))return b
  const goal=nearest(b)
  if(!cache.has(goal)){
   const prev=new Int32Array(N),queue=new Int32Array(N)
   queue[0]=goal;prev[goal]=goal
   for(let head=0,n=1;head<n;head++){
    const k=queue[head]
    for(const v of [k+1,k-1,k+width,k-width])if(open[v]&&!prev[v]){prev[v]=k;queue[n++]=v}
   }
   if(cache.size>=16)cache.delete(cache.keys().next().value)
   cache.set(goal,prev)
  }
  const prev=cache.get(goal)
  let v=nearest(a),point=cell(v)
  for(let i=0;i<12&&prev[v]&&v!==goal;i++){
   const next=cell(prev[v])
   if(!clear(a,next,.38))break
   v=prev[v];point=next
  }
  return point
 }
 return {cars,lights,blocks,solid,route,clear,free:p=>cell(nearest(p))}
}
