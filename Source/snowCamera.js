import * as T from 'three'
import {map} from './whiteout.mjs'
import {clamp} from './world.mjs'
const {sin,cos,exp,PI,atan2}=Math
export function followTruck(world,s){
 const cam=new T.PerspectiveCamera(58,1,.08,600)
 let bearing=s.car.a,reach=8,wasRear=false,started=false
 const shapes=[...map.blocks,...s.sites.map(b=>({x:b.x,z:b.z-10,w:9,d:6,h:12})),...map.cars.map(a=>({x:a.x,z:a.z,w:a.a?4.6:2,d:a.a?2:4.6,h:2.5}))]
 // Clip the spring arm to expanded building bounds, including both corners of the near plane.
 function clearance(x,z,dx,dz,dy,far){
  const ix=1/(dx||1e-8),iz=1/(dz||1e-8)
  for(const b of shapes){
   const u=b.x-x,v=b.z-z,w=b.w/2+.32,d=b.d/2+.32
   if(Math.abs(u)>w+far||Math.abs(v)>d+far)continue
   const a=(u-w)*ix,c=(u+w)*ix,e=(v-d)*iz,f=(v+d)*iz
   const near=Math.max(Math.min(a,c),Math.min(e,f),0),end=Math.min(Math.max(a,c),Math.max(e,f))
   if(near<end&&near<far&&1.45+near*dy<b.h+.25)far=Math.max(0,near-.12)
  }
  return far
 }
 const tracks=new T.InstancedMesh(new T.PlaneGeometry(.32,.6).rotateX(-PI/2),new T.MeshBasicMaterial({color:0x192f42,transparent:true,opacity:.25,depthWrite:false}),240)
 const dust=new T.InstancedMesh(new T.IcosahedronGeometry(.07),new T.MeshBasicMaterial({color:0xe0f8ff}),100)
 for(const o of [tracks,dust]){o.count=0;o.frustumCulled=false;world.add(o)}
 const o=new T.Object3D(),flakes=[]
 let i=0,px=s.car.x,pz=s.car.z
 function spray(dt,v){
  if(dt<=0)return
  const f=sin(v.a),g=cos(v.a),distance=Math.hypot(px-v.x,pz-v.z)
  if(distance>10){px=v.x;pz=v.z}
  else if(distance>.34){
   const n=Math.ceil(distance/.45)
   for(let j=1;j<=n;j++)for(const k of [-1,1]){
    o.position.set(px+(v.x-px)*j/n+g*k*.88-f*1.46,.079,pz+(v.z-pz)*j/n-f*k*.88-g*1.46)
    o.rotation.y=v.a;o.scale.setScalar(1);o.updateMatrix()
    tracks.setMatrixAt(i++%240,o.matrix);tracks.count=Math.min(240,i);tracks.instanceMatrix.needsUpdate=true
    if(v.v>3&&flakes.length<98)flakes.push({x:o.position.x,z:o.position.z,l:0,k:k*Math.random(),lift:Math.random()*1.8})
   }
   px=v.x;pz=v.z
  }
  dust.count=0
  for(let n=flakes.length-1;n>=0;n--){
   const q=flakes[n];q.l+=dt
   if(q.l>.42){flakes.splice(n,1);continue}
   o.position.set(q.x+g*q.k*q.l,.22+q.l*(q.lift-4*q.l),q.z-f*q.k*q.l)
   o.scale.setScalar(1-q.l*2);o.updateMatrix();dust.setMatrixAt(dust.count++,o.matrix)
  }
  dust.instanceMatrix.needsUpdate=true
 }
 function update(dt,c,zoom){
  const v=s.car,back=c.back,hood=c.hood&&!back
  const desired=v.a+(back?PI:0)+c.orbit
  const error=atan2(sin(desired-bearing),cos(desired-bearing))
  const snap=!started||wasRear!==back||hood||c.title
  bearing+=error*(snap?1:1-exp(-dt*(c.drag?26:10)))
  wasRear=back;started=true
  const f=sin(bearing),g=cos(bearing)
  const slope=c.pitch+.018*Math.min(1,v.v/15)
  const limit=clearance(v.x,v.z,-f,-g,slope,zoom)
  reach=snap||limit<reach?limit:reach+(limit-reach)*(1-exp(-dt*5))
  const shake=.08*s.shock*sin(s.t*58)
  if(hood){
   cam.position.set(v.x+.99*sin(v.a),1.79+s.bob-s.tip+shake,v.z+.99*cos(v.a))
   cam.lookAt(cam.position.x+f*12,cam.position.y-1.55-s.tip*6,cam.position.z+g*12)
   cam.rotateZ(s.lean*.5)
  }else{
   const h=1.45+zoom*slope+Math.max(0,3.6-reach)*.5
   cam.position.set(v.x-f*reach,h+shake+.18*s.bob,v.z-g*reach)
   const lead=Math.min(3.9,reach*.51)
   cam.lookAt(v.x+f*lead,1.13,v.z+g*lead)
  }
  cam.aspect=innerWidth/innerHeight
  cam.fov=clamp((hood?69:57)+v.v*.33+Math.max(0,1.45-cam.aspect)*16,54,88)
  cam.updateProjectionMatrix();spray(dt,v)
  return cam
 }
 return update
}
