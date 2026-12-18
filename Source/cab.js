import {cabTrim} from './cabTrim.js'
import {cabControls} from './cabControls.js'
import {gear,rpm} from './gearbox.mjs'
import {bend,climb} from './snowMotion.js'
import {clamp} from './world.mjs'
import * as T from 'three'
import {crate} from './thawTruck.js'
import {releaseGroup} from './frontier.js'
import {relative,objective,dockPoint} from './porter.mjs'
import {item,stop} from './dispatch.mjs'
const {sin,cos,PI}=Math
export function cab(gl,world,s){
 const cabin=new T.Scene(),hands=new T.Scene(),eye=new T.PerspectiveCamera(68,1,.026,8),lens=new T.PerspectiveCamera(76,1,.04,600)
 const cube=new T.BoxGeometry(),dark=0x162329,trim=0x677879,tan=0xe7bf7b
 const group=(parent,x=0,y=0,z=0)=>{const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g}
 function mesh(parent,geo,c,x,y,z){
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:c,roughness:.73}))
  parent.add(m);m.position.set(x,y,z);return m
 }
 function box(g,x,y,z,w,h,d,c){
  const m=mesh(g,cube,c,x,y,z);m.scale.set(w,h,d);return m
 }
 for(const sc of [cabin,hands]){
  sc.add(new T.HemisphereLight(0xd7edff,0xb99173,1.6))
  const sun=new T.DirectionalLight(0xffddb9,1.8);sun.position.set(-2,4,3);sc.add(sun)
 }
 const dash=group(cabin)
 box(dash,0,-.55,-.85,3,.63,.4,dark)
 box(dash,0,-.235,-.86,3,.045,.43,0x37464a)
 box(dash,0,-.275,-.627,3,.018,.03,0x935933)
 box(dash,0,-.312,-.626,3,.009,.036,trim)
 box(dash,0,.73,-.98,3,.36,.28,dark)
 for(const j of [-1,1]){
  box(dash,j*.97,.13,-.975,.086,1.04,.12,dark).rotation.z=j*.24
  box(dash,j*.97,.13,-.97,.104,1.06,.08,0xa94127).rotation.z=j*.24
  box(dash,j*.46,-.24,-.91,.32,.025,.12,0x0a151a)
  for(let i=0;i<5;i++)box(dash,j*.5,-.36-i*.015,-.634,.18,.009,.024,trim)
 }
 const wheel=group(dash,-.088,-.279,-.493)
 wheel.rotation.order='YXZ';wheel.rotation.x=-.27
 mesh(wheel,new T.TorusGeometry(.156,.017,12,64),0x10191c,0,0,0)
 for(const a of [0,PI,PI*1.5]){
  box(wheel,cos(a)*.086,sin(a)*.086,0,.134,.033,.021,trim).rotation.z=a
  box(wheel,cos(a)*.088,sin(a)*.088,.012,.111,.023,.01,dark).rotation.z=a
 }
 box(wheel,0,0,.014,.123,.071,.055,0x203037)
 box(wheel,0,0,.044,.047,.01,.003,tan)
 box(wheel,0,.156,0,.012,.037,.037,0xe89737)
 const trimKit=cabTrim(dash,group,box,mesh)
 const controls=cabControls(s,dash,wheel,eye,group,box,mesh)
 const panel=document.createElement('canvas');panel.width=896;panel.height=234
 const ctx=panel.getContext('2d'),tex=new T.CanvasTexture(panel);tex.colorSpace=T.SRGBColorSpace
 box(dash,-.081,-.215,-.682,.48,.15,.086,dark)
 const gauges=new T.Mesh(new T.PlaneGeometry(.457,.122),new T.MeshBasicMaterial({map:tex}))
 gauges.position.set(-.081,-.215,-.635);dash.add(gauges)
 let last=''
 function paint(v){
  const speed=Math.round(v.v*3.6),g=gear(s)
  const display=!s.ignition?'OFF':s.parking?'P':g<0?'R':g===0?'N':(s.manual?'':'D')+g
  const key=[speed,display,s.hazards&&s.t%1<.5,s.health,s.wipers,s.lights,s.bed].join()
  if(key===last)return
  last=key
  ctx.fillStyle='#08171b';ctx.fillRect(0,0,896,234)
  ctx.textAlign='center'
  function label(text,x,y,size,color='#ffe0a1'){
   ctx.fillStyle=color;ctx.font='bold '+size+'px Consolas, monospace';ctx.fillText(text,x,y)
  }
  for(const [x,n,name] of [[155,speed/90,'KM/H'],[741,rpm(s)/6000,'RPM']]){
   ctx.save();ctx.translate(x,125)
   for(let i=0;i<=24;i++){
    const a=2.48+i*.185
    ctx.fillStyle=i>20?'#ff5c38':'#ffd88e'
    ctx.save();ctx.rotate(a);ctx.fillRect(78,-2,i%4?9:18,5);ctx.restore()
   }
   ctx.rotate(2.48+n*4.44);ctx.fillStyle='#ff7140';ctx.fillRect(-13,-4,92,8);ctx.restore()
   label(name,x,206,22)
  }
  label(speed,387,131,99,'#abffdf');label(display,535,127,display.length>2?43:67,s.parking?'#ff6e39':'#ffe0a1')
  label((s.lights?'LIGHTS':'OFF')+'   WIP '+s.wipers,448,40,27,'#a5dfe5')
  if(s.hazards&&s.t%1<.5)label('◀                     ▶',448,120,42,'#ffb224')
  label('TRUCK '+s.health+'%   LOAD '+s.bed,448,187,24)
  tex.needsUpdate=true
 }
 // A thin glass layer catches meltwater. Each blade clears only its swept arc.
 const film=document.createElement('canvas');film.width=960;film.height=362
 const wet=film.getContext('2d'),moisture=new T.CanvasTexture(film)
 moisture.generateMipmaps=false;moisture.minFilter=T.LinearFilter
 const pane=new T.Mesh(new T.PlaneGeometry(2.1,.792),new T.MeshBasicMaterial({map:moisture,transparent:true,depthWrite:false}))
 pane.position.set(0,.143,-1.1);cabin.add(pane)
 let drops=0
 function precipitation(dt,angle,previous,storm){
  if(dt<=0)return
  if(s.fan){wet.clearRect(0,0,960,362);moisture.needsUpdate=true;return}
  drops+=dt*(storm?160:25)
  let changed=drops>=1
  while(drops>=1){
   drops--
   const x=Math.random()*960,y=Math.random()*362,r=.6+Math.random()*2.6
   wet.fillStyle='rgba(213,240,255,.36)';wet.beginPath();wet.ellipse(x,y,r,r*1.35,0,0,Math.PI*2);wet.fill()
   wet.fillStyle='#efffff';wet.fillRect(x-r*.55,y-r,.85,1)
  }
  if(angle!==previous){
   wet.globalCompositeOperation='destination-out'
   wet.fillStyle='#ffffff'
   for(const x of [-.49,.44]){
    wet.beginPath();wet.moveTo(480+449*x,350)
    wet.arc(480+449*x,350,382,-Math.max(angle,previous)-.03,-Math.min(angle,previous)+.03);wet.fill()
   }
   wet.globalCompositeOperation='source-over';changed=true
  }
  if(changed)moisture.needsUpdate=true
 }
 const wipers=[]
 for(const x of [-.49,.44]){
  const arm=group(dash,x,-.229,-1.08)
  box(arm,.258,0,0,.51,.016,.021,0x162024)
  box(arm,.527,0,0,.65,.026,.023,0x0e191e)
  wipers.push(arm)
 }
 let sweep=0,time=0,frame=0
 const mirrors=[]
 for(const j of [-1,0,1]){
  const w=j?.275:.44,h=j?.177:.123,x=j*.847,y=j?-.042:.39,z=-.96
  box(dash,x,y,z-.022,w+.03,h+.03,.04,0x10191b)
  if(!j)box(dash,0,.502,-.986,.032,.12,.025,dark)
  const target=new T.WebGLRenderTarget(j?240:384,j?154:108)
  const glass=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:target.texture}))
  glass.geometry.attributes.uv.array.forEach((v,i,a)=>{if(!(i%2))a[i]=1-v})
  glass.position.set(x,y,z+.002);dash.add(glass)
  const cam=new T.PerspectiveCamera(j?50:27,w/h,.1,350)
  mirrors.push({cam,target,j})
 }
 const marker=new T.Mesh(new T.OctahedronGeometry(.18),new T.MeshBasicMaterial({color:0x78ffd8}))
 world.add(marker)
 const grip=group(world),arms=[]
 const smooth=(x,a,b)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
 for(const sign of [-1,1]){
  const palm=group(world)
  box(palm,0,0,0,.103,.132,.177,0x95623b)
  box(palm,-sign*.041,.048,.011,.057,.056,.113,0xb97d42).rotation.z=sign*.4
  const fingers=[]
  for(let j=0;j<4;j++){
   const f=group(palm,0,-.051,j*.037-.056)
   box(f,-sign*.028,0,0,.094,.041,.033,0x986239)
   box(f,-sign*.074,.012,0,.029,.054,.032,0x76422c)
   fingers.push(f)
  }
  const sleeve=box(world,0,0,0,.112,.119,1,0xe6611b),cuff=box(world,0,0,0,.12,.13,.046,0x273038)
  arms.push({sign,palm,sleeve,cuff,fingers})
 }
 function poseHands(m,handle){
  const carrying=!s.ride&&s.carry
  const moving=m&&!m.seat
  const u=m?.u||0
  const gripTime=moving?(m.pick?u:1-u):1
  const lift=smooth(gripTime,.37,.79)
  const close=smooth(gripTime,.12,.34)
  const carryingPose=new T.Vector3(0,-.432+.011*sin(time*7),-.70).applyQuaternion(lens.quaternion).add(lens.position)
  grip.visible=!!(moving||carrying)
  grip.position.copy(carryingPose);grip.quaternion.copy(lens.quaternion)
  grip.scale.setScalar(.55)
  if(moving){
   grip.position.lerp(m.target,1-lift)
   grip.position.y+=.22*sin(lift*PI)
   // Use the nearer grip orientation so the wrists stay on their own sides.
   const base=m.bed?s.car.a:0
   const yaw=base+(cos(base-s.p.a)<0?0:PI)
   grip.quaternion.slerp(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw),1-lift)
   grip.scale.setScalar(m.scale*(1-lift)+.55*lift)
  }
  for(const {sign,palm,sleeve,cuff,fingers} of arms){
   const door=m?.seat&&m.side===sign&&u>.01&&u<.97
   palm.visible=sleeve.visible=cuff.visible=!!(door||moving||carrying)
   if(!palm.visible)continue
   const shoulder=new T.Vector3(sign*.31,-.39,.06).applyQuaternion(lens.quaternion).add(lens.position)
   const hold=door?smooth(u,.01,.12)*(1-smooth(u,.89,.97)):close
   if(door){
    palm.position.copy(shoulder).lerp(handle,hold)
    palm.quaternion.copy(lens.quaternion)
   }else{
    const offset=new T.Vector3(sign*(.446*grip.scale.x+.041),.23*grip.scale.x,0)
    palm.position.copy(offset.applyQuaternion(grip.quaternion)).add(grip.position)
    palm.position.lerp(shoulder,1-close)
    palm.quaternion.copy(grip.quaternion)
   }
   for(const f of fingers)f.rotation.z=sign*(1-hold)*1.18
   sleeve.position.copy(shoulder).lerp(palm.position,.41)
   sleeve.scale.z=Math.max(.01,palm.position.distanceTo(shoulder)*.80)
   sleeve.lookAt(palm.position)
   cuff.position.copy(palm.position).lerp(shoulder,.191)
   cuff.quaternion.copy(sleeve.quaternion)
  }
 }
 // Side glass and door trim frame the road when looking away from the dash.
 for(const k of [-1,1]){
  box(cabin,k*.93,-.48,.02,.1,.59,2.03,dark)
  box(cabin,k*.88,-.22,.02,.08,.06,1.98,trim)
  box(cabin,k*.86,-.35,-.17,.1,.05,.24,0x934425)
  box(cabin,k*.94,0,.52,.11,1.45,.12,dark)
  box(cabin,k*.96,.58,0,.13,.19,2.1,dark)
 }
 box(cabin,0,.69,0,2.14,.13,2.2,dark)
 box(cabin,0,-.55,.88,2.14,.93,.12,dark)
 box(cabin,0,.19,.87,2.03,.051,.07,trim)
 const packages=new Map()
 for(const name of ['wood','fuel','med','ammo','food']){
  const m=crate(name);grip.add(m);m.scale.setScalar(1)
  const a=crate(name);world.add(a);a.scale.setScalar(.84)
  packages.set(name,{m,a})
 }
 function render(van,c,dt){
  const v=s.car,p=s.p,inside=s.ride&&c.cab&&!c.back&&!c.title,foot=!s.ride
  const b=dockPoint(s),motion=c.motion
  for(const [name,{m,a}] of packages){
   m.visible=name===item(s)
   a.visible=m.visible&&(s.loaded?s.handed>0:s.bed+Number(s.carry)===0&&!motion?.groundPick)
   a.position.set(b.x+.84,.08,b.z)
  }
  marker.visible=foot&&!motion
  if(foot){const point=objective(s);marker.position.set(point.x,1.25+sin(s.t*3)*.08,point.z);marker.rotation.y=s.t}
  if(!inside&&!foot&&!motion){poseHands(null);return false}
  time+=dt
  const ratio=innerWidth/innerHeight,angle=foot?p.a:v.a,tilt=foot?s.pitch:.122+v.v*.0005+s.tip*.39
  const pos=foot?p:relative(v,.34,.09)
  lens.position.set(pos.x,foot?1.64+(c.walking?.035*sin(time*11):0):1.67+s.bob,pos.z)
    const yaw=foot?angle:angle+c.head
  lens.lookAt(pos.x+sin(yaw),lens.position.y-Math.tan(tilt+(foot?0:c.nod)),pos.z+cos(yaw))
  let handle
  if(motion?.seat)handle=climb(lens,s,motion,c.head,c.nod)
  else if(motion)bend(lens,s,motion)
  poseHands(motion,handle)
  lens.aspect=ratio;lens.fov=foot?76:71;lens.updateProjectionMatrix()
  if(inside&&!motion){
   lens.rotateZ(s.lean*.37)
   const auto=gl.shadowMap.autoUpdate
   gl.shadowMap.autoUpdate=false
   for(const {cam,j,target} of mirrors){
    if(frame>1&&j!==frame%3-1)continue
    const m=relative(v,-j*1.16,j?.48:-2.4)
    cam.position.set(m.x,j?1.48:2.5,m.z)
    cam.lookAt(m.x-sin(v.a+j*.34),cam.position.y-(j?.14:.17),m.z-cos(v.a+j*.34))
    gl.setRenderTarget(target);gl.render(world,cam)
   }
   gl.shadowMap.autoUpdate=auto;gl.setRenderTarget(null);frame++
   van.visible=false
   wheel.rotation.z=(v.steer||0)*1.27
   if(s.wipers||sweep>0)sweep+=dt*(s.wipers===2?6.8:3.8)
   if(sweep>=2*PI)sweep=s.wipers?sweep%(2*PI):0
   const phase=.034+.78*(1-cos(sweep))
   precipitation(dt,phase,wipers[0].rotation.z,c.storm)
   for(const w of wipers)w.rotation.z=phase
   controls.animate(dt,c.keys||{})
   paint(v)
  }
  gl.render(world,lens);van.visible=true
  if(inside&&!motion){
   eye.aspect=ratio;eye.fov=inside?2*Math.atan(Math.max(.675,1.05/ratio))*180/PI:68;eye.updateProjectionMatrix()
   eye.rotation.set(-c.nod,c.head,0,'YXZ')
   const auto=gl.autoClear;gl.autoClear=false;gl.clearDepth();gl.render(inside?cabin:hands,eye);gl.autoClear=auto
  }
  return true
 }
 return {render,controls,dispose(){trimKit.traverse(m=>m.material?.map?.dispose());controls.dispose();moisture.dispose();tex.dispose();for(const m of mirrors)m.target.dispose();releaseGroup(cabin);releaseGroup(hands)}}
}
