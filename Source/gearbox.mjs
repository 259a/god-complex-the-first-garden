import {clamp} from './world.mjs'
export const limits=[0,5.5,10,14,19]
export function gear(s){
 const v=s.car
 if(s.manual)return s.gear
 if(v.reverse)return -1
 return v.v>14?4:v.v>9?3:v.v>4.8?2:1
}
export function rpm(s){
 if(s.ignition===false)return 0
 const g=gear(s)
 return Math.round(800+Math.min(1,s.car.v/(g===-1?5:g===0?Infinity:limits[g]))*4250)
}
export function setup(s){
 s.ignition??=true;s.manual??=false;s.gear??=1
 s.parking??=false;s.hazards??=false;s.fan??=false
}
export function operate(s,k){
 const v=s.car
 if(k==='h'){s.parking=!s.parking;return s.parking?'Handbrake set · H to release':'Handbrake released'}
 if(k==='i'){
  if(v.v>.25&&s.ignition)return 'Stop before switching off'
  s.ignition=!s.ignition;return s.ignition?'Engine running':'Engine off · I to start'
 }
 if(k==='u'){
  s.gear=gear(s);s.manual=!s.manual
  return s.manual?'Manual · [ down / ] up · W throttle':'Automatic transmission'
 }
 if(k==='['||k===']'){
  const g=gear(s),next=clamp(g+(k===']'?1:-1),-1,4)
  if(v.v>.32&&(next<0||v.signed<-.25&&next>0))return 'Stop before changing direction'
  if(next>0&&v.v>limits[next]+.7)return 'Slow down to downshift'
  s.manual=true;s.gear=next
  return next===-1?'Reverse · W to back up':!next?'Neutral · ] to select first':'Manual · gear '+next
 }
 if(k==='j'){s.hazards=!s.hazards;return 'Hazards '+(s.hazards?'on':'off')}
 if(k==='y'){s.fan=!s.fan;return s.fan?'Defroster on':'Defroster off'}
 if(k==='n')return 'Horn'
}

