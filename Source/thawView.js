import {cab} from './cab.js'
import {followTruck} from './snowCamera.js'
import {snowSky} from './snowSky.js'
import {stop,item,humps,obstacles,ice} from './dispatch.mjs'
import {rooms} from './frostRooms.js'
import {street} from './frostStreet.js'
import {cityBlocks} from './frostBlocks.js'
import {map,room} from './whiteout.mjs'
import {streets,avenues} from './frostCity.mjs'
import * as T from 'three'
import {random,dist} from './world.mjs'
import {actor} from './thawCast.js'
import {truck,crate} from './thawTruck.js'
import {building,pine} from './thawVillage.js'
import {livestock} from './livestock.js'
import {fields} from './homesteadFields.js'
import {releaseGroup} from './frontier.js'
export function landscape(gl,s){
 const world=new T.Scene(),cam=new T.OrthographicCamera(-20,20,12,-12,.1,180),rng=random(104)
 const follow=s.delivery&&followTruck(world,s),skyline=s.delivery&&snowSky(world)
 const add=(o,x=0,y=0,z=0)=>{world.add(o);o.position.set(x,y,z);return o}
 const driver=s.delivery&&cab(gl,world,s)
 const displayBlocks=cityBlocks(world,map.blocks),displayRoad=street(world,map.cars,map.lights),displayRooms=rooms(world,s.sites)
 const cube=new T.BoxGeometry()
 function box(x,y,z,w,h,d,color,g=world){
  const m=new T.Mesh(cube,new T.MeshStandardMaterial({color,roughness:1}))
  m.scale.set(w,h,d);m.position.set(x,y,z);g.add(m);m.castShadow=h>.1;m.receiveShadow=true;return m
 }
 const sky=add(new T.HemisphereLight(0xd7ebff,0x9292aa,2))
 const sun=add(new T.DirectionalLight(0xffe0ae,2),-20,35,18)
 sun.shadow.mapSize.set(1536,1536);sun.shadow.normalBias=.035;sun.shadow.bias=-.00025
 Object.assign(sun.shadow.camera,{left:-32,right:32,bottom:-32,top:32,near:1,far:100})
 sun.shadow.camera.updateProjectionMatrix();sun.castShadow=true;world.add(sun.target)
 world.background=new T.Color(0xbdccdb);world.fog=new T.Fog(0xbcd1e6,58,105)
 box(0,-.15,0,230,.26,220,0xe2ebf2)
 for(const x of streets){
  box(x,-.01,0,7,.03,167,0x8194a6)
  for(const a of [-1,1])box(x+a*1.3,.009,0,.34,.01,167,0x617287)
 }
 for(const z of avenues){
  box(0,.01,z,178,.03,7,0x8194a6)
  for(const a of [-1,1])box(0,.03,z+a*1.3,178,.01,.34,0x617287)
 }
 // Broken snowbanks, tire scars and road furniture around the six stops.
 const banks=[],trim=[]
 function detail(list,x,y,z,w,h,d,color,angle=0){list.push([x,y,z,w,h,d,color,angle])}
 for(const b of s.sites){
  for(const k of [-1,1]){
   const x=b.x+k*7
   detail(trim,x,1.85,b.z-4.8,.15,3.7,.15,0x44382f)
   detail(trim,x-k*.48,3.7,b.z-4.8,1.1,.14,.14,0x414048)
   detail(trim,x-k*.96,3.56,b.z-4.8,.48,.22,.5,0xffae34)
   for(let i=0;i<4;i++){
    detail(trim,x+k*i*1.4,.51,b.z+5.5,.16,1.1,.18,0x704936)
    if(i<3)detail(trim,x+k*2,.34+i*.44,b.z+5.5,4.4,.11,.12,i<2?0x714936:0xe5f0ff)

   }
   for(let i=0;i<3;i++)detail(banks,x+k*2*rng(),.05,b.z+5+rng(),1+rng()*3,.48+rng(),1+rng()*2,0xd0e1ee)
  }
  for(let j=0;j<27;j++){
   const x=b.x+(rng()-.5)*32,z=b.z+(rng()-.5)*32
   if(Math.abs(x-b.x)>5&&Math.abs(z-b.z)>5)detail(banks,x,-.03,z,2+rng()*3,.65*rng(),2+rng()*2,0xdde9f3)
  }
 }
 for(let i=0;i<1400;i++){
  const x=rng()*178-89,z=rng()*166-83
  if(Math.min(Math.abs(x),Math.abs(Math.abs(x)-62),Math.abs(z),Math.abs(z-56))>4)
   detail(trim,x,.006,z,.3+rng()*1.5,.014,.06+rng()*.18,0xc5d6e6,.28)
 }
 for(let i=-80;i<=80;i+=2){
  for(const x of streets)for(const k of [-1,1])detail(trim,x+k*2.9,.023,i,.2+rng()*.8,.026,1+rng()*2,0xa9baca)
  for(const z of avenues)for(const k of [-1,1])detail(trim,i,.044,z+k*2.9,1+rng()*2,.021,.2+rng()*.8,0xa9baca)
 }
 for(const [list,shape] of [[banks,new T.DodecahedronGeometry(.5)],[trim,cube]]){
  const inst=add(new T.InstancedMesh(shape,new T.MeshStandardMaterial({flatShading:true}),list.length))
  const dummy=new T.Object3D()
  list.forEach(([x,y,z,w,h,d,c,a],i)=>{
   dummy.position.set(x,y,z);dummy.rotation.y=a;dummy.scale.set(w,h,d);dummy.updateMatrix()
   inst.setMatrixAt(i,dummy.matrix);inst.setColorAt(i,new T.Color(c))
  })
  inst.castShadow=inst.receiveShadow=true
 }
 const markers=new Map(),buildings=[]
 for(const [i,b] of s.sites.entries()){
  buildings.push(add(building(b.kind),b.x,0,b.z-10))
  const item=add(crate(b.item),b.x,.05,b.z)
  const guest=actor('survivor',i);add(guest.root,b.x+2.6,0,b.z-2)
  const gem=add(new T.Mesh(new T.OctahedronGeometry(.31),new T.MeshBasicMaterial({color:0xffbe49})),b.x,2,b.z)
  markers.set(b,{item,guest,gem})
 }
 if(s.delivery){
  // Bank the road ends against a continuous treeline at the playable limits.
  const matrix=new T.Object3D(),rail=new T.InstancedMesh(cube,new T.MeshStandardMaterial(),600)
  const tint=new T.Color()
  rail.count=0;world.add(rail)
  for(let edge=0;edge<4;edge++){
   const east=edge%2,sign=edge<2?1:-1,bound=east?89:83
   const part=(offset,y,depth,w,h,d,col)=>{
    matrix.position.set(east?depth*sign:offset,y,east?offset:depth*sign)
    matrix.scale.set(east?d:w,h,east?w:d);matrix.updateMatrix()
    rail.setMatrixAt(rail.count,matrix.matrix);rail.setColorAt(rail.count++,tint.set(col))
   }
   part(0,.64,bound,180,.32,.16,0x718595)
   part(0,.84,bound,180,.08,.22,0xf4fbff)
   for(let i=-88;i<=88;i+=4){
    part(i,.51,bound,.17,1.02,.23,0x344555)
    part(i,.72,bound-.12,.22,.12,.07,0xff9329)
   }
   const tree=pine(edge+4).children[0],line=new T.InstancedMesh(tree.geometry,tree.material,128)
   for(let i=0;i<128;i++){
    const offset=(i%64)*3-94+rng()*2,depth=sign*(bound+4+6*Math.floor(i/64)+rng()*4)
    matrix.position.set(east?depth:offset,0,east?offset:depth)
    matrix.scale.setScalar(.76+rng()*1.2);matrix.rotation.y=rng()*6
    matrix.updateMatrix();line.setMatrixAt(i,matrix.matrix)
   }
   matrix.rotation.y=0;world.add(line)
  }
 }
 const trees=[]
 for(let i=0;i<340;i++){
  const x=(rng()-.5)*190,z=(rng()-.5)*180
  if(Math.abs(x)<89&&Math.abs(z)<83||Math.min(Math.abs(x),Math.abs(Math.abs(x)-62),Math.abs(z),Math.abs(z-56))<5||s.sites.some(b=>Math.abs(b.x-x)<10&&Math.abs(z-b.z)<16)||Math.abs(x)<34&&z>12&&z<40)continue
  trees.push(add(pine(i%6),x,0,z))
 }
 const farmRoot=add(new T.Group()),farm=fields(farmRoot,s.garden??={},0,36)
 const stock=livestock(farmRoot,()=>0,395,[{x:17,z:19,w:8,d:5}])
 const glass=add(new T.Group())
 for(const x of [-23,-13])for(const z of [22,34])box(x,1.7,z,.17,3.4,.17,0x76442b,glass)
 for(const z of [22,34])box(-18,3.4,z,10.5,.21,.22,0xffb444,glass)
 for(const x of [-23,-18,-13])box(x,3.45,28,.15,.16,12,0x76442b,glass)
 const panes=box(-18,3.49,28,10,.06,12,0x83dddd,glass)
 panes.material.transparent=true;panes.material.opacity=.17;panes.material.depthWrite=false;panes.castShadow=false
 const wall=add(new T.Group()),mast=add(new T.Group()),stove=add(new T.Group())
 for(const k of [-1,1])for(const j of [-1,1]){
  box(5*k,.65,3.6*j,.39,1.32,3.2,0x81513f,wall);box(3.6*k,.65,5*j,3.2,1.32,.39,0x81513f,wall)
  box(5*k,1.36,3.6*j,.43,.13,3.2,0xffffff,wall);box(3.6*k,1.36,5*j,3.2,.13,.43,0xffffff,wall)
 }
 box(-5,4,-4,.14,8,.14,0xb53627,mast)
 for(let i=0;i<4;i++)box(-5,7.8-i*.6,-4,1+i*.45,.09,.1,0xdbedf0,mast)
 box(-2,1,-3,1.2,2,1.2,0x3f4548,stove);box(-2,2.6,-3,.36,1.6,.36,0x242935,stove)
 const fire=add(new T.PointLight(0xff842c,56,13),-2,1.8,-2)
 const blaze=add(new T.Mesh(new T.ConeGeometry(.55,1.6,7),new T.MeshBasicMaterial({color:0xffab42})),-2,.8,-2)
 const hero=actor('hero',0),car=truck(s.delivery),people=new Map()
 add(hero.root);add(car.root)
 let dock
 if(s.delivery){
  for(const [x,z,w,d] of obstacles){
   box(x,.42,z,w,.84,d,0x454e56)
   for(let i=-2;i<=2;i++)box(x+i*w/5,.93,z,w/5,.26,d+.03,i%2?0x151820:0xff8126)
   for(const j of [-1,1])box(x+j*w*.32,1.18,z+j*d*.32,.16,.24,.16,0xffbd42)
  }
  for(const [x,z,w,d] of humps){
   for(let j=-4;j<=4;j++){
    const y=.21*Math.cos(Math.PI*j/9)**2
    box(x+(w<d?w*j/9:0),.05+y*.5,z+(w<d?0:d*j/9),w<d?w/9:w,y,w<d?d:d/9,j%2?0x303d43:0xe5af4a)
   }
  }
  for(const [x,z,w,d] of ice){
   const patch=box(x,.052,z,w,.01,d,0x8bcbdf);patch.material.roughness=.08
   for(let j=-2;j<=2;j++)box(x+j*.7,.061,z+j*.78,w*.34,.01,.052,0xd5fcff).rotation.y=-.23
  }
  dock=add(new T.Mesh(new T.RingGeometry(4.88,5.04,64),new T.MeshBasicMaterial({color:0xffc34d})))
  dock.rotation.x=-Math.PI/2
 }
 const beam=add(new T.SpotLight(0xffe1a0,300,24,.55,.65))
 world.add(beam.target)
 const flakes=new Float32Array(2400*3)
 for(let i=0;i<flakes.length;i++)flakes[i]=rng()*48-24
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(flakes,3))
 const snow=add(new T.Points(geo,new T.PointsMaterial({color:0xffffff,size:.086,transparent:true,opacity:.78})))
 snow.frustumCulled=false
 const trails=[]
 const alerts=Array.from({length:30},()=>{const ring=add(new T.Mesh(new T.RingGeometry(.63,.7,24),new T.MeshBasicMaterial({color:0xff6448})));ring.rotation.x=-Math.PI/2;return ring})
 function fx(a,b,gun){
  const o=add(new T.Mesh(cube,new T.MeshBasicMaterial({color:gun?0xffcf6b:0xf4ffff})),(a.x+b.x)/2,1.3,(a.z+b.z)/2)
  o.rotation.y=Math.atan2(b.x-a.x,b.z-a.z);o.scale.set(.05,.05,dist(a,b));trails.push({o,t:s.t+.1})
 }
 function draw(dt,c,zoom,keys){
  const {p,t}=s,night=c.night,storm=c.storm
  sky.intensity=night?.52:1.86;sun.intensity=night?.33:2.05
  sun.position.set(p.x-20,35,p.z+18);sun.target.position.set(p.x,0,p.z)
  world.fog.color.setHex(night?0x182e4e:0xd5e2f5);world.fog.near=storm?44:61;world.fog.far=storm?78:108
  for(const [b,{item,guest,gem}] of markers){
   item.visible=s.delivery?b===stop(s)&&!s.loaded&&s.bed+Number(s.carry)+Number(!!c.motion?.groundPick)<2:!!b.stock;guest.root.visible=s.delivery||!b.joined&&b!==s.sites[0]
   if(s.delivery){item.position.set(b.x+(s.loaded?3.44:-3),.08,b.z-(s.loaded?3.8:3));gem.position.set(b.x+2.6,2,b.z-3.8);guest.root.position.z=b.z-3.8}
   if(guest.root.visible)guest.animate(t,0,0)
   gem.visible=s.delivery?s.ride&&b===stop(s):item.visible||guest.root.visible;gem.rotation.y=t;gem.position.y=2+.18*Math.sin(4*t)
  }
  if(s.delivery){
   skyline(p,t,night,storm);displayRooms(999,999,night)
   sky.intensity=night?.89:1.85;sun.intensity=night?.85:2.18
   world.fog.near=storm?14:31;world.fog.far=storm?53:107
  }else{displayBlocks(p.x,p.z);displayRooms(p.x,p.z,night)}
  displayRoad(t,night)
  const inside=room(p,s)
  if(!s.delivery)buildings.forEach((o,i)=>o.visible=inside!==s.sites[i]&&!(Math.abs(o.position.x-p.x)<5.4&&o.position.z>p.z&&o.position.z-p.z<10))
  for(let i=trails.length-1;i>=0;i--)if(t>trails[i].t){const {o}=trails.splice(i,1)[0];world.remove(o);o.material.dispose()}
  wall.visible=s.wall>0;mast.visible=!!s.radio;stove.visible=!!s.stove
  fire.intensity=s.fuel>0?52+6*Math.sin(13*t):0;blaze.visible=s.fuel>0;blaze.scale.y=.8+.25*Math.sin(13*t)
  farmRoot.visible=glass.visible=!!s.glasshouse
  if(s.glasshouse){farm.update(dt,t);stock.update(t,dt,night?23:10,0)}
  alerts.forEach((r,i)=>{const a=s.dead[i];r.visible=!!a;if(a)r.position.set(a.x,.073,a.z)})
  const crowd=[...s.crew,...s.dead]
  for(const [a,m] of people)if(!crowd.includes(a)){releaseGroup(m.root);people.delete(a)}
  for(const a of crowd){
   if(!people.has(a)){const m=actor(a.kind||'survivor',a.id||s.sites.findIndex(b=>b.who===a.name));add(m.root);people.set(a,m)}
   const m=people.get(a);m.root.position.set(a.x,0,a.z);m.root.rotation.y=a.a;m.animate(t,a.speed??(a.kind==='runner'?4:2),a.cd>1||a.fire>1.35?1:0)
  }
  hero.root.visible=!s.ride&&!s.delivery;hero.root.position.set(p.x,0,p.z);hero.root.rotation.y=p.a
  hero.animate(t,keys.w||keys.s||keys.a||keys.d?5:0,s.shot>.2?1:0)
  const v=s.car;car.root.position.set(v.x,0,v.z);car.root.rotation.y=v.a;car.animate(t,v.signed??v.v,v.steer||0,s.delivery?s.lights:s.ride)
  if(s.delivery){
   car.rig(s,item(s),dt,c.motion);dock.position.set(stop(s).x,.1,stop(s).z)
   dock.material.color.setHex(s.loaded?0x77ffbe:0xffbc53)
   blaze.visible=false;fire.intensity=0
  }
  beam.visible=s.delivery?s.lights:!!s.ride;beam.position.set(v.x+2*Math.sin(v.a),1.6,v.z+2*Math.cos(v.a));beam.target.position.set(v.x+10*Math.sin(v.a),0,v.z+10*Math.cos(v.a))
  snow.position.set(p.x,7,p.z)
  for(let i=0;i<flakes.length;i+=3){flakes[i]+=dt*(storm?9:1.3);flakes[i+1]-=dt*(storm?6:2.2);if(flakes[i]>24)flakes[i]-=48;if(flakes[i+1]<-7)flakes[i+1]+=24}
  geo.attributes.position.needsUpdate=true;geo.setDrawRange(0,storm?2400:490)
  if(s.delivery){
   if(driver.render(car.root,c,dt))return
   const lens=follow(dt,c,zoom)
   gl.render(world,lens)
   return
  }
  const h=zoom*(inside?.56:s.ride?1.25:.92),w=h*innerWidth/innerHeight
  Object.assign(cam,{left:-w,right:w,top:h,bottom:-h});cam.updateProjectionMatrix()
  cam.position.set(p.x,34,p.z+39);cam.lookAt(p.x,0,p.z);gl.render(world,cam)
 }
 const archive=new T.Scene(),lens=new T.OrthographicCamera(-4,4,3,-3,.1,100)
 archive.background=new T.Color(0x193240)
 archive.add(new T.HemisphereLight(0xeafaff,0xb09a88,2))
 const key=new T.DirectionalLight(0xffd4ad,2.8);key.position.set(4,6,3);archive.add(key)
 const showroom=new T.PerspectiveCamera(37,1,.1,100)
 let demo
 function inspect(s,angle,pitch,r,dt){
  if(!demo){
   demo=truck(true);archive.add(demo.root)
   const floor=new T.Mesh(new T.CircleGeometry(4.2,64),new T.MeshStandardMaterial({color:0x38505b}))
   floor.rotation.x=-Math.PI/2;archive.add(floor)
   const lamp=new T.PointLight(0xffad57,9,6);lamp.position.set(-3,2,1);archive.add(lamp)
  }
  demo.animate(s.t,0,0,s.lights);demo.rig(s,item(s),dt)
  showroom.position.set(Math.sin(angle)*r*Math.cos(pitch),1.12+r*Math.sin(pitch),Math.cos(angle)*r*Math.cos(pitch))
  showroom.aspect=innerWidth/innerHeight;showroom.updateProjectionMatrix();showroom.lookAt(0,1.1,0)
  gl.render(archive,showroom)
 }
 const models=['hero','survivor','walker','runner','brute','pickup','food','fuel','wood','med','ammo','lodge','clinic','mill','market','station','radio','pine']
 let idx=0,display,elapsed=0
 function cycle(dir){
  idx=(idx+dir+models.length)%models.length
  if(display)releaseGroup(display.root)
  const k=models[idx]
  display=idx<5?actor(k,1):idx===5?truck():{root:idx<11?crate(k):k==='pine'?pine(0):building(k)}
  archive.add(display.root);elapsed=0
 }
 function preview(dt){
  if(!display)cycle(0)
  elapsed+=dt
  if(idx<5)display.animate(elapsed,2,0)
  if(idx===5)display.animate(elapsed,2,.2,true)
  display.root.rotation.y=.55+elapsed*.4
  const h=idx<5?1.85:idx===5?3.8:idx<11?1.18:8.9
  const w=h*innerWidth/innerHeight
  Object.assign(lens,{left:-1.37*w,right:.63*w,bottom:-h,top:h});lens.updateProjectionMatrix()
  lens.position.set(0,9+h*.43,24);lens.lookAt(0,h*.43,0);gl.render(archive,lens)
  return (idx+1)+' / '+models.length+' · '+models[idx]
 }
 return {draw,fx,farm,controls:driver?.controls,inspect,cycle,preview,dispose:()=>{driver?.dispose();releaseGroup(archive);sun.shadow.dispose();releaseGroup(world)}}
}
