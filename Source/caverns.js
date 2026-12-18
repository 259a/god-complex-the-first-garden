import * as T from 'three'
import {random,clamp} from './world.mjs'

// Chambers and passages share one signed distance field. The same zero
// contour is cut into the ceiling, floor and wall courses at tile edges.
export function cavern(world,seed,mine=false,embedded=false){
 const {sin,cos,hypot,PI,atan2,max,min,floor}=Math,r=random(seed^(mine?0xad3021:0x514552)),pick=a=>a[floor(r()*a.length)]
 const root=new T.Group(),Y=embedded?0:3.2,oldFog=world.fog,oldSky=world.background
 root.position.y=Y;world.add(root)
 if(!embedded){
 world.background=new T.Color(mine?0x241c24:0x101e32)
 world.fog=new T.FogExp2(world.background,.041)
 const hemi=new T.HemisphereLight(0xbad6ff,0xb69487,1.03),key=new T.DirectionalLight(0xd6edff,1)
 key.position.set(-5,7,2);root.add(hemi,key)
 }
 const rooms=[],paths=[],ores=[],lights=[],obstacles=[],dust=[],batches=new Map()
 const room=(x,z,w)=>{let p={x,z,w};rooms.push(p);return p}
 function link(a,b,w){
  const u=b.x-a.x,v=b.z-a.z,L=hypot(u,v)
  paths.push({x:a.x,z:a.z,u:u/L,v:v/L,L,w})
 }
 const wings={}
 let first=room(0,0,3.5),prev=first
 for(let n=1;n<=3;n++){
  const hub=room(n===1?0:r()*7-3.5,n*16+r()*2,4.2+r()*1.7)
  link(prev,hub,mine?2.38:1.85+r()*.64)
  for(const side of [-1,1]){
   const wing=room(side*(13+5*r()),hub.z+8*r()-4,3.45+r()*2.5)
   link(hub,wing,1.65+r()*.44)
   if(n>1&&r()<.54)link(wings[side],wing,1.62)
   wings[side]=wing
   if(n===1&&side>0||r()<.6){
    const spur=room(wing.x+side*(8+4*r()),wing.z+(r()<.5?-1:1)*(5+3*r()),3.4+r()*1.55)
    link(wing,spur,1.6)
   }
  }
  prev=hub
 }
 const phase=r()*6.28
 function field(x,z){
  let f=-1e3
  for(const p of rooms)f=max(f,p.w-hypot(x-p.x,z-p.z))
  for(const p of paths){
   const dx=x-p.x,dz=z-p.z,l=clamp(p.u*dx+p.v*dz,0,p.L)
   f=max(f,p.w-hypot(dx-l*p.u,dz-l*p.v))
  }
  return f+(.24*sin(1.56*x+phase)*cos(z*1.73)+.33*sin(x*2-z+phase)+.13*cos(z*3+x*2))*(mine?.37:1)
 }
 // Clamp only the vestibule. A lateral spur can extend farther back.
 function clearance(x,z){
  const d=field(x,z)
  if(!embedded||Math.abs(x)>6||z>5)return d
  return max(min(d,z+1.5),min(1.5-Math.abs(x),-z+1))
 }
 const solid=(x,z)=>!Number.isFinite(x+z)||clearance(x,z)<.43||obstacles.some(b=>hypot(x-b.x,z-b.z)<b.r+.21)
 const obstacle=(x,z,r)=>obstacles.push({x,z,r})
 const M=new T.Object3D(),color=new T.Color()
 function part(type,x,y,z,w,h,d,c,yaw=0,roll=0,pitch=0){
  M.position.set(x,y,z);M.scale.set(w,h,d);M.rotation.set(pitch,yaw,roll,'YXZ');M.updateMatrix()
  if(!batches.has(type))batches.set(type,[])
  batches.get(type).push([M.matrix.clone(),c])
 }
 const box=(...a)=>part('box',...a),stone=(...a)=>part('rock',...a)
 function glow(x,y,z,c,power){lights.push({x,y,z,c:new T.Color(c),power})}
 function blockFrame(x,z,a,width,gate=false){
  const post=gate?0x68504a:0x764428
  for(let side of [-1,1]){
   const X=x+width*side*cos(a),Z=z-width*side*sin(a)
   box(X,1.26,Z,.24,2.52,.25,post,a)
   obstacle(X,Z,.157)
   for(const y of [.2,2.17])box(X,y,Z,.284,.14,.289,0x39343b,a)
   box(X-.24*side*cos(a),2.2,Z+.24*side*sin(a),.155,.94,.194,0x975834,a,-side*.85)
  }
  box(x,2.59,z,width*2+.56,.25,.3,post,a)
  for(let n=0;n<4;n++)box(x,2.385+n*.059,z,.028,.059,.028,0x353238)
  const c=gate?0x86ebff:0xffbd4f
  part('lit',x,2.198,z,.165,.253,.165,c,a)
  for(let k of [-1,1])box(x,2.198+k*.146,z,.22,.057,.22,0x3b3537,a)
  glow(x,1.88,z,c,4.3)
 }
 if(!embedded){
 blockFrame(0,-1.92,0,1.29,true)
 part('lit',0,1.22,-2.102,2.46,2.44,.056,0x83cfed)
 for(let k=-4;k<=4;k++)obstacle(k*.3,-2.1,.185)
 }
 glow(0,1.21,-1.97,0x62caff,6)
 // Narrow gauge iron rails, individually weathered sleepers and braces.
 for(const [i,p] of paths.entries()){
  if(!mine||p.w<2&&i%2)continue
  const {x,z,u,v,L,w}=p,a=atan2(u,v)
  for(let k of [-1,1])box(x+L*.5*u+k*.446*v,.074,z+L*.5*v-k*.446*u,.061,.094,L,0x80787b,a)
  for(let j=.4;j<L;j+=.69)box(x+u*j,.017,z+v*j,1.39,.064,.196,pick([0x65402c,0x76442a,0x513528]),a+.052*r())
  for(let j=i===0?3.35:5;j<L-2;j+=4.72)blockFrame(x+u*j,z+v*j,a,w-.49)
 }
 const minerals=[['Malachite',0x38edba],['Amethyst',0xc78dff],['Sunstone',0xffab48],['Aquamarine',0x5fc7ff]]
 for(const [i,p] of rooms.entries()){
  if(!i)continue
  // A deposit sits along a clear radial approach just inside each chamber.
  let a=r()*6.283,best=-1e4
  for(let j=0;j<18;j++){
   const angle=j*.349,bx=p.x+(p.w-.72)*sin(angle),bz=p.z+(p.w-.72)*cos(angle)
   const score=r()*.42-Math.abs(field(bx,bz)-.89)-(solid(bx,bz)?30:0)
   if(score>best){best=score;a=angle}
  }
  const x=p.x+(p.w-.72)*sin(a),z=p.z+(p.w-.72)*cos(a),[name,c]=pick(minerals)
  const g=new T.Group();g.position.set(x,0,z);root.add(g)
  const gem=new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.66,roughness:.29,flatShading:true})
  const quartz=new T.CylinderGeometry(.026,.14,1,5)
  for(let j=-3;j<=3;j++){
   const crystal=new T.Mesh(quartz,gem),h=.59+r()*.6-.12*Math.abs(j)
   crystal.position.set(j*.091,h*.42,r()*.24-.12)
   crystal.rotation.set(.73*r()-.36,r()*2,-.19*j)
   crystal.scale.y=h;g.add(crystal)
  }
  glow(x,.8,z,c,2.7)
  stone(x,.112,z,.73,.34,.65,0x635768,a)
  obstacle(x,z,.41)
  ores.push({x,z,name,taken:false,collect(){if(this.taken)return false;g.visible=false;this.taken=true;return true}})
  for(let j=0;j<7;j++){
   const u=p.x+(r()-.5)*p.w,v=p.z+(r()-.5)*p.w
   dust.push(u,.3+r()*2.2,v)
  }
  if(mine&&i%2){
   const X=p.x-sin(a)*(p.w-1.38),Z=p.z-cos(a)*(p.w-1.38)
   if(!solid(X,Z)){
    obstacle(X,Z,.62)
    box(X,.48,Z,.88,.84,.85,0x976339,a)
    for(const side of [-1,1]){
     box(X,.48+side*.386,Z,.97,.093,.968,0x593729,a)
     box(X+.45*sin(a)*side,.48,Z+.45*cos(a)*side,.09,1.08,.07,0xc68b57,a,.765)
    }
   }
  }
 }
 // Vertex light baking keeps long galleries inexpensive and avoids a
 // separate point-light shader for every torch and crystal.
 const vertices=[],tints=[],base=new T.Color()
 function vertex(p){
  const {x,y,z}=p
  vertices.push(x,y,z)
  color.copy(base)
  for(const lamp of lights){
   const dx=lamp.x-x,dz=lamp.z-z
   if(Math.abs(dx)>8||Math.abs(dz)>8)continue
   const ds=dx*dx+dz*dz+(lamp.y-y)**2
   const power=.142*lamp.power*max(0,1/(1+ds)-.0154)
   color.r+=lamp.c.r*power;color.g+=lamp.c.g*power;color.b+=lamp.c.b*power
  }
  tints.push(color.r,color.g,color.b)
 }
 const rock=mine?[0x624842,0x684f47,0x574037,0x544043]:[0x374456,0x455165,0x3b485b,0x3f3d57]
 const soil=mine?[0x775845,0x765343,0x674e45]:[0x444c59,0x444f61,0x48505f]
 const head=p=>({...p,y:3.15+clamp(p.f,0,4.85)*.72+.19*sin(p.x*2.33+p.z*1.787)})
 function wall(p,q){
  const edge=(v,l)=>{
   const offset=sin(v.x*5-v.z*3+l*9)*.125
   return {x:v.x+offset,z:v.z+.88*offset,y:head(v).y*l*.25}
  }
  let a=p,b=q
  for(let j=1;j<=4;j++){
   const c=j===4?head(p):edge(p,j),d=j===4?head(q):edge(q,j)
   base.set(pick(rock)).multiplyScalar([0,.58,1.11,.94,.75][j])
   vertex(a);vertex(b);vertex(c);vertex(b);vertex(c);vertex(d)
   a=c;b=d
  }
  if(r()<.16){
   const h=.26+r()*.74
   part('spike',p.x,head(p).y-.24*h,p.z,.234,h,.198,pick(rock),r()*4,PI)
  }
 }
 function tri(a,b,c){
  const t=[a,b,c],clip=[],edge=[]
  for(let i=0;i<3;i++){
   let p=t[i],q=t[(i+1)%3]
   if(p.f>0)clip.push(p)
   if((p.f>0)!==(q.f>0)){
    const f=p.f/(p.f-q.f),m={x:p.x+(q.x-p.x)*f,z:p.z+(q.z-p.z)*f,y:0,f:0}
    edge.push(m);clip.push(m)
   }
  }
  if(edge.length)wall(...edge)
  for(let k=2;k<clip.length;k++){
   const p=clip[0],q=clip[k-1],v=clip[k]
   base.set(pick(soil)).multiplyScalar(.51+.48*clamp((p.f+q.f+v.f)/5))
   vertex(p);vertex(q);vertex(v)
   base.set(pick(rock)).multiplyScalar(.57)
   vertex(head(p));vertex(head(v));vertex(head(q))
  }
 }
 // z=-1.5 coincides with a full grid row. Match the linear contour
 // intersections exactly and leave a three metre by 2.75 metre aperture.
 function portal(a,b){
  if(a.f<=0&&b.f<=0)return
  if(a.f<=0||b.f<=0){
   const point={x:a.x+(b.x-a.x)*a.f/(a.f-b.f),y:0,z:-1.5,f:0}
   if(a.f<=0)a=point
   else b=point
  }
  const bottom=a.x>=-1.5&&b.x<=1.5?2.75:0
  const c=head(a),d=head(b)
  a={...a,y:bottom};b={...b,y:bottom}
  base.set(rock[1])
  vertex(a);vertex(b);vertex(c);vertex(b);vertex(c);vertex(d)
 }
 let last
 for(let j=-12;j<=98;j++){
  const row=[]
  for(let i=-52;i<=52;i++){
   const x=i*.75,z=j*.75,f=field(x,z)
   row.push({x,z,y:0,f})
   if(embedded&&z<=-1.5&&Math.abs(x)<=6){
    if(z===-1.5)portal(row[row.length-2],row[row.length-1])
    continue
   }
   if(last&&row.length>1){
    const k=row.length-1
    tri(last[k-1],last[k],row[k])
    tri(last[k-1],row[k],row[k-1])
   }
   if(f<.4||hypot(x,z)<2.8)continue
   if(f<1.2&&r()<.19){
    const s=.075+r()*.18
    stone(x,.035,z,s,s*.59,s*.91,pick(rock),r()*5)
   }
   if(!mine&&f<1.4&&r()<.05){
    const light=pick([0x55b9be,0x5bd8ec,0xd587f4])
    for(let m=0;m<4;m++){
     const X=x+r()*.45,Z=z+r()*.45,h=.13+r()*.23
     box(X,h*.5,Z,.035,h,.035,0xe8d3a1)
     part('cap',X,h,Z,h*.418,h*.257,h*.418,light)
    }
    glow(x,.45,z,light,1.37)
   }
  }
  last=row
 }
 const shell=new T.BufferGeometry()
 shell.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 shell.setAttribute('color',new T.Float32BufferAttribute(tints,3))
 root.add(new T.Mesh(shell,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})))
 for(const [type,list] of batches){
  const geom=type==='rock'||type==='cap'?new T.IcosahedronGeometry(1,0):type==='spike'?new T.ConeGeometry(1,1,5):new T.BoxGeometry()
  const material=type==='lit'||type==='cap'?new T.MeshBasicMaterial():new T.MeshStandardMaterial({flatShading:true})
  const mesh=new T.InstancedMesh(geom,material,list.length)
  for(const [i,[matrix,c]] of list.entries()){mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.set(c))}
  root.add(mesh)
 }
 const motes=new T.BufferGeometry(),pos=new T.Float32BufferAttribute(dust,3)
 motes.setAttribute('position',pos)
 root.add(new T.Points(motes,new T.PointsMaterial({color:mine?0xffce8e:0x95ffee,size:.039,transparent:true,opacity:.61,depthWrite:false,blending:T.AdditiveBlending})))
 function update(t){
  for(let i=0;i<pos.count;i++){
   pos.setX(i,dust[i*3]+sin(t*.62+i)*.24)
   pos.setY(i,dust[i*3+1]+cos(t*.75-i)*.23)
  }
  pos.needsUpdate=true
 }
 function dispose(){
  const seen=new Set()
  root.traverse(m=>{
   if(m.isInstancedMesh)m.dispose()
   for(const item of [m.geometry,m.material])if(item&&!seen.has(item)){seen.add(item);item.dispose()}
  })
  root.removeFromParent()
  if(!embedded){world.fog=oldFog;world.background=oldSky}
 }
 return {solid,field:clearance,update,dispose,ores}
}


