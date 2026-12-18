import {limits} from './gearbox.mjs'
import {map,fresh} from './whiteout.mjs'
import {dist,clamp} from './world.mjs'
const {sin,cos,hypot,abs,PI}=Math
export const obstacles=[[32,2.5,1.1,3.2],[-34,-2.5,1,3],[-2.7,-25,3.2,1],[2.4,18,3,1],[59.5,29,3,1],[-64,34,3,1],[20,54,1.2,3]]
export const humps=[[21,0,1.5,7],[46,0,1.6,7],[-19,0,1.8,7],[0,14,7,1.8],[0,-18,7,1.6],[-62,20,7,1.8],[62,15,7,1.6],[41,56,1.6,7]]
export const ice=[[39,0,10,6],[-45,0,11,6],[0,41,6,10],[-62,38,6,9],[62,43,6,12]]
export const freight={wood:'Firewood',fuel:'Fuel cans',food:'Rations',med:'Medicine',ammo:'Supplies'}
export function dispatch(){
 const s=fresh()
 Object.assign(s,{delivery:true,ride:true,lights:true,gate:false,straps:false,cash:0,done:0,from:0,to:3,loaded:false,health:100,secured:false,shock:0,tip:0,lean:0,sway:0,bob:0,integrity:100,tires:false,shocks:false})
 Object.assign(s.car,{x:0,z:0,vx:0,vz:0,reverse:false,signed:0,steer:0})
 s.p.x=s.p.z=0
 return s
}
export const stop=s=>s.sites[s.loaded?s.to:s.from]
export const price=s=>Math.round(44+dist(s.sites[s.from],s.sites[s.to])*.85)
export const item=s=>s.sites[s.from].item
export const atDock=s=>dist(stop(s),s.car)<5.5
export function handle(s,k){
 const v=s.car
 if(k==='l'){s.lights=!s.lights;return s.lights?'Driving lights on':'Lights off'}
 if(k==='rescue'){
  const b=s.sites[s.from]
  Object.assign(v,{x:b.x,z:b.z,a:PI/2,v:0,vx:0,vz:0,reverse:false,signed:0,steer:0,braking:true,ice:false,wheel:[0,0,0,0]})
  Object.assign(s.p,{x:v.x,z:v.z,a:v.a})
  for(const key of ['tip','lean','sway','bob'])s[key]=s[key+'Rate']=0
  s.shock=0
  s.health=100;s.cash=Math.max(0,s.cash-15);return 'Returned to dispatch · truck repaired'
 }
 if(v.v>.5)return 'Brake to a stop first'
 if(k==='g'){s.gate=!s.gate;return s.gate?'Tailgate open':'Tailgate shut'}
 if(k==='t'){
  if(!s.loaded)return 'Load a shipment first'
  s.secured=!s.secured;return s.secured?'Cargo secured':'Straps released'
 }
 if(k==='e'){
  if(!atDock(s))return 'Park in the marked loading zone'
  if(!s.gate)return 'G · Lower the tailgate'
  if(s.secured)return 'T · Release cargo straps'
  if(!s.loaded){
   s.loaded=true;s.integrity=100;s.start=s.t
   return 'Loaded · T to secure, G to close'
  }
  const earned=Math.round(price(s)*(.3+.007*s.integrity))+(s.t-s.start<45?15:0)
  s.cash+=earned;s.done++;s.loaded=false;s.from=s.to
  const route=[3,5,4,1,2,0]
  s.to=route[s.done%route.length]
  return 'Delivered to '+s.sites[s.from].who+' · +$'+earned
 }
}
function contact(x,z,a){
 for(const l of [-1.39,0,1.39]){
  const u=x+sin(a)*l,w=z+cos(a)*l
  if(map.solid(u,w,1.02)||obstacles.some(([a,b,c,d])=>abs(u-a)<c/2+1&&abs(w-b)<d/2+1))return true
 }
 return false
}
export function spring(s,k,target,dt,stiff=70,damp=8){
 const v=k+'Rate'
 s[v]=(s[v]||0)+(stiff*(target-s[k])-damp*(s[v]||0))*dt
 s[k]+=s[v]*dt
}
function height(x,z){
 let h=.012*sin(x*1.8+z)*cos(z*2.4)
 for(const [a,b,w,d] of humps)if(abs(x-a)<w/2&&abs(z-b)<d/2)h+=.21*cos(PI*(w<d?(x-a)/w:(z-b)/d))**2
 return h
}
export function drive(s,dt,k,effect=()=>{}){
 if(!(dt>0))return
 const n=Math.ceil(dt/.015)
 for(let i=0;i<n;i++)step(s,dt/n,k,effect)
}
function step(s,dt,k,effect){
 const v=s.car
 s.t+=dt;s.shock=Math.max(0,s.shock-dt)
 const steering=+!!(k.a||k.arrowleft)-!!(k.d||k.arrowright)
 const throttle=k.w||k.arrowup,down=k.s||k.arrowdown
 const power=s.ignition!==false&&!s.parking
 const forward=power&&throttle&&(!s.manual||s.gear>0)
 const back=power&&(s.manual?s.gear<0&&throttle:down||k.r)
 const slick=ice.some(([x,z,w,d])=>abs(v.x-x)<w/2&&abs(v.z-z)<d/2)
 const grip=slick?(s.tires?3.9:1.45):(s.tires?8:5.3)
 const speed=v.vx*sin(v.a)+v.vz*cos(v.a)
 const brake=k[' ']||s.parking||(s.manual&&down)||s.gate||s.health<=0||(forward&&back)||(back&&speed>.02)||(forward&&speed<-.02)
 const rev=!!back&&!brake
 v.steer=(v.steer||0)+(steering-(v.steer||0))*(1-Math.exp(-10*dt))
 // Signed bicycle steering: reversing swaps turn direction, stopped wheels only pivot.
 const yaw=clamp(speed*Math.tan(v.steer*.57)/2.896,-2.24,2.24)
 const angle=v.a+dt*yaw*(slick?(s.tires?.94:.78):1)
 if(!contact(v.x,v.z,angle))v.a=angle
 const f=sin(v.a),g=cos(v.a),oldX=v.vx,oldZ=v.vz
 let u=oldX*f+oldZ*g,side=(oldX*g-oldZ*f)*Math.exp(-grip*dt)
 const target=brake?0:rev?-5:forward?(s.manual?limits[s.gear]:k.shift?19:13)*(1-.58*abs(v.steer)):0
 const rate=s.parking?16:brake?23:rev?7:forward?(s.loaded?7.6:10)*(s.manual?1.18-s.gear*.13:1):s.manual&&!s.gear?1.3:5
 u+=clamp(target-u,-dt*rate,dt*rate)
 if(brake)side*=Math.exp(-7*dt)
 v.vx=f*u+g*side;v.vz=g*u-f*side
 const x=v.x+v.vx*dt,z=v.z+v.vz*dt
 if(contact(x,z,v.a)){
  if(v.v>3&&s.shock<=0){
   s.health=Math.max(0,s.health-Math.ceil(v.v*1.5))
   if(s.loaded)s.integrity=Math.max(0,s.integrity-Math.ceil(v.v*(s.secured?.54:2.5)))
   s.shock=.48;s.tipRate=-u*.19;s.swayRate=side*.25
   effect('Impact · truck '+s.health+'%')
  }
  // Keep tangent travel on glancing contact so drivers can clear a wall.
  if(abs(v.vx)>.05&&!contact(x,v.z,v.a)){v.x=x;v.vz*=-.19}
  else if(abs(v.vz)>.05&&!contact(v.x,z,v.a)){v.z=z;v.vx*=-.19}
  else {v.vx*=-.19;v.vz*=-.19}
 }else{v.x=x;v.z=z}
 v.v=hypot(v.vx,v.vz);v.signed=v.vx*f+v.vz*g;v.braking=!!brake;v.reverse=rev||v.signed<-.25;v.ice=slick
 const acc=clamp(((v.vx-oldX)*f+(v.vz-oldZ)*g)/dt,-25,25)
 const lat=clamp(((v.vx-oldX)*g-(v.vz-oldZ)*f)/dt,-24,24)
 const y=v.wheel=[]
 for(const l of [-1.463,1.433])for(const j of [-.88,.88])y.push(height(v.x+f*l+g*j,v.z+g*l-f*j))
 const [a,b,c,d]=y,D=s.shocks?16:8
 spring(s,'bob',(a+b+c+d)*.25-(s.loaded?.045:0),dt,165,D)
 spring(s,'tip',(a+b-c-d)/5.8-acc*.004,dt,100,D)
 spring(s,'lean',(b+d-a-c)/3.52+lat*.0055,dt,110,D)
 spring(s,'sway',-lat*(s.secured?.0008:.006),dt,68,s.secured?15:5)
 if(s.loaded&&Math.max(...y)>.08&&v.v>10)s.integrity=Math.max(0,s.integrity-dt*(s.shocks?4:16)*(s.secured?.25:1))
 Object.assign(s.p,{x:v.x,z:v.z,a:v.a})
}
