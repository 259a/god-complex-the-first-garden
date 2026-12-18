import {clamp,random} from './world.mjs'
export const TILE=128, LOOP=7077888, R=LOOP/(Math.PI*2), POLE=LOOP/4
export const wrap=x=>x-LOOP*Math.floor((x+LOOP/2)/LOOP)
export function normalize(x,z){
 z=wrap(z)
 if(z>POLE){z=2*POLE-z;x+=LOOP/2}
 if(z< -POLE){z=-2*POLE-z;x+=LOOP/2}
 return [wrap(x),z]
}
export function xyz(x,z){let l=x/R,q=z/R;return [Math.sin(l)*Math.cos(q),-Math.sin(q),Math.cos(l)*Math.cos(q)]}
export function spherical(x,y,z){return [R*Math.atan2(x,z),-R*Math.asin(clamp(y/Math.hypot(x,y,z),-1,1))]}
export function distance(x,z,X=0,Z=0){
 const q=Math.sin((z-Z)/(2*R))**2+Math.cos(z/R)*Math.cos(Z/R)*Math.sin((x-X)/(2*R))**2
 return R*2*Math.asin(Math.sqrt(clamp(q)))}
export const coords=(x,z)=>Math.abs(z*360/LOOP).toFixed(3)+(z<0?'°N':'°S')+'  '+Math.abs(x*360/LOOP).toFixed(3)+(x<0?'°W':'°E')
export function geography(seed,home){
 const rand=random(seed),table=Float32Array.from({length:65536},()=>rand()*2-1)
 const bearing=rand()*Math.PI*2,coastX=Math.cos(bearing),coastZ=Math.sin(bearing)
 const smooth=x=>x*x*(3-2*x)
 function noise(x,y,z){
 let i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),u=smooth(x-i),v=smooth(y-j),w=smooth(z-k)
 let a=(Math.imul(i,431)+Math.imul(j,1567)+Math.imul(k,31337))&65535
 let f=table
 let p=(f[a]*(1-u)+f[a+431&65535]*u)*(1-v)+(f[a+1567&65535]*(1-u)+f[a+1998&65535]*u)*v
 a=a+31337&65535
 let q=(f[a]*(1-u)+f[a+431&65535]*u)*(1-v)+(f[a+1567&65535]*(1-u)+f[a+1998&65535]*u)*v
 return p+(q-p)*w}
 function n(x,y,z,f){return noise(x*f+23.71,y*f+46.22,z*f+75.36)}
 function continent(x,y,z){
 let u=x+.147*n(x,y,z,4),v=y+.147*n(z,x,y,5),w=z+.147*n(y,z,x,5)
 return n(u,v,w,3.1)+.52*n(u,v,w,7.6)+.26*n(x,y,z,17)+.12*n(x,y,z,39)+.073*n(x,y,z,90)+.036*n(x,y,z,190)-.153}
 // Preserve historical port coordinates when erosion changes the sampled shoreline.
 function portHeight(X,Z){
  let [x,y,z]=xyz(X,Z),c=continent(x,y,z)
  if(c<-.11)return c*180
  const detail=n(x,y,z,11718)*5+n(x,y,z,29502)*2.3+n(x,y,z,86256)*.88+n(x,y,z,275796)*.32
  const ridge=Math.max(0,1-Math.abs(n(x,y,z,3474))*1.55)
  return Math.min(29,c*145)+detail+clamp(c*4)*(ridge**3*48+13*n(x,y,z,7002)+5*n(x,y,z,17388))+n(x,y,z,5256)*6
 }
 // Sample the sphere itself so drainage and escarpments meet at the date line.
 // mode 0 returns metres, 1 identifies channel beds and 2 identifies rock faces.
 function terrain(X,Z,mode){
 if(Math.abs(X)>=LOOP/2||Math.abs(Z)>POLE)[X,Z]=normalize(X,Z)
 let q=Math.max(Math.abs(X),Math.abs(Z))
 if(q<111)return mode?0:home(X,Z)
 if(q<195)return mode?0:-28
 let lat=Z/R,l=X/R,x=Math.sin(l)*Math.cos(lat),y=-Math.sin(lat),z=Math.cos(l)*Math.cos(lat)
 let c=continent(x,y,z)
 // A reef belt and coastal mountains surround the small founding island.
 if(q<3450){
 let band=n(x,y,z,1782)*.65+n(x,y,z,4986)*.32+n(x,y,z,9864)*.11
 c=c*smooth(clamp((q-1400)/2050))+band*(1-smooth(clamp((q-1400)/2050)))+.1
 c=Math.min(c,(q-294)/450)
 }
 if(c<-.16)return mode?0:c*180
 // Tidal inlets and offshore bars narrow the transition to the continental shelf.
 const littoral=1-smooth(clamp(Math.abs(c)*6.25))
 const shelf=n(x,y,z,5256),uplift=n(x,y,z,7002),strata=n(x,y,z,17388)
 c+=littoral*(shelf*.052+strata*.021+uplift*.032)
 // Broad, sinuous main channels gather short side branches. The entire
 // channel is cut below the existing tide mesh, including at the mouth.
 const bend=n(x,y,z,11718)
 const trunk=Math.abs(n(z,x,y,1991)+.171*n(y,z,x,5392)+.043*bend)
 const width=.016+.007*shelf+.005*littoral
 let channel=trunk/width
 if(trunk<.23){
   const branch=Math.abs(n(y,x,z,3928)+.093*strata)
   channel=Math.min(channel,branch/.019+12*smooth(clamp((trunk-.103)/.127)))
 }
 // A navigable estuary breaks the reef ring around Aster. Taper from a
 // broad tidal mouth to a twisting upland gorge and narrow headwaters.
 if(q<1600){
   const along=X*coastX+Z*coastZ
   if(along>0){
     const bank=Z*coastX-X*coastZ+51*uplift+15*bend
     const size=32-20*smooth(clamp((along-338)/336))
     channel=Math.min(channel,Math.abs(bank)/size+10*(smooth(clamp((along-1160)/252))+smooth(clamp(1-along/176))))
   }
 }
 const inland=smooth(clamp((q-211)/70))
 const river=(1-smooth(clamp((channel-.36)/.98)))*inland
 if(mode===1)return river*smooth(clamp((c+.046)/.067))
 // A softened fault step creates level mesa tops, exposed faces and occasional sea cliffs.
 const escarpment=n(x,z,y,4252)+.181*bend+.047*strata
 const strength=smooth(clamp((uplift+.39)*1.61))*smooth(clamp((c+.063)*14))*inland
 const wall=smooth(clamp(.5+escarpment*9))
 if(mode===2)return strength*(1-smooth(clamp(Math.abs(escarpment)*13)))*smooth(clamp((channel-2)/6))
 const alt=clamp(c*4),ridge=Math.max(0,1-Math.abs(n(x,y,z,3474))*1.55)
 const detail=bend*5+n(x,y,z,29502)*2.3+n(x,y,z,86256)*.88+n(x,y,z,275796)*.32
 let ground=Math.min(29,c*145)+detail+alt*(ridge**3*48+13*uplift+5*strata)+shelf*6
 ground+=strength*(wall-.19)*(25+13*ridge)
 if(channel<10){
   const floodplain=smooth(clamp((channel-1.15)/8.85))
   const bank=1.26+(channel-1)*1.09+.45*bend
   ground-=inland*(1-floodplain)*Math.max(0,ground-bank)
   ground-=river*Math.max(0,ground+3.9+1.38*shelf)
 }
 const deep=smooth(clamp((-c-.056)/.104))
 return ground+(c*180-ground)*deep
 }
 const height=(x,z)=>terrain(x,z,0),river=(x,z)=>terrain(x,z,1),cliff=(x,z)=>terrain(x,z,2)
 function climate(x,z){
 let [a,b,c]=xyz(x,z)
 let moisture=n(a,b,c,12)+.36*n(a,b,c,75)
 let temp=Math.abs(b)+n(a,b,c,20)*.11
 return temp>.83?'polar':moisture<-.21&&temp<.62?'arid':temp<.36?'tropical':temp>.67?'alpine':'forest'}
 function name(x,z){
 let [u,v]=normalize(x,z),r=random(seed+Math.imul(Math.floor(u/1300),1289)+Math.imul(Math.floor(v/1300),9767))
 r();let pick=s=>s.split(' ')[Math.floor(r()*s.split(' ').length)]
 return pick('Ner Or Vey Tal Lun Az Mor Ha Vel Cas Sa Es Kir Kel Ar Tor Is')+pick('una eth ir os ara ande aine um ia on een an a ila en or')+' '+({forest:'Wilds',polar:'Reach',tropical:'Isles',arid:'Sands',alpine:'Heights'})[climate(u,v)]}
 return {height,portHeight,river,cliff,continent,climate,name,seed}}

