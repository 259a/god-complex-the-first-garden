import * as T from 'three'
import {clamp} from './world.mjs'

// A timed convoy uses two outer passages and one deeper channel.
// Distances are measured on the splines rather than between waypoints.
export const LEG=304
const sequence=[2,0,1]
export const port=(ship,j)=>j%3===0?ship:j%3===1?sequence[ship]:sequence[sequence[ship]]
const smooth=u=>(u=clamp(u),u*u*(3-2*u))
const pi=Math.PI
export function lanes(){
 const routes=[
  [[-57,42.8],[-57,59],[-75,72],[-117,77],[-138,92],[-128,111],[-94,119],[-51,107],[-10,95],[0,82],[0,65.8]],
  [[54,42.8],[54,60],[65,83],[71,114],[46,131],[4,137],[-45,133],[-73,113],[-66,78],[-57,59],[-57,42.8]],
  [[0,65.8],[0,81],[12,94],[52,106],[102,117],[135,106],[138,87],[111,73],[75,70],[54,58],[54,42.8]]
 ].map(points=>{
   const curve=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)))
   curve.arcLengthDivisions=750
   return curve
 })
 const dir=new T.Vector3(),pos=new T.Vector3()
 const fleet=Array.from({length:3},()=>({}))
 function plot(time){
   const leg=Math.floor(time/LEG),q=time%LEG
   const duration=LEG-9,sec=Math.max(0,q-9),ramp=6
   // Six-second acceleration and braking ramps at the moorings.
   const distance=sec<ramp?.5*sec*sec/ramp:sec>duration-ramp?duration-ramp-.5*(duration-sec)**2/ramp:sec-ramp*.5
   const u=clamp(distance/(duration-ramp))
   for(let i=0;i<3;i++){
     const curve=routes[port(i,leg)],b=fleet[i]
     curve.getPointAt(u,pos)
     curve.getTangentAt(u,dir)
     b.x=pos.x;b.z=pos.z;b.angle=q<9?pi*(1-smooth((q-2)/6)):Math.atan2(dir.x,dir.z)
     b.speed=clamp(Math.min(sec,duration-sec)/ramp)
   }
   // Keep a beam and a half between hulls if two passages approach.
   for(let i=0;i<2;i++)for(let j=i+1;j<3;j++){
     const a=fleet[i],b=fleet[j],dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)
     if(d<14){
       const margin=(14-d)*.5,ux=d?dx/d:1,uz=d?dz/d:0
       a.x-=ux*margin;a.z-=uz*margin;b.x+=ux*margin;b.z+=uz*margin
     }
   }
   return fleet
 }
 return plot
}

// Berths flank the shipping lane. Each skiff arcs away from the quay,
// drifts while fishing, then turns to trace the same path in reverse.
export function skiff(m,i,k,q,fleet){
 const side=k?1:-1,u=smooth(Math.min(q/10,(43-q)/10))
 const range=i===2?3.52:10.8
 let x=m.x+side*(5.85+5.1*u+.63*Math.sin(pi*u)),z=m.z+11.57+range*u
 const tangent=Math.atan2(5.1+.63*pi*Math.cos(pi*u),range)
 const angle=side*(tangent+pi*smooth((q-30)/3)+pi*smooth((q-43)/5))
 for(const ship of fleet){
   // Skiffs yield laterally to traffic, with space for the oars.
   const dx=x-ship.x,dz=z-ship.z,d=Math.hypot(dx,dz)
   if(d<9.25)x+=side*(9.25-d)*1.23
 }
 return {x,z,angle,u}
}
