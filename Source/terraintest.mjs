import {geography,LOOP,POLE} from './geography.js'
import {society} from './society.js'
import assert from 'node:assert/strict'

for(const seed of [741,1,8261]){
 const home=(x,z)=>x*.01-z*.002
 const geo=geography(seed,home),copy=geography(seed,home)
 for(let i=0;i<300;i++){
   const x=i*27191-3000000,z=i*11111-1056000
   for(const key of ['height','river','cliff']){
     const f=geo[key]
     assert.equal(f(x,z),copy[key](x,z))
     assert(Math.abs(f(x,z)-f(x+LOOP,z))<1e-6)
     assert(Math.abs(f(x,POLE+i)-f(x+LOOP/2,POLE-i))<1e-6)
     assert(Math.abs(f(x,-POLE-i)-f(x+LOOP/2,i-POLE))<1e-6)
     if(key!=='height')assert(f(x,z)>=0&&f(x,z)<=1)
   }
 }
 for(let x=-108;x<=108;x+=4)for(let z=-108;z<=108;z+=4){
   assert.equal(geo.height(x,z),home(x,z))
   assert.equal(geo.river(x,z)+geo.cliff(x,z),0)
 }
 const civ=society(geo)
 for(const c of civ.cities)assert(Math.abs(geo.height(c.x,c.z)-3.2)<.0001)
 // Flood from open, deep sea at Aster. Only count river runs connected by a
 // wet triangle edge, with visible dry banks on both sides of the channel.
 const N=641,total=N*N,origin=(N-1)/2,bed=new Float32Array(total)
 const queue=new Int32Array(total),visited=new Uint8Array(total)
 let first=0,last=0,faces=0,river=0
 for(let i=0;i<total;i++){
   let x=(i%N-origin)*4,z=(Math.floor(i/N)-origin)*4
   const h=bed[i]=geo.height(x,z)
   if(h>1&&geo.cliff(x,z)>.6&&Math.abs(geo.height(x+4,z)-h)+Math.abs(geo.height(x,z+4)-h)>5)faces++
   if(x===156&&z===0){assert(h< -12);queue[last++]=i;visited[i]=1}
 }
 function add(i){if(!visited[i]&&bed[i]<-.21){visited[i]=1;queue[last++]=i}}
 while(first<last){
   let i=queue[first++],u=i%N,v=Math.floor(i/N)
   if(u>0)add(i-1)
   if(u<N-1)add(i+1)
   if(v>0)add(i-N)
   if(v<N-1)add(i+N)
   if(u<8||u>=N-8||v<8||v>=N-8)continue
   if(bed[i]<-1&&geo.river((u-origin)*4,(v-origin)*4)>.8&&
     ((bed[i-8]>1&&bed[i+8]>1)||(bed[i-N*8]>1&&bed[i+N*8]>1)))river++
 }
 console.log(seed,{faces,river,ocean:last})
 assert(faces>50&&river>40)
}
