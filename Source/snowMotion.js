import * as T from 'three'
import {relative,dockPoint,transfer,toggleSeat} from './porter.mjs'
import {clamp} from './world.mjs'
const {sin,cos,atan2,hypot,PI}=Math
const point=(p,y)=>new T.Vector3(p.x,y,p.z)
const ease=(v,a,b)=>{const f=clamp((v-a)/(b-a));return f*f*(3-2*f)}
export function beginMotion(s,key){
 const next=structuredClone(s)
 const seat=key==='f',text=seat?toggleSeat(next):transfer(next)
 if(next.ride===s.ride&&next.carry===s.carry)return {text}
 const entering=!s.ride,v=s.car,side=next.doorSide
 const m={next,seat,side,text,time:0,duration:seat?1.78:1.04,swing:0}
 if(seat){
  const outside=entering?s.p:next.p
  m.entering=entering;m.outside=outside;m.pitch=entering?s.pitch:next.pitch
  const end=relative(v,side*1.92,-.84)
  const delta=hypot(outside.x-end.x,outside.z-end.z)
  const local=(outside.z-v.z)*cos(v.a)+(outside.x-v.x)*sin(v.a)
  const way=relative(v,side*1.9,local>0?2.94:-3.14)
  const path=[point(end,1.62)]
  if(Math.abs(local)>2.45)path.push(point(way,1.63))
  path.push(point(outside,1.64))
  m.path=new T.CatmullRomCurve3(path)
  m.extra=delta<.15?0:m.path.getLength()/4.9
  m.duration+=m.extra
 }else{
  m.pick=!s.carry;m.bedPick=m.pick&&s.loaded;m.groundPick=m.pick&&!s.loaded
  m.bed=s.loaded!==s.carry
  const index=m.pick?s.bed-1:s.bed
  const site=dockPoint(s)
  m.target=m.bed?point(relative(v,index===0?-.36:.36,-1.34),.88+s.bob):point(site,.08)
  if(!m.bed&&((m.pick&&s.bed===0)||(!m.pick&&s.handed===0)))m.target.x+=.84
  m.scale=m.bed?.78:.84
 }
 return m
}
export function progress(m,dt){
 m.time=Math.min(m.duration,m.time+dt)
 if(m.seat){
  m.u=(m.entering?m.duration-m.time:m.time)/1.78
  m.swing=1.27*ease(m.u,.05,.32)*(1-ease(m.u,.66,.92))
 }else m.u=m.time/m.duration
 return m.time>=m.duration
}
function aim(cam,angle,pitch){
 cam.rotation.set(-pitch,angle+PI,0,'YXZ')
}
export function climb(cam,s,m,look,tilt){
 const v=s.car,k=m.side,u=m.u
 const origin=point(relative(v,.34,.09),1.67+s.bob)
 const end=m.path.points[0],walk=ease(u,1,1+Math.max(.001,m.extra)/1.78)
 const door=point(relative(v,k*(.79+.8*sin(m.swing)),.76-.8*cos(m.swing)),1.115)
 const step=ease(u,.26,.65)
 cam.position.copy(origin).lerp(end,step)
 cam.position.y-=.31*sin(step*PI)+.08*sin(ease(u,.63,.85)*PI)
 if(u>1)cam.position.copy(m.path.getPointAt(walk))
 const dx=door.x-cam.position.x,dz=door.z-cam.position.z
 const a=atan2(dx,dz),b=atan2(cam.position.y-door.y,Math.max(.65,hypot(dx,dz)))
 const start=v.a+look,finish=m.outside.a
 const turn=ease(u,0,.24),out=ease(u,.78,1+m.extra/1.78)
 const ang=start+turn*atan2(sin(a-start),cos(a-start))
 aim(cam,ang+out*atan2(sin(finish-ang),cos(finish-ang)),(.122+tilt)*(1-turn)+b*turn*(1-out)+m.pitch*out)
 return door
}
export function bend(cam,s,m){
 const u=m.u,p=s.p,d=m.target,dx=d.x-p.x,dz=d.z-p.z
 const bow=ease(u,0,.31)*(1-ease(u,.69,1))
 const reach=Math.max(0,hypot(dx,dz)-1.04)
 const a=atan2(dx,dz)
 cam.position.set(p.x+reach*sin(a)*bow,1.64-(m.bed?.16:.53)*bow,p.z+reach*cos(a)*bow)
 const targetPitch=atan2(cam.position.y-d.y-.22,Math.max(.18,hypot(d.x-cam.position.x,d.z-cam.position.z)))
 aim(cam,p.a+bow*atan2(sin(a-p.a),cos(a-p.a)),s.pitch+(targetPitch-s.pitch)*bow)
}

