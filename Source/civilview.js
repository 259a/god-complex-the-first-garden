import * as T from 'three'
import {civic} from './civic.js'
import {releaseGroup} from './frontier.js'
import {positionOnRoute} from './society.js'
import {wrap} from './geography.js'
import {clamp} from './world.mjs'

const pi=Math.PI,S=Math.sin,C=Math.cos,oak=0x71432a,plank=0xb47743,cream=0xfbe8b2,brick=0xbe4228,iron=0x354053,teal=0x297e78,gold=0xffbc49
const O=new T.Object3D(),tint=new T.Color()
function batch(root,g,n,material=new T.MeshStandardMaterial({flatShading:true})){
 const m=new T.InstancedMesh(g,material,n)
 m.count=0;m.castShadow=m.receiveShadow=true;root.add(m);return m
}
function add(m,x,y,z,w,b,d,c,a=0,roll=0,pitch=0){
 O.position.set(x,y,z);O.rotation.set(pitch,a,roll,'YXZ');O.scale.set(w,b,d);O.updateMatrix()
 m.setMatrixAt(m.count,O.matrix);m.setColorAt(m.count++,tint.set(c))
}
const box=()=>new T.BoxGeometry(),drum=()=>new T.CylinderGeometry(.5,.5,1,9)
const group=root=>{const g=new T.Group();root.add(g);return g}
function vessel(root,index){
 const hull=group(root),B=batch(hull,box(),172),D=batch(hull,drum(),24)
 const paint=[teal,brick,0x43659f][index%3]
 for(let j=-10;j<=10;j++){
   const z=j*.573,u=j/10,w=5.2*(1-.802*Math.abs(u)**(u>0?2:3)),y=u*u*.67
   add(B,0,y+.51,z,w,1.94,.601,j%2?oak:0x895331)
   add(B,0,y+1.51,z,w,.122,.602,plank)
   for(let k of [-1,1]){
     add(B,k*w*.476,y+1.666,z,.185,.38,.613,paint)
     if(j%2===0)add(B,k*w*.503,y+.957,z,.097,.37,.399,iron)
   }
 }
 const canvas=new T.PlaneGeometry(1,1,6,5),pos=canvas.attributes.position
 for(let i=0;i<pos.count;i++)pos.setZ(i,(1-4*pos.getY(i)**2)*(1-pos.getX(i)**2)*.91)
 canvas.computeVertexNormals()
 const sails=batch(hull,canvas,4,new T.MeshStandardMaterial({side:T.DoubleSide,flatShading:true}))
 for(let k of [-1,1]){
   const z=k*2.39,top=11.8-k
   add(D,0,top/2,z,.192,top,.192,oak)
   for(let j of [-1,1]){
     const dy=top-3.1
     add(B,j*1.071,1.64+dy*.5,z,.051,Math.hypot(dy,2.142),.06,iron,0,j*Math.atan2(2.142,dy))
   }
   for(let q=0;q<2;q++){
     const w=q?6.66:4.56,y=top-.87-q*2.94,b=q?top-6.968:2.55
     add(B,0,y,z,w+.39,.109,.109,oak)
     add(sails,0,y-b/2,z+.12,w,b,1,q?cream:paint)
   }
   add(B,.867,top-.137,z,1.736,.543,.093,paint)
 }
 add(B,0,2.419,-4.026,3.15,1.27,1.87,oak)
 add(B,0,3.116,-4.026,3.484,.193,2.063,paint)
 for(let k=-1;k<=1;k++)add(B,k*.88,2.59,-4.99,.457,.429,.089,gold)
 for(let k=-1;k<=1;k+=2){
   add(B,k*1.411,2.085,0,1.145,1,1.56,plank)
   for(let j of [-1,1])add(B,k*1.411,2.085,j*.474,1.193,1.045,.099,oak)
 }
 return hull
}
function wharf(root,c,h){
 const quay=group(root),y=h(c.x,c.z),B=batch(quay,box(),244),D=batch(quay,drum(),150)
 quay.position.set(c.x,0,c.z)
 // A level connection over the coastal lip, then a ramp to the pier.
 const top=y+.085,pier=1.43,grade=Math.atan2(top-pier,9)
 add(B,55.09,top-.146,0,4.361,.292,3.09,0xbca47c)
 add(B,61.5,(top+pier)/2-.156,0,9.321,.302,3.66,oak,0,-grade)
 for(let i=0;i<27;i++){
   const x=57+i*9/26,yy=top-(top-pier)*i/26
   add(B,x,yy,0,.349,.074,3.724,i%2?plank:0xb17b45,0,-grade)
 }
 for(let j=0;j<37;j++)add(B,66.176+j*.399,pier-.107,0,.383,.215,4.81,j%3?plank:0xac703f)
 for(let j=-15;j<=15;j++)add(B,82.74,pier-.107,j*.446,4.051,.215,.433,j%2?plank:0xc88750)
 for(let k of [-1,1]){
   for(let j=0;j<=10;j++){
     const x=60+j*2,yy=pier+clamp((66-x)/9)*(top-pier)
     add(D,x,yy-4.31,k*(x<66?1.79:2.26),.362,9.65,.362,oak)
     add(D,x,yy+.381,k*(x<66?1.79:2.26),.406,.155,.406,cream)
   }
   add(B,61.5,(top+pier)/2+.813,k*1.759,9.339,.101,.095,oak,0,-grade)
   for(let j=-3;j<=3;j++)add(D,82.74+k*1.867,-2.66,2.115*j,.399,9.21,.399,oak)
   for(let j=0;j<3;j++){
     const z=k*(3.32+1.107*j)
     add(B,81.768,pier+.495,z,1.078,.99,1.067,plank)
     add(B,82.32,pier+.495,z,.045,.092,1.346,oak,0,0,.67)
     add(D,83.234,pier+.55,z,.875,1.102,.875,oak)
     for(const u of [-1,1])add(D,83.234,pier+.55+u*.29,z,.908,.103,.908,iron)
   }
 }
 // Beacon on driven pilings, outside the bridge's walking lane.
 for(let n=0;n<6;n++)add(D,82.7,1.89+n*.983,6.15,1.82-n*.104,.99,1.82-n*.104,n%2?brick:cream)
 add(D,82.7,7.386,6.15,2.171,.22,2.171,iron)
 add(D,82.7,8.65,6.15,1.94,.245,1.94,iron)
 const lamp=batch(quay,drum(),1,new T.MeshStandardMaterial({emissive:gold}))
 add(lamp,82.7,8.02,6.15,1.085,1.094,1.085,gold)
 const ship=vessel(quay,c.id)
 return (t,hour)=>{
   lamp.material.emissiveIntensity=.35+clamp(.41+1.73*C(hour*pi/12))*2.1
   ship.position.set(88.622+.063*S(t*.56),.109*S(t*1.321),-.743+.22*C(t*.381))
   ship.rotation.set(.032*S(.773*t),.044*C(.432*t),.045*C(t*1.074))
 }
}
// Connect adjacent street spokes around the perimeter. The centreline
// beyond the two gate aprons follows the same corridor as society.zone.
function road(root,geo,civ,r){
 const a=civ.cities[Math.min(r.from,r.to)],b=civ.cities[Math.max(r.from,r.to)]
 const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),bearing=Math.atan2(dx,dz)
 const points=[]
 function approach(c,heading){
   const start=c.pop>=1050?48:35
   const main=Math.round(heading/(pi/4))*(pi/4),local=[]
   // Tangent handles ease the turn without folding the road's inner edge.
   for(let j=0;j<=24;j++){
     const u=j/24,v=1-u
     const a=start*v*v*v+(start+6.9)*3*v*v*u,b=(55-6.9)*3*v*u*u+55*u*u*u
     local.push([c.x+S(main)*a+S(heading)*b,c.z+C(main)*a+C(heading)*b])
   }
   return local
 }
 const head=approach(a,bearing),tail=approach(b,bearing+pi).reverse()
 points.push(...head)
 for(let d=56;d<len-55;d+=1.52)points.push([a.x+dx*d/len,a.z+dz*d/len])
 points.push(...tail)
 const vertices=[],indices=[],colors=[],axis=[],u0=points[0][0],v0=points[0][1]
 let length=0
 for(let i=0;i<points.length;i++){
   const [x,z]=points[i],p=points[Math.max(0,i-1)],q=points[Math.min(i+1,points.length-1)]
   const angle=Math.atan2(q[0]-p[0],q[1]-p[1])
   length+=Math.hypot(x-p[0],z-p[1]);axis.push({x,z,length,angle})
   const width=1.57
   for(const k of [-1,-.88,-.49,-.39,.39,.49,.88,1]){
     let X=x+width*k*C(angle),Z=z-width*k*S(angle)
     vertices.push(X-u0,geo.height(X,Z)+.097,Z-v0)
   }
   if(!i)continue
   for(let k=0;k<7;k++){
     const n=(i-1)*8+k
     indices.push(n,n+8,n+1,n+1,n+8,n+9)
   }
 }
 for(let i=0;i<vertices.length/3;i++)tint.set([0xb09571,0xb99e71,0xa3845f,0x937555,0x957854,0xa98462,0xb99e71,0xb09571][i%8]).multiplyScalar(.919+.097*C((i>>3)*2.43)).toArray(colors,3*i)
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals()
 const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true}));m.userData.paving=true
 m.position.set(u0,0,v0);m.receiveShadow=true;root.add(m)
 const cart=group(root),B=batch(cart,box(),54),D=batch(cart,drum(),13)
 add(B,0,.729,-.59,1.395,.192,2.04,oak)
 for(let k of [-1,1]){
   add(B,k*.687,1.103,-.66,.113,.66,1.932,plank)
   add(B,0,1.103,-.66+k*.923,1.342,.66,.081,plank)
   for(let j of [-1,1]){
     add(D,k*.797,.522,-.684+j*.786,.967,.134,.967,iron,0,pi/2)
     add(D,k*.876,.522,-.684+j*.786,.736,.067,.736,oak,0,pi/2)
   }
   add(B,k*.368,.791,.839,.088,.089,1.526,oak)
 }
 const load=batch(cart,box(),6)
 for(let i=0;i<6;i++)add(load,i%2?.308:-.308,1.226+(i>>1)*.449,-.877,.552,.469,.865,i%2?cream:plank)
 add(B,0,1.056,1.531,.642,.766,1.429,0x94532e)
 add(B,0,1.502,2.103,.448,.851,.518,0x814523,0,0,.436)
 add(B,0,1.834,2.385,.403,.396,.74,0x94532e)
 add(B,0,1.782,2.749,.417,.308,.191,iron)
 add(B,0,1.071,.817,.16,.761,.154,0x392426,0,0,.325)
 for(let k of [-1,1]){
   add(B,k*.13,2.074,2.211,.111,.233,.109,oak,0,k*.18)
   add(B,k*.211,1.896,2.43,.039,.072,.088,iron)
 }
 add(B,0,1.628,-.18,.494,.666,.365,teal)
 add(B,0,2.1,-.14,.359,.353,.361,0xc77c4d)
 add(D,0,2.268,-.14,.606,.092,.606,oak)
 add(D,0,2.349,-.14,.366,.167,.366,oak)
 const legs=batch(cart,box(),4)
 legs.frustumCulled=false
 const actor={name:'Trader '+(r.id+1),kind:'Trader',angle:0,eyeHeight:2.13,energy:90,activity:'Moving goods'}
 function update(t){
   const p=positionOnRoute(civ,r),f=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/(len*len))
   const reverse=r.from===b.id
   const along=length*f+Math.sin(2*pi*f)*(length-len)/(2*pi)
   let lo=0,hi=axis.length-1
   while(hi-lo>1){let mid=(hi+lo)>>1;if(axis[mid].length<along)lo=mid;else hi=mid}
   const prev=axis[lo],next=axis[hi],u=clamp((along-prev.length)/(next.length-prev.length))
   const x=prev.x+(next.x-prev.x)*u,z=prev.z+(next.z-prev.z)*u
   const angle=prev.angle+u*Math.atan2(S(next.angle-prev.angle),C(next.angle-prev.angle))+(reverse?pi:0)
   const y=geo.height(x,z)+.112
   cart.position.set(x,y,z);cart.rotation.y=angle;load.count=Math.ceil(r.cargo/4)
   actor.x=x;actor.z=z;actor.y=y;actor.angle=angle
   actor.activity='Taking '+r.cargo+' '+r.resource+' to '+civ.cities[r.to].name
   actor.energy=95-r.age/r.duration*28
   legs.count=0
   for(let j of [-1,1])for(let k of [-1,1]){
     const stride=.399*S(t*6.38)*j*k
     add(legs,k*.221,.425,1.554+j*.493-.363*stride,.151,.838,.173,oak,0,0,stride)
   }
   legs.instanceMatrix.needsUpdate=true;legs.instanceColor.needsUpdate=true
 }
 return {actor,update}
}



