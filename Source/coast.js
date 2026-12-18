import * as T from 'three'
import {clamp,random} from './world.mjs'
export function coast(h,noise){
 return (x,z)=>{
 const u=Math.abs(x)
 let base=h(x,z)
 if(u<13.5&&z>-12.5)return base
 let n=noise(.21*x,.21*z)+.31*noise(.62*x,.65*z)
 let rim=Math.max(u-31,17-u,Math.abs(z-6)-7)
 let corner=Math.max(0,Math.abs(u-24)+Math.abs(z-6)-12.7)
 let farm=1.32+.055*n-Math.max(0,rim)*.68+Math.max(rim,0)*.34*n-.42*corner
 let ridge=2.1+n*.7-Math.max(0,Math.hypot((u-25)*.56,z+7)-4)*.68
 let peak=6.6+1.5*n-Math.hypot((u-26)*.88,z+8)
 let north=1.3+n-Math.max(0,Math.hypot(x*.51,z+20)-2.7)
 return Math.max(base,farm,ridge,peak,north)
 }}
export function flock(root,h,seed){
 const r=random(seed+404),actors=[],dummy=new T.Object3D(),color=new T.Color()
 const birds=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshStandardMaterial({flatShading:true}),440)
 birds.castShadow=true;birds.frustumCulled=false;root.add(birds)
 const roosts=new T.InstancedMesh(new T.CylinderGeometry(.72,1,1,8),new T.MeshStandardMaterial({flatShading:true}),120)
 roosts.castShadow=roosts.receiveShadow=true;root.add(roosts);roosts.count=0
 function put(mesh,x,y,z,w,b,d,c,a=0,roll=0,pitch=0){
 dummy.position.set(x,y,z);dummy.scale.set(w,b,d);dummy.rotation.set(pitch,a,roll,'YXZ')
 dummy.updateMatrix();mesh.setMatrixAt(mesh.count,dummy.matrix);mesh.setColorAt(mesh.count++,color.set(c))}
 const colonies=[[-22,-2],[22,-2],[0,-20],[-9,5],[7,4],[-30,10],[30,10]]
 for(let i=0;i<colonies.length;i++){
 let [x,z]=colonies[i],y=h(x,z)
 put(roosts,x,y+.92,z,.11,2.2,.11,0x755037)
 for(let j=0;j<3;j++)put(roosts,x,y+1.45+j*.46,z,.96-j*.22,.87,.96-j*.22,[0x204d42,0x397b4b,0x7b9c42][j])
 put(roosts,x,y+2.85,z,.48,.19,.48,0x916336)
 for(let j=0;j<4;j++){
 let a=j*1.571,ox=x+Math.sin(a)*.25,oz=z+Math.cos(a)*.25
 actors.push({x:ox,y:y+3,z:oz,kind:'bird',name:['Pip','Lark','Kite','Moss'][j]+' '+(i+1),home:[ox,y+3,oz],angle:a,phase:r()*6,energy:90,activity:'Perching',range:4+r()*3,flock:i})}}
 function update(t,dt,hour,weather){
 birds.count=0
 for(let b of actors){
 let [x,y,z]=b.home,a=t*.4+b.phase,R=b.range
 let f=(t+b.phase*2)%17
 let light=clamp(Math.min(hour-5.6,19.6-hour)*.67),flight=light*clamp(Math.min(f,17-f)-1.4)
 let smooth=flight*flight*(3-2*flight)
 let feed=light*clamp(1-Math.abs(f-8.5)/2.8);feed=clamp(feed*2)
 let tx=x+Math.sin(a)*R,tz=z+Math.cos(a)*R*.74
 let foodX=x*.87+Math.cos(b.phase)*.58,foodZ=z*.92+Math.sin(b.phase)*.58
 if(h(foodX,foodZ)<.1){foodX=x;foodZ=z+1}
 let dx=b.x,dz=b.z
 b.x=x+(tx-x)*smooth*(1-feed)+(foodX-x)*feed;b.z=z+(tz-z)*smooth*(1-feed)+(foodZ-z)*feed
 let ground=Math.max(.08,h(b.x,b.z)),loft=Math.max(ground+2,y+1.2+Math.sin(a)*.7)
 b.y=Math.max(ground+.13,y+(loft-y)*smooth)*(1-feed)+(ground+.13)*feed
 if(Math.abs(b.x-dx)+Math.abs(b.z-dz)>.0001)b.angle=Math.atan2(b.x-dx,b.z-dz)
 b.activity=light===0?'Sleeping':feed>.93?'Pecking seeds':smooth<.04?'Perching':smooth<.92?'Returning to nest':'Flying'
 b.energy=clamp(b.energy+dt*(b.fedUntil>t?10:feed>.9?8:light===0?3:-1),0,100)
 let facing=b.angle,u=Math.sin(facing),v=Math.cos(facing),flap=light===0?0:(1-feed)*smooth,wing=Math.sin(t*14+b.phase)*.77*flap
 function part(rx,ry,rz,w,ht,d,c,roll=0,pitch=0){put(birds,b.x+rx*v+rz*u,b.y+ry,b.z+rz*v-rx*u,w,ht,d,c,facing,roll,pitch)}
 const tint=b.flock%2?0xffebc8:0x52769c
 part(0,0,0,.14,.13,.28,tint)
 let headY=light===0?.02:.105-feed*.11*(1+Math.sin(t*10))*.65
 part(0,headY,.19,.11,.115,.13,0x253044)
 part(0,headY,.31,.05,.046,.09,0xf2a130)
 part(0,.04,-.25,.12,.036,.19,0x202c42)
 for(let k of [-1,1]){
 part(k*(.11+.17*flap),.03+Math.sin(wing)*.17,-.018,.09+flap*.18,.048,.19,0x253044,k*wing)
 part(k*(.1+.39*flap),.03+Math.sin(wing)*.36,-.096,.055+flap*.16,.031,.125,tint,k*wing)}
 }
 birds.instanceMatrix.needsUpdate=true;birds.instanceColor.needsUpdate=true}
 return {actors,update}}

