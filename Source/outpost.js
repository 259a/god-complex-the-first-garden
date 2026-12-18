import {room} from './rooms.js'
import * as T from 'three'

// A radial trading village fits within a 22 m streaming cell margin. Heights
// and routes are sampled once. Animation never queries unloaded terrain.
export function outpost(group,h,x,z,seed,biome){
 let state=(seed^Math.imul(Math.round(x),73856093)^Math.imul(Math.round(z),19349663))>>>0
 const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
 const choose=list=>list[Math.floor(rand()*list.length)]
 const themes={
  polar:[0xb2c6cf,0xf2f8ff,0x47627f,0xb03732,0x447da2,0xe3a94c],
  forest:[0xad9b7c,0x526744,0x3b4b3e,0xea9848,0xd66a45,0xe8deb8],
  arid:[0xd59a65,0xb95c36,0x8b4331,0xf6d19a,0xd8885a,0xeaaf5d],
  tropical:[0xccaa73,0xc88638,0x85512c,0xdf6a51,0x4ab395,0xf1c653],
  alpine:[0x919296,0x47787a,0x893933,0xffe9c1,0xd87042,0xf0cc82]
 }
 const [rock,roof,trim,...paint]=themes[biome]||themes.forest
 const oak=0x644331,dark=0x342d35,brass=0xeeac40,ivory=0xffe8c2,red=0xc7422c
 const pi=Math.PI,tau=2*pi,phi=rand()*tau
 const hutCount=8,angle=i=>phi+i*tau/hutCount,cos=Math.cos,sin=Math.sin
 const surface=(u,v)=>h(x+u,z+v)
 const root=new T.Group();root.position.set(x,0,z);group.add(root)
 const obj=new T.Object3D(),color=new T.Color()
 // All geometry is local to the settlement, avoiding precision loss far from origin.
 const blocks=[],rounds=[],lights=[],areas=[]
 root.userData.floorPad={x,z,areas}
 function pad(u,v,a,w,d,y){areas.push({x:x+u,z:z+v,c:cos(a),s:sin(a),w:w*.5,d:d*.5,y})}
 function emit(dst,u,y,v,w,l,d,c,a=0,r=0,p=0){
  dst.push([u,y,v,w,l,d,c,a,r,p])
 }
 function set(mesh,i,u,y,v,w,l,d,col,a=0,r=0,p=0){
  obj.position.set(u,y,v);obj.scale.set(w,l,d);obj.rotation.set(p,a,r,'YXZ');obj.updateMatrix()
  mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,color.set(col))
 }
 function bake(items,shape,material){
  const mesh=new T.InstancedMesh(shape,material||new T.MeshStandardMaterial({flatShading:true}),items.length)
  mesh.castShadow=mesh.receiveShadow=!material
  for(let i=0;i<items.length;i++)set(mesh,i,...items[i])
  root.add(mesh)
  return mesh
 }
 function local(u,v,a,y){
   const ca=cos(a),sa=sin(a)
   return (dst,dx,dy,dz,w,l,d,c,r=0,p=0,yaw=0)=>emit(dst,u+ca*dx+sa*dz,y+dy,v-sa*dx+ca*dz,w,l,d,c,a+yaw,r,p)
 }
 function foundation(u,v,a,w,d){
  const ca=cos(a),sa=sin(a)
  let base=.8,low=Infinity
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
   const y=surface(u+ca*w*i*.25+sa*d*j*.25,v-sa*w*i*.25+ca*d*j*.25)
   base=Math.max(base,y+.18);low=Math.min(low,y)
  }
  const part=local(u,v,a,base)
  const depth=base-Math.max(-2,low)+.4
  if(low<.35||biome==='tropical'){
    for(let k of [-1,1])for(let j of [-1,0,1]){
     part(rounds,w*.422*k,-depth*.5,d*.393*j,.24,depth,.24,oak)
    }
    part(blocks,0,-.34,0,w,.45,d,oak)
  }else part(blocks,0,-depth*.5,0,w-.1,depth-.1,d-.1,rock)
  part(blocks,0,-.096,0,w,.192,d,biome==='arid'?rock:oak)
  pad(u,v,a,w,d,base);return base
 }
 const deck=foundation(0,0,phi,8.35,8.35)
 const routes=[],smokestacks=[]
 let mill
 for(let i=0;i<hutCount;i++){
  const a=angle(i),r=14+rand()*1.9,u=sin(a)*r,v=cos(a)*r
  const b=a+pi,w=4.51+rand()*.91,d=4.53,base=foundation(u,v,b,w+.63,d+.71),part=local(u,v,b,base)
  // Rounded stairs meet the central deck. Raise neighboring steps on sharp ridges.
  const end=r-d*.5-.23,count=Math.ceil((end-3.95)/.6),route=[]
  for(let j=0;j<=count;j++){
    const t=j/count,q=3.95+t*(end-3.95),px=q*sin(a),pz=q*cos(a)
    const floor=surface(px,pz)
    route.push({u:px,v:pz,y:Math.max(floor+.16,deck+(base-deck)*t,.47),floor})
  }
  for(let j=1;j<=count;j++)route[j].y=Math.max(route[j].y,route[j-1].y-.36)
  for(let j=count;j>0;j--)route[j-1].y=Math.max(route[j-1].y,route[j].y-.36)
  routes.push(route)
  for(let j=0;j<=count;j++){
    const p=route[j],rise=p.y-p.floor,board=rise>.84||p.floor<.49
    const l=board?.2:Math.max(.22,rise+.11)
    pad(p.u,p.v,a,1.78,.636,p.y)
    emit(blocks,p.u,p.y-l*.5,p.v,1.78,l,.636,board?(j%2?0x95653a:0xa37443):rock,a)
    if(board&&j%3===0)for(let k of [-1,1]){
      const depth=Math.min(rise+1,Math.max(1,p.y+2))
      emit(rounds,p.u+k*.78*cos(a),p.y-depth*.5+.3,p.v-k*.78*sin(a),.137,depth+.6,.137,oak)
    }
    if(j===count-2){
      const lx=p.u+1.07*cos(a),lz=p.v-1.07*sin(a)
      emit(rounds,lx,p.y+.63,lz,.117,2.16,.117,oak)
      emit(lights,lx,p.y+1.87,lz,.37,.525,.37,0xffbe45,a)
      emit(blocks,lx,p.y+2.15,lz,.474,.103,.474,trim,a)
    }
  }
  if(i===0){
   // Mill body, stone courses, balcony, glazed lookout and four animated sails.
   mill={u:u+sin(b)*2.51,v:v+cos(b)*2.51,y:base+5.57,b}
   room(root,(...args)=>part(blocks,...args),u,base,v,b,3.61,2.2,3.61,ivory,true)
   for(let j=1;j<4;j++){
    const width=4.14-j*.44
    part(rounds,0,.81+j*1.58,0,width,1.65,width,j%2?ivory:0xe3c292)
    part(rounds,0,.13+j*1.58,0,width+.06,.19,width+.06,trim)
   }
   part(blocks,0,2.16,0,3.95,.14,3.95,trim)
   part(rounds,0,6.41,0,4,.22,4,oak)
   for(let j=0;j<8;j++){
    const ang=pi*j/4
    part(blocks,sin(ang)*1.4,7,cos(ang)*1.4,.137,1.33,.137,oak)
   }
   part(lights,0,7,0,1.92,1.04,1.92,0xffb735)
   for(let j=0;j<5;j++)part(rounds,0,7.68+j*.31,0,4.55-j*.84,.36,4.55-j*.84,j===4?brass:roof)
   part(rounds,0,9.63,0,.1,1.4,.1,oak)
   part(blocks,.51,10,0,.97,.51,.036,red)
   part(blocks,0,5.57,1.813,.54,.54,1.41,oak)
   continue
  }
  const tall=2.93+rand()*.54,wall=choose(paint),tile=biome==='polar'?roof:choose([roof,roof,trim])
  room(root,(...args)=>part(blocks,...args),u,base,v,b,w,tall,d,wall)
  for(let k of [-1,1]){
   for(let j of [-1,1])part(blocks,k*w*.49,tall*.5,j*d*.493,.17,tall,.158,trim)
   if(k<0)part(blocks,0,tall*.15,k*d*.5,w,.156,.111,trim)
   part(blocks,0,tall-.135,k*d*.5,w,.188,.154,trim)
   const dx=k*w*.309
   part(blocks,dx,1.68,d*.51,1.07,1.34,.137,trim)
   part(lights,dx,1.68,d*.532,.852,1.143,.067,0xffbc56)
   part(blocks,dx,1.68,d*.548,.061,1.153,.066,oak)
   part(blocks,dx,1.68,d*.548,.882,.061,.066,oak)
   part(blocks,dx,1.016,d*.545,1.121,.126,.348,oak)
   part(blocks,k*w*.506,1.64,0,.106,1.23,1.42,trim)
   part(lights,k*w*.52,1.64,0,.057,1.073,1.218,0xffcf75)
   part(blocks,k*w*.526,1.64,0,.077,1.13,.087,oak)
  }
  if(biome==='arid'){
    part(blocks,0,tall+.181,0,w+.404,.391,d+.438,tile)
    for(let j=-2;j<=2;j++)part(blocks,j*.91,tall+.6,0,.49,.542,d+.18,wall)
    part(rounds,0,tall+.907,0,2.34,.583,2.34,0xdfac6f)
    part(rounds,0,tall+1.271,0,1.67,.316,1.67,ivory)
  }else{
   const pitch=biome==='alpine'||biome==='polar'?.73:.527
   const rise=w*.5*Math.tan(pitch)
   for(let j=0;j<4;j++)part(blocks,0,tall+(j+.5)*rise/4,0,w*(1-j*.25),rise*.257,d,wall)
   for(let k of [-1,1]){
    part(blocks,k*w*.267,tall+rise*.516,0,w*.553/cos(pitch)+.183,.247,d+.92,tile,-k*pitch)
    part(blocks,k*w*.268,tall+rise*.511,d*.5+.47,w*.553/cos(pitch)+.24,.15,.121,trim,-k*pitch)
   }
   part(blocks,0,tall+rise+.22,0,.294,.259,d+1.03,trim)
   if(biome!=='tropical'){
    part(blocks,1.182,tall+rise,-.94,.565,1.95,.586,rock)
    part(blocks,1.182,tall+rise+.904,-.94,.738,.229,.756,trim)
    smokestacks.push([u+cos(b)*1.182-sin(b)*.94,base+tall+rise+1,v-sin(b)*1.182-cos(b)*.94])
   }
  }
 }
 // Diagonal stalls leave eight separate door-to-market paths.
 for(let i=0;i<4;i++){
   const b=phi+i*pi/2+pi*.125,part=local(sin(b)*3.03,cos(b)*3.03,b+pi,deck)
   const fabric=[red,0x298075,0x3f6598,0xd68a28][i]
   part(blocks,0,.469,0,2.59,.931,1.11,oak)
   part(blocks,0,.971,0,2.744,.107,1.207,0xcb8f4c)
   for(let k of [-1,1])part(rounds,k*1.173,1.4,-.34,.106,2.86,.106,oak)
   for(let j=-3;j<=3;j++){
    const cloth=j%2?ivory:fabric
    part(blocks,j*.427,2.62,0,.428,.093,1.99,cloth,0,.195)
    part(blocks,j*.427,2.28,.945,.428,.301,.073,cloth)
    part(rounds,j*.313,1.128,0,.29,.19,.29,choose([brass,red,0x88a848,ivory]))
   }
 }
 const plaza=local(0,0,phi,deck)
 plaza(rounds,0,.212,0,2.17,.412,2.17,rock)
 plaza(rounds,0,.434,0,1.882,.071,1.882,0x329aaf)
 plaza(rounds,0,1.24,0,.273,1.73,.273,trim)
 plaza(rounds,0,1.972,0,.967,.218,.967,brass)
 plaza(lights,0,2.39,0,.579,.65,.579,0xffdf66)
 const lit=new T.MeshBasicMaterial()
 bake(blocks,new T.BoxGeometry());bake(rounds,new T.CylinderGeometry(.5,.5,1,8));bake(lights,new T.BoxGeometry(),lit)
 const moving=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({flatShading:true}),200)
 moving.instanceMatrix.setUsage(T.DynamicDrawUsage);moving.castShadow=moving.receiveShadow=true
 moving.boundingSphere=new T.Sphere(new T.Vector3(0,deck,0),36)
 root.add(moving)
 const residents=routes.map((_,i)=>({coat:choose([...paint,red,0x367478]),offset:rand()*6,speed:.18+rand()*.11,hat:i%2?brass:trim}))
 let last=-Infinity,lastHour=-1
 function update(t,hour){
  if(last===t&&lastHour===hour)return
  last=t;lastHour=hour
  const light=Math.max(0,Math.min(1,(Math.abs(hour-12)-4.84)*.84))
  lit.color.setScalar(.24+light*1.2)
  let n=0
  const draw=(...a)=>set(moving,n++,...a)
  for(let j=0;j<4;j++){
   const roll=t*.86+pi*.5*j,dx=-sin(roll),dy=cos(roll),b=mill.b
   const blade=(along,across,w,l,d,col)=>{
    let p=along*dx+across*dy
    draw(mill.u+p*cos(b),mill.y+along*dy-across*dx,mill.v-p*sin(b),w,l,d,col,b,roll)
   }
   blade(2,0,.177,4.1,.148,oak)
   blade(2.56,.482,.803,2.862,.093,ivory)
   blade(3.819,.482,.82,.325,.106,red)
   blade(1.466,.482,.82,.073,.106,trim)
  }
  draw(mill.u,mill.y,mill.v,.5,.5,.48,brass,mill.b,t*.86)
  for(let j=0;j<residents.length;j++){
   const a=angle(j),r=residents[j],path=routes[j]
   if(hour<5.4+r.offset*.147||hour>19.3+r.offset*.148)continue
   const cycle=t*r.speed+r.offset,rate=.5+.5*cos(cycle)
   const at=rate*(path.length-1),i=Math.min(path.length-2,Math.floor(at)),f=at-i
   const p=path[i],q=path[i+1],u=p.u+(q.u-p.u)*f,y=p.y+(q.y-p.y)*f,v=p.v+(q.v-p.v)*f
   const b=sin(cycle)>0?a+pi:a,gait=sin(rate*39)*Math.abs(sin(cycle)),lift=Math.abs(gait)*.043
   draw(u,y+.866+lift,v,.426,.55,.329,r.coat,b)
   draw(u,y+1.29+lift,v,.347,.355,.344,j%2?0xc57c48:0xf4b57a,b)
   draw(u,y+1.466+lift,v,.519,.091,.5,r.hat,b)
   draw(u,y+1.56+lift,v,.362,.118,.378,r.hat,b)
   for(let k of [-1,1]){
    draw(u+cos(b)*k*.107+sin(b)*k*gait*.116,y+.331,v-sin(b)*k*.107+cos(b)*k*gait*.116,.151,.622,.18,dark,b,0,-k*gait*.47)
    draw(u+cos(b)*k*.271-sin(b)*k*gait*.11,y+.866+lift,v-sin(b)*k*.271-cos(b)*k*gait*.11,.116,.453,.129,r.coat,b,0,k*gait*.57)
   }
  }
  for(const [u,y,v] of smokestacks)for(let i=0;i<3;i++){
   const k=(t*.29+i/3+Math.abs(u)*.14)%1,w=.082+.41*sin(k*pi)
   draw(u+k*k*1.28,y+k*2.7,v+k*.24,w,w,w,0xb3b3ad,t*.3,k*2)
  }
  moving.count=n;moving.instanceMatrix.needsUpdate=moving.instanceColor.needsUpdate=true
 }
 update(0,12)
 return update
}

