import * as T from 'three'
import {clamp,random} from './world.mjs'
export function angling(world,h,sea,state,note,tone){
 const rig=new T.Group();rig.visible=false;world.add(rig)
 const mat=c=>new T.MeshStandardMaterial({color:c,flatShading:true})
 const rod=new T.Mesh(new T.CylinderGeometry(.013,.029,1,9),mat(0xb7773b))
 const reel=new T.Mesh(new T.CylinderGeometry(.081,.081,.089,12),mat(0xffb542))
 const float=new T.Mesh(new T.SphereGeometry(.098,12,8),mat(0xe33e29))
 const stripe=new T.Mesh(new T.CylinderGeometry(.098,.098,.067,12),mat(0xffeac6))
 const ring=new T.Mesh(new T.RingGeometry(.91,1,36),new T.MeshBasicMaterial({color:0xbbfaff,transparent:true,side:T.DoubleSide}))
 const line=new T.Line(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(36),3)),new T.LineBasicMaterial({color:0xfff6cd}))
 line.frustumCulled=false;ring.rotation.x=-Math.PI/2;rig.add(rod,reel,float,stripe,ring,line)
 let cast=null
 const up=new T.Vector3(0,1,0)
 function stop(){if(cast)cast.p.angling=false;cast=null;rig.visible=false}
 function use(p,t,yaw){
  if(cast){
   const hooked=cast.ready,spot=cast
   stop()
   if(!hooked)return note('Reeled in early · wait for the float to dip')
   const caught=sea.catchFish(spot.x,spot.z,1)
   const stock=state.fishing.pools[spot.key]
   if(!caught&&stock.count<=0)return note('This pool needs time to recover')
   if(!caught)stock.count--
   state.fishing.landed++;state.hold[0]++
   p.energy=Math.max(1,p.energy-1)
   tone(880,.34,.046);note((caught?'Tuna':'Silver bream')+' landed · '+state.hold[0]+' fish in your hold')
   return
  }
  if(p.mounted)return note('Dismount to fish')
  if(p.y<.02||p.activity==='Airborne'||p.activity==='Swimming'||world.userData.underground?.sample(p.x,p.y,p.z))return note('Stand on dry ground beside the water')
  let spot
  search:for(let j=0;j<=16;j++)for(let d=6;d<=14;d+=.5){
   const a=yaw+(j%2?-1:1)*Math.ceil(j/2)*Math.PI/8,x=p.x+Math.sin(a)*d,z=p.z+Math.cos(a)*d
   const flow=world.userData.flow?.(x,z),level=flow?.level||0
   if(h(x,z)<level-1.3&&Math.abs(p.y-level)<9&&!(flow?.fall>.25)){spot={a,x,z,d,level};break search}
  }
  if(!spot)return note('Find a shoreline with deep water within 14 metres')
  const f=state.fishing??={landed:0,casts:0,pools:{}}
  let key=[state.globeSeed,Math.floor(spot.x/40),Math.floor(spot.z/40)].join('/')
  let stock=f.pools[key]??={count:6,last:t}
  const rest=Math.floor((t-stock.last)/95)
  if(rest>0){stock.count=Math.min(6,stock.count+rest);stock.last+=95*rest}
  if(Object.keys(f.pools).length>128)delete f.pools[Object.keys(f.pools).find(k=>k!==key)]
  const rng=random(state.globeSeed+ ++f.casts*8723)
  cast={...spot,key,p,time:t,originX:p.x,originZ:p.z,wait:2.3+3.2*rng(),ready:false}
  p.angle=spot.a;p.angling=true
  note('Line cast · wait for a bite')
  return spot.a
 }
 function update(p,t,valid){
  if(!cast)return
  const c=cast
  if(!valid||c.p!==p||p.mounted||Math.hypot(p.x-c.originX,p.z-c.originZ)>.8){stop();return}
  const age=t-c.time
  if(age>c.wait+3.4){stop();note('The fish escaped · F to recast');return}
  if(age>=c.wait&&!c.ready){c.ready=true;tone(1260,.16,.062);note('Bite! Press F to reel in')}
  rig.visible=true;rig.position.set(p.x,p.y,p.z);rig.rotation.y=c.a
  p.activity=c.ready?'Bite! Press F':'Watching the float';p.angle=c.a
  let k=clamp(age/.53),dip=c.ready?.128+.095*Math.sin(17*t):0
  let end=new T.Vector3(.1,1.81+.037*Math.sin(2*t)-dip,.55+1.61*k)
  let start=new T.Vector3(.227,.86,.22),axis=end.clone().sub(start)
  rod.position.copy(start).lerp(end,.5);rod.scale.y=axis.length();rod.quaternion.setFromUnitVectors(up,axis.normalize())
  reel.position.copy(start).lerp(end,.125);reel.rotation.z=Math.PI/2
  let y=c.level-p.y+.137+.049*Math.sin(t*4.5)-dip
  float.position.set(.1*k,y*k+(1-k)*2.2+6*k*(1-k),end.z*(1-k)+k*c.d)
  stripe.position.copy(float.position)
  ring.position.set(.1,c.level-p.y+.16,c.d);ring.scale.setScalar(.16+(age%.9)*(c.ready?1.1:.43));ring.material.opacity=k*(.9-age%.9)
  let pos=line.geometry.attributes.position
  for(let i=0;i<12;i++){
   let f=i/11
   pos.setXYZ(i,end.x,end.y*(1-f)+float.position.y*f-(c.ready?.04:.83)*f*(1-f),end.z*(1-f)+float.position.z*f)
  }
  pos.needsUpdate=true
 }
 return {use,update,stop,get active(){return !!cast},get ready(){return !!cast?.ready}}
}
