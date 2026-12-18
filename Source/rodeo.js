import * as T from 'three'
import {livestock} from './livestock.js'
import {random,clamp} from './world.mjs'

const {hypot,cos,sin,atan2,min,max,PI}=Math
const V=(...v)=>new T.Vector3(...v)
export function rodeo(scene,state,solid=()=>false){
 const root=new T.Group()
 root.name='West meadow'
 scene.add(root)
 const rand=random(66348),stock=livestock(root,()=>0,395,[{x:13,z:20,w:23,d:15.2}])
 const {actors}=stock
 const starts=[[12,6.8],[13,6.8],[4,16],[17,18],[0,12],[15,15],[7,22],[16,13],[2,27],[24,25],[28,23],[20,29],[30,12],[10,28]]
 const motion=actors.map((a,i)=>{
  const [x,z]=starts[i],record=state.rangeHerd?.[i]
  const home=Number.isFinite(record?.x+record?.z)&&!solid(record.x,record.z)
  a.x=home?record.x:x;a.z=home?record.z:z
  return {x,z,returning:!!record?.returning,tx:a.x,tz:a.z,vx:0,vz:0,wait:2+i*.5,rest:home?clamp(record.rest||0,0,36):0,angle:i*2.3}
 })
 state.rangeHerd=motion.map(()=>({}))
 state.catches??=0
 state.coins??=0
 const frames=stock.getState(),up=V(0,1,0),axis=V(),dummy=new T.Object3D()
 const rope=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,6),new T.MeshStandardMaterial({color:0xffc56b,roughness:1,emissive:0x5e3408}),90)
 rope.instanceMatrix.setUsage(T.DynamicDrawUsage)
 rope.count=0;rope.frustumCulled=false;root.add(rope)
 const target=new T.Mesh(new T.RingGeometry(.77,.829,48),new T.MeshBasicMaterial({color:0xffdc55,side:T.DoubleSide}))
 target.rotation.x=-PI/2;target.visible=false;root.add(target)
 root.traverse(o=>{o.userData.noCollision=true})
 let chosen=null,lead=null,flight=null,notice='',left=0
 function say(text){notice=text;left=3.2;return text}
 const clear=(a,b)=>{
  const n=Math.ceil(hypot(a.x-b.x,a.z-b.z)*3)
  for(let j=1;j<n;j++)if(solid(a.x+(b.x-a.x)*j/n,a.z+(b.z-a.z)*j/n))return false
  return true
 }
 function pick(p,angle){
  let best=Infinity,out=null
  for(let i=0;i<actors.length;i+=2){
   const a=actors[i],x=a.x-p.x,z=a.z-p.z,d=hypot(x,z)
   if(motion[i].rest||d>14||d<.45||x*sin(angle)+z*cos(angle)<=0)continue
   const off=Math.abs(x*cos(angle)-z*sin(angle)),score=off+.075*d
   if(off<.86+.13*d&&score<best&&clear(a,p)){best=score;out=a}
  }
  return out
 }
 function hand(p,high){
  const x=-.39,y=high?(p.mounted?2.13:1.18):(p.mounted?1.8:.86),z=high?.23:.31
  return V(p.x+cos(p.angle)*x+sin(p.angle)*z,(p.y||0)+y,p.z+cos(p.angle)*z-sin(p.angle)*x)
 }
 function cast(p,angle){
  if(lead){lead=null;return say('Rope released')}
  if(flight)return ''
  const a=pick(p,angle),dest=V(a?.x??p.x+sin(angle)*10,.55,a?.z??p.z+cos(angle)*10)
  const origin=hand(p,true),distance=dest.distanceTo(origin)
  flight={a,dest,origin,time:0,duration:.2+distance*.039}
  chosen=null;target.visible=false
  return a?'Casting toward '+a.name:'Casting…'
 }
 function strand(a,b,r=.021){
  axis.subVectors(b,a)
  const d=axis.length()
  if(d<.0001)return
  dummy.position.lerpVectors(a,b,.5)
  dummy.quaternion.setFromUnitVectors(up,axis.normalize())
  dummy.scale.set(r,d+.012,r);dummy.updateMatrix()
  rope.setMatrixAt(rope.count++,dummy.matrix)
 }
 function loop(center,w,d,angle,tilt){
  let last
  for(let i=0;i<=36;i++){
   const f=i*PI/18,x=cos(f)*w,z=sin(f)*d
   const v=V(center.x+x*cos(angle)+z*sin(angle),center.y+tilt*sin(f),center.z-x*sin(angle)+z*cos(angle))
   if(last)strand(last,v)
   last=v
  }
 }
 function line(from,to,sag){
  let last=from
  for(let i=1;i<=16;i++){
   const u=i/16,v=V().lerpVectors(from,to,u)
   v.y=max(.057,v.y-sag*4*u*(1-u));strand(last,v,.018);last=v
  }
 }
 function draw(p,t,held){
  rope.count=0
  const h=hand(p,held&&!lead&&!flight)
  if(lead){
   const a=lead,m=motion[actors.indexOf(a)]
   const v=V(a.x+.3*sin(m.angle),.52,a.z+.3*cos(m.angle))
   loop(v,.267,.085,m.angle,.291)
   line(h,v,.06+.45*clamp((5-h.distanceTo(v))/3))
  }else if(flight){
   const {dest,origin,time,duration,a}=flight,u=clamp(time/duration)
   const v=V().lerpVectors(origin,dest,u)
   v.y+=4*u*(1-u)*(1+.45*duration)
   if(!a)v.y-=.44*u
   loop(v,.72,.69,t*6,.11);line(h,v,.45)
  }else if(held){
   const angle=t*14,v=V(p.x+.29*cos(angle),h.y+.55,p.z+.29*sin(angle))
   loop(v,.97,.75,angle,.104)
   line(h,V(v.x+.97*cos(angle),v.y,v.z-.97*sin(angle)),.034)
  }
  rope.instanceMatrix.needsUpdate=true
  target.visible=!!chosen&&held&&!lead&&!flight
  if(target.visible){target.position.set(chosen.x,.044,chosen.z);target.scale.setScalar(1+.082*sin(t*7))}
 }
 function integrate(dt,p){
  for(let i=0;i<actors.length;i++){
   const a=actors[i],m=motion[i],tied=a===lead
   m.wait-=dt
   if(m.rest>0){
    m.rest=max(0,m.rest-dt)
    if(!m.rest){m.tx=8;m.tz=16;m.wait=9}
   }
   const inside=a.x>11&&a.x<23&&a.z>10&&a.z<22
   let tx=m.tx,tz=m.tz,speed=.64
   if(tied){
    const d=hypot(p.x-a.x,p.z-a.z)
    if(d>19||!clear(p,a)&&d>9){lead=null;say('Line slipped · keep a clear path');continue}
    const gate=p.x>10.4&&p.x<22&&Math.abs(p.z-16)<3
    tx=gate?15:p.x;tz=gate?16:p.z
    speed=gate?3.45:clamp((d-1.8)*2,0,7.7)
    if(a.x>12.37&&inside){
     const bounty=state.perks?.fair?180:state.perks?.brand?65:20;state.coins+=bounty;state.catches++
     lead=null;say(a.name+' corralled · +'+bounty+' coins')
     m.rest=36;m.wait=0
    }
   }else if((i===4&&state.riders>=1||i===8&&state.riders>=2)&&!m.rest){
    const outbound=m.returning
    tx=outbound?(a.x>9?5:m.x):Math.abs(a.z-16)>1?6:16
    tz=outbound&&a.x<9?m.z:16;speed=2.15
    if(outbound&&hypot(a.x-m.x,a.z-m.z)<1.4)m.returning=false
    if(!outbound&&inside&&a.x>13){
     const sale=state.perks?.fair?90:state.perks?.brand?33:10
     state.coins+=sale;state.roundups=(state.roundups||0)+1
     m.rest=19;m.returning=true;m.tx=16;m.tz=16;m.wait=22
     say('Cowboy sale · +$'+sale)
    }
   }else if(m.rest===0&&inside&&a.kind==='cow'){
    tx=Math.abs(a.z-16)>1.25?15:8;tz=16;speed=1.38
   }else if(m.wait<=0){
    const home=m.rest>0||i===3||i===5||i===7
    const x=(home?17:m.x)+(rand()-.5)*(home?4:6)
    const z=(home?16:m.z)+(rand()-.5)*(i===2?1.85:home?4:5)
    if(!solid(x,z)&&clear(a,{x,z})&&(home||x<10.5||x>23.5||z<9.5||z>22.5)){m.tx=x;m.tz=z}
    m.wait=4+6*rand()
   }
   const dx=tx-a.x,dz=tz-a.z,d=hypot(dx,dz)||.001
   speed=min(speed,d*2)
   let vx=dx/d*speed,vz=dz/d*speed
   for(const b of actors)if(b!==a){
    const u=a.x-b.x,v=a.z-b.z,l=hypot(u,v)||.01
    if(l<1.09){vx+=u*(1.09-l)*3/l;vz+=v*(1.09-l)*3/l}
   }
   const gain=1-Math.exp(-dt*6.4)
   m.vx+=(vx-m.vx)*gain;m.vz+=(vz-m.vz)*gain
   const x=a.x+m.vx*dt,z=a.z+m.vz*dt
   if(!solid(x,a.z)&&x>=-6&&x<=34)a.x=x;else m.vx=0
   if(!solid(a.x,z)&&z>=6.6&&z<=33)a.z=z;else m.vz=0
   if(hypot(m.vx,m.vz)>.06){
    const delta=atan2(m.vx,m.vz)-m.angle
    m.angle+=atan2(sin(delta),cos(delta))*gain
   }
  }
 }
 function update(dt,t,p,angle,held){
  left-=dt
  if(flight){
   flight.time+=dt
   if(flight.time>=flight.duration){
    const {a,dest}=flight
    if(a&&hypot(a.x-dest.x,a.z-dest.z)<1.45&&clear(p,a)){
     lead=a;say(a.name+' caught · lead through the west gate')
    }else say('Missed · aim until the gold ring appears')
    flight=null
   }
  }
  const n=Math.ceil(dt*45)
  for(let i=0;i<n;i++)integrate(dt/n,p)
  chosen=!flight&&!lead?pick(p,angle):null
  // Feed waypoints to First Garden's existing livestock animation rig.
  for(let i=0;i<actors.length;i++){
   const a=actors[i],m=motion[i],f=frames[i]
   Object.assign(state.rangeHerd[i],{x:a.x,z:a.z,returning:m.returning,rest:m.rest})
   Object.assign(f,{x:a.x,z:a.z,tx:a.x+m.vx,tz:a.z+m.vz,angle:m.angle,next:t+5,drinking:false})
  }
  stock.loadState(frames);stock.update(t,dt,5.6,0)
  for(let i=0;i<actors.length;i++){
   const a=actors[i],f=frames[i]
   a.x=f.x;a.z=f.z
   if(a===lead)a.activity='Following the rope'
  }
  draw(p,t,held)
 }
 return {update,cast,actors,get aimed(){return chosen},get tethered(){return lead},get busy(){return !!(flight||lead)},
  get message(){return left>0?notice:''},
  hint(){return lead?'Lead '+lead.name+' to the west gate · cast to release':flight?'Casting…':chosen?'Release to rope '+chosen.name:'Aim at cattle within 14 m'}}
}
