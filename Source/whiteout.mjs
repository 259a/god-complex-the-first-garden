import {city} from './frostCity.mjs'
import {clamp,dist} from './world.mjs'
export const places=[
 ['Ember Lodge','lodge',0,0,'wood','Mara'],
 ['Union Market','market',-62,0,'food','Sol'],
 ['North Clinic','clinic',0,-62,'med','Bea'],
 ['Pine Fuel','station',62,0,'fuel','Ivo'],
 ['Saw Creek','mill',-62,56,'wood','Ruth'],
 ['Relay 9','radio',62,56,'ammo','Ash']]
export const jobs=['Guard','Builder','Medic','Grower','Scout']
export const works=[
 ['Wall',5,'Absorbs 90 damage. Buy again to repair.'],
 ['Stove',4,'Doubles the warm radius and cuts fuel use.'],
 ['Glasshouse',6,'Restores the wheat plot south of camp.'],
 ['Radio',8,'Needs a relay coil. Call rescue after night five.']]
export const home={x:0,z:0}
export const plot={x:-18,z:28}
export function fresh(){
 const sites=places.map(([name,kind,x,z,item,who],i)=>({name,kind,x,z,item,who,stock:1,joined:false}))
 return {t:0,p:{x:0,z:4,a:Math.PI},car:{x:6,z:1.5,a:Math.PI/2,v:0},ride:false,hp:100,heat:100,food:5,wood:3,med:1,ammo:12,fuel:14,base:100,wall:0,sites,
 crew:[],dead:[],wave:0,next:90,serial:0,kills:0,hit:0,shot:0,rations:0,end:'',dest:0}
}
export function clock(s){
 const t=s.t-90,n=Math.floor(t/100)+1,part=t%100
 return {day:t<0?Math.floor(s.t/30)-3:part<36?n:n+1,night:t>=0&&part<36,left:Math.ceil(t<0?-t:part<36?36-part:100-part),dawns:t<0?0:Math.floor((t+64)/100),storm:t>=0&&(part<36||part>84)}
}
export const map=city(places.map(([,kind,x,z])=>({kind,x,z})))
export const blocked=(s,x,z,r)=>map.solid(x,z,r)
export function room(p,s){return s.sites.find(b=>Math.abs(b.x-p.x)<5.15&&Math.abs(b.z-10-p.z)<4)}
function move(s,o,dx,dz,r){
 if(!blocked(s,o.x+dx,o.z,r))o.x+=dx
 if(!blocked(s,o.x,o.z+dz,r))o.z+=dz
}
function chase(s,o,target,d){
 const way=map.route(o,target)
 const dx=way.x-o.x,dz=way.z-o.z
 o.a=Math.atan2(dx,dz)
 d=Math.min(d,Math.hypot(dx,dz))
 move(s,o,Math.sin(o.a)*d,Math.cos(o.a)*d)
}
function wheeled(s,v,dt,dx,dz,brake,notify){
 const intent=(dx||dz)&&s.fuel>0&&!brake
 const diff=Math.atan2(dx,dz)-v.a
 const steer=intent?clamp(Math.atan2(Math.sin(diff),Math.cos(diff)),-1,1):0
 const hits=(x,z,a)=>[-1.32,0,1.32].some(l=>map.solid(x+Math.sin(a)*l,z+Math.cos(a)*l,1.03))
 const yaw=v.a+steer*dt*(3.75-.096*v.v)
 if(!hits(v.x,v.z,yaw))v.a=yaw
 const target=intent?17-9*Math.abs(steer):0
 const grip=brake?10:intent?2.5:4
 v.vx=((v.vx||0)-Math.sin(v.a)*target)*Math.exp(-grip*dt)+Math.sin(v.a)*target
 v.vz=((v.vz||0)-Math.cos(v.a)*target)*Math.exp(-grip*dt)+Math.cos(v.a)*target
 v.v=Math.hypot(v.vx,v.vz);v.steer=steer
 const x=v.x+dt*v.vx,z=v.z+dt*v.vz
 if(hits(x,z,v.a)){
  if(v.v>9){s.hp-=4;s.hit=.24;notify('Impact · slow down with Space')}
  v.v=v.vx=v.vz=0
 }else{v.x=x;v.z=z}
}
export function interaction(s){
 const building=room(s.p,s)
 if(building)return [building.inside?'':'loot',building.inside?'Cleared · exit south':'Search inside '+building.name,building]
 const b=s.sites.find(v=>dist(v,s.p)<4.5)
 if(b?.stock)return ['search','Search '+b.name+' · '+b.item,b]
 if(b&&!b.joined&&b!==s.sites[0])return ['invite','Recruit '+b.who+' · 1 food',b]
 if(s.glasshouse&&dist(plot,s.p)<8)return ['crop','Work wheat plot']
 if(dist(home,s.p)<9)return ['camp','Manage shelter']
 return ['',b?'Empty until dawn':'Follow the route or press M for the map']
}
export function build(s,i){
 const [name,cost]=works[i],key=name.toLowerCase()
 if(key==='wall'?s.wall>=90:s[key])return 'Already built'
 if(i===3&&!s.coil)return 'Search Relay 9 for a coil'
 if(s.wood<cost)return 'Need '+(cost-s.wood)+' more wood'
 s.wood-=cost;s[key]=i===0?90:true
 return name+' ready'
}
export function act(s,key){
 if(key==='f'){
  if(s.ride){s.ride=false;s.car.v=s.car.vx=s.car.vz=0;return 'On foot'}
  if(dist(s.p,s.car)>4||!map.clear(s.p,s.car))return 'Move closer to the pickup'
  s.ride=true;return 'WASD to drive · Space to brake'
 }
 if(key==='h'&&s.med&&s.hp<100){s.med--;s.hp=Math.min(100,s.hp+42);return 'Bandaged'}
 if(key==='e'){
  const [op,label,b]=interaction(s)
  if(op==='loot'){
   b.inside=true;s.wood+=4;s.med++;s.food+=3;s.ammo+=8
   return 'Indoor cache · +4 wood, +1 med, +3 food, +8 ammo'
  }
  if(op==='search'){
   b.stock=0
   const supply={wood:8,food:10,med:4,fuel:24,ammo:32}[b.item]
   s[b.item]+=supply;s.wood+=2;s.food++;s.ammo+=4
   if(b.kind==='radio')s.coil=true
   return '+'+supply+' '+b.item+' · spare supplies'+(b.kind==='radio'?' · relay coil':'')+(!b.joined&&b!==s.sites[0]?' · E to recruit':'')
  }
  if(op==='invite'){
   if(!s.food)return 'Need one ration'
   s.food--;b.joined=true
   s.crew.push({name:b.who,x:b.x+2,z:b.z,job:0,cycle:0,fire:0,a:0})
   s.dest=0;return b.who+' joined · escorting home'
  }
  return label
 }
}
function closest(s,p,r){
 let best
 for(const a of s.dead){const d=dist(p,a);if(d<r&&a.hp>0&&map.clear(p,a)){r=d;best=a}}
 return best
}
export function step(s,dt,k,notify,fx,work){
 if(s.end)return
 const before=clock(s);s.t+=dt
 const c=clock(s),p=s.p,v=s.car
 const dx=+!!k.d-!!k.a,dz=+!!k.s-!!k.w,h=Math.hypot(dx,dz)
 const warm=dist(home,p)<(s.stove?19:10)||!!room(p,s)
 s.heat=clamp(s.heat+dt*(warm&&s.fuel>0?8:s.ride&&s.fuel>0?2:c.storm?-2.1:-.56),0,100)
 if(!s.heat)s.hp-=dt*3
 s.fuel=Math.max(0,s.fuel-dt*((s.stove?.018:.038)+(s.ride?.10:0)))
 if(s.ride){
  wheeled(s,v,dt,dx,dz,k[' '],notify)
  p.x=v.x;p.z=v.z;p.a=v.a
 }else if(h){
  const r=dt*(k.shift?8:5)/h
  p.a=Math.atan2(dx,dz);move(s,p,dx*r,dz*r)
 }
 s.hit-=dt;s.shot-=dt
 if(!s.ride&&(k[' ']||k.fire)&&s.shot<=0){
  const a=closest(s,p,s.ammo?21:3.2)
  if(a){
   const gun=dist(p,a)>3
   if(gun)s.ammo--
   p.a=Math.atan2(a.x-p.x,a.z-p.z);a.hp-=gun?3:2;s.shot=gun?.31:.46;fx(p,a,gun)
  }
 }
 if(c.dawns>before.dawns){
  for(const b of s.sites){b.stock=1;b.inside=false}
  const need=1+s.crew.length
  s.food-=need
  if(s.food<0){s.hp+=s.food*7;s.food=0}
  else s.hp=Math.min(100,s.hp+9)
  s.base=Math.min(100,s.base+8)
  notify('Dawn · stores restocked · '+need+' rations needed')
 }
 if(c.night&&s.t>=s.next){
  const id=++s.serial,ang=id*2.4,r=24
  const kind=id%7===0?'brute':id%3===0?'runner':'walker'
  const a={x:Math.sin(ang)*r,z:Math.cos(ang)*r,kind,id,hp:kind==='brute'?8:3,cd:0,a:0}
  if(map.solid(a.x,a.z))Object.assign(a,map.free(a))
  s.dead.push(a);s.next=s.t+Math.max(1.1,4.2-c.day*.49)
  if(s.wave!==c.day){s.wave=c.day;notify('Night '+c.day+' · the dead are coming')}
 }
 for(const [i,u] of s.crew.entries()){
  u.cycle+=dt;u.fire-=dt
  const goal=u.job===3&&s.glasshouse?plot:{x:6*Math.sin(i*2+s.t*.23),z:5*Math.cos(i*2+s.t*.23)}
  const d=dist(goal,u);u.a=Math.atan2(goal.x-u.x,goal.z-u.z);u.speed=d>1?4:0
  if(u.speed)chase(s,u,goal,dt*4)
  if(d>14)continue
  if(u.job===0&&u.fire<=0){const a=closest(s,u,16);if(a){a.hp-=2;u.fire=1.55;fx(u,a,true)}}
  if(u.cycle>=12){
   u.cycle=0
   if(u.job===1){s.wood++;s.base=Math.min(100,s.base+8);if(s.wall)s.wall=Math.min(90,s.wall+7)}
   if(u.job===2)s.hp=Math.min(100,s.hp+10)
   if(u.job===3){if(s.glasshouse)work();else s.food++}
   if(u.job===4){s.fuel+=1;s.ammo+=3}
  }
 }
 for(const a of s.dead){
  if(a.hp<=0)continue
  const target=dist(a,p)<9&&map.clear(a,p)?p:home,d=dist(a,target)
  a.cd-=dt;a.a=Math.atan2(target.x-a.x,target.z-a.z)
  const speed=(a.kind==='runner'?4:a.kind==='brute'?1.5:2.1)*dt
  if(s.ride&&v.v>7&&dist(a,p)<2.3){a.hp=0;v.vx*=.75;v.vz*=.75;continue}
  for(const b of s.dead)if(b!==a){
   const dx=a.x-b.x,dz=a.z-b.z,r=Math.hypot(dx,dz)
   if(r>.001&&r<1.1)move(s,a,dx*(1.1-r)*dt*4/r,dz*(1.1-r)*dt*4/r)
  }
  if(d>(target===p?1.55:s.wall?5:2)){
   chase(s,a,target,speed)
  }else if(a.cd<=0){
   const damage=a.kind==='brute'?13:6;a.cd=1.3
   if(target===p&&(!s.wall||dist(p,home)>5)){s.hp-=damage;s.hit=.3}
   else if(s.wall)s.wall=Math.max(0,s.wall-damage)
   else s.base-=damage
  }
 }
 s.dead=s.dead.filter(a=>{if(a.hp>0)return true;s.kills++;return false})
 if(s.hp<=0||s.base<=0)s.end=s.hp<=0?'You froze or fell in the snow':'The shelter fell'
 else if(c.dawns>=5&&s.radio&&s.crew.length>=2&&dist(home,p)<9&&!s.dead.length)s.end='Rescue arrived'
}