export function civilview(world,geo,civ){
 const root=group(world),actors=[],towns=new Map(),roads=new Map(),boats=new Map()
 const seaRoutes=civ.routes.filter(r=>r.type==='ship')
 const close=new Set()
 let disposed=false
 function update(t,hour,x,z){
   if(disposed)return
   actors.length=0;close.clear()
   const nearby=civ.nearby?civ.nearby(x,z):civ.cities
   if(nearby)for(const c of nearby){
     const d=Math.hypot(x-c.x,z-c.z)
     if(d<=(towns.has(c.id)?405:370)){
       let entry=towns.get(c.id)
       if(!entry){
         const g=group(root)
         entry={g,city:civic(g,geo.height,c),quay:c.port?wharf(g,c,geo.height):null}
         towns.set(c.id,entry)
       }
       entry.city.update(t,hour);entry.quay?.(t,hour)
       if(d<160)actors.push(...entry.city.actors)
     }
     if(d<=415)for(const id of c.links){
       const r=civ.routes[id]
       if(r.type!=='road'||close.has(id))continue
       close.add(id)
       let entry=roads.get(id)
       if(!entry){
         const g=group(root)
         entry={g,...road(g,geo,civ,r)}
         roads.set(id,entry)
       }
       entry.update(t)
       if(Math.hypot(entry.actor.x-x,entry.actor.z-z)<165)actors.push(entry.actor)
     }
   }
   for(const [id,entry] of towns){
     const c=civ.cities[id]
     if(Math.hypot(x-c.x,z-c.z)>405){releaseGroup(entry.g);towns.delete(id)}
   }
   for(const [id,entry] of roads)if(!close.has(id)){releaseGroup(entry.g);roads.delete(id)}
   // Sea lanes span thousands of kilometres. Only instantiate a passing
   // ship when that part of the lane is visible and clear of headlands.
   for(const r of seaRoutes){
     const f=r.age/r.duration*(r.waypoints.length+1),n=Math.floor(f)
     const a=civ.cities[r.from],b=civ.cities[r.to]
     const u=n?r.waypoints[n-1][0]:a.x,v=n?r.waypoints[n-1][1]:a.z
     const U=n<r.waypoints.length?r.waypoints[n][0]:b.x,V=n<r.waypoints.length?r.waypoints[n][1]:b.z
     const dx=wrap(U-u),dz=V-v,px=wrap(u+dx*(f-n)),pz=v+dz*(f-n)
     let entry=boats.get(r.id)
     if(Math.abs(px-x)>175||Math.abs(pz-z)>175||geo.height(px,pz)>-1.85){
       if(entry){releaseGroup(entry);boats.delete(r.id)}
       continue
     }
     if(!entry){entry=vessel(root,r.id);boats.set(r.id,entry)}
     const pos=positionOnRoute(civ,r)
     entry.position.set(pos.x,.12*S(t*1.32+r.id),pos.z)
     entry.rotation.set(.033*S(.731*t),Math.atan2(dx,dz),.047*C(t*1.117),'YXZ')
   }
 }
 function dispose(){
   if(disposed)return
   disposed=true;releaseGroup(root);actors.length=0
   towns.clear();roads.clear();boats.clear();close.clear()
 }
 return {update,actors,dispose}
}

