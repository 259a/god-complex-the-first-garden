import {map} from './whiteout.mjs'
import {dist,clamp} from './world.mjs'
import {atDock,stop,handle,obstacles} from './dispatch.mjs'
const {sin,cos,abs,hypot,atan2}=Math
export function prepare(s){
 s.bed??=s.loaded?2:0;s.handed??=0;s.carry??=false
 s.wipers??=1;s.camera??=0;s.pitch??=.25
}
export function relative(v,lateral,length){
 return {x:v.x+cos(v.a)*lateral+sin(v.a)*length,z:v.z-sin(v.a)*lateral+cos(v.a)*length}
}
export const rear=s=>relative(s.car,0,-2.67)
export function dockPoint(s){
 const b=stop(s)
 return {x:b.x+(s.loaded?2.6:-3),z:b.z-(s.loaded?3.8:3)}
}
function free(s,x,z){
 const v=s.car,dx=x-v.x,dz=z-v.z
 if(abs(cos(v.a)*dx-sin(v.a)*dz)<1.32&&abs(sin(v.a)*dx+cos(v.a)*dz)<2.66)return false
 return !map.solid(x,z,.27)&&!obstacles.some(([a,b,w,h])=>abs(x-a)<w/2+.27&&abs(z-b)<h/2+.27)
}
export function clearance(s,side){
 for(let i=0;i<=8;i++){
  const a=i*1.27/8
  for(const l of [.45,.8,1.1]){
   const {x,z}=relative(s.car,side*(.79+l*sin(a)),.76-l*cos(a))
   if(map.solid(x,z,.14)||obstacles.some(([a,b,w,h])=>abs(x-a)<w/2+.14&&abs(z-b)<h/2+.14))return false
  }
 }
 return true
}
export function toggleSeat(s){
 const v=s.car,p=s.p
 if(s.ride){
  if(v.v>.42)return 'Brake before stepping out'
  for(const side of [1,-1])for(const dz of [-.74,-.94,.1]){
   const e=relative(v,side*1.9,dz)
   if(!clearance(s,side)||!free(s,e.x,e.z))continue
   s.doorSide=side;s.ride=false;v.v=v.signed=v.vx=v.vz=0;v.reverse=false;v.braking=true
   Object.assign(p,e);s.pitch=.32
   const b=objective(s)
   p.a=atan2(b.x-p.x,b.z-p.z)
   return 'On foot · WASD to move · Tab frees cursor'
  }
  return 'Doors blocked · move the truck'
 }
 if(s.carry)return 'Set the crate down at its marker first'
 if(dist(p,v)>4.75||!map.clear(p,v))return 'Move closer to the cab'
 const nearest=(p.x-v.x)*cos(v.a)-(p.z-v.z)*sin(v.a)<0?-1:1
 s.doorSide=[nearest,-nearest].find(k=>clearance(s,k))
 if(!s.doorSide)return 'Both doors blocked · B for roadside service'
 s.ride=true;Object.assign(p,{x:v.x,z:v.z,a:v.a})
 return 'Back at the wheel'
}
export function objective(s){
 if(s.ride)return stop(s)
 if(!atDock(s))return s.car
 if(s.loaded&&s.carry||!s.loaded&&!s.carry)return dockPoint(s)
 return rear(s)
}
export function task(s){
 const target=objective(s),d=dist(s.p,target)
 if(!s.carry&&s.loaded&&!s.handed&&dist(s.p,s.car)<4.75)return 'F · Enter truck'
 if(target===s.car)return d>3.6?'Return to the truck':'F · Enter truck'
 if(d>2.05)return (s.loaded===s.carry?(s.loaded?'Carry to '+stop(s).who:'Walk to supply crates'):'Walk to tailgate')+' · '+d.toFixed(1)+' m'
 if(s.loaded===s.carry)return s.loaded?'E · Hand over crate':'E · Pick up crate'
 if(!s.gate)return 'G · Lower the tailgate'
 if(s.secured)return 'T · Release straps'
 return s.carry?'E · Place in truck':'E · Lift crate from truck'
}
export function transfer(s){
 if(s.ride)return 'F · Park and step out to move freight'
 if(!atDock(s)||dist(s.p,objective(s))>2.05)return task(s)
 if(s.loaded===s.carry){
  if(!s.loaded){s.carry=true;return 'Carry the crate to the tailgate'}
  if(!s.gate||s.secured)return 'Open the gate and release the straps first'
  s.carry=false;s.handed++
  if(s.handed<2)return 'First crate received · collect the second'
  s.handed=0
  return handle(s,'e')
 }
 if(!s.gate||s.secured)return task(s)
 if(s.loaded){s.bed--;s.carry=true;return 'Take this to '+stop(s).who}
 s.bed++;s.carry=false
 return s.bed===2?handle(s,'e'):'One loaded · collect the second crate'
}
export function walk(s,k,dt){
 s.t+=dt
 const p=s.p
 p.a+=dt*2*(+!!k.arrowleft-!!k.arrowright)
 s.pitch=clamp(s.pitch+dt*(+!!k.arrowdown-!!k.arrowup),-.99,1.36)
 const f=+!!k.w-!!k.s,r=+!!k.d-!!k.a
 const speed=(s.carry?2.9:k.shift?6:3.8)*dt/Math.max(1,hypot(f,r))
 const x=p.x+(sin(p.a)*f-cos(p.a)*r)*speed,z=p.z+(cos(p.a)*f+sin(p.a)*r)*speed
 if(free(s,x,p.z))p.x=x
 if(free(s,p.x,z))p.z=z
}


