import * as T from 'three'
import {random} from './world.mjs'

const noise=`
float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));q+=dot(q,q.yzx+19.19);return fract((q.x+q.y)*q.z);}
float n(vec2 p){
 vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
 return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
}
`
export function valley(scene){
 const r=random(8391),{PI,sin,cos,hypot,abs}=Math,tau=PI*2,pick=a=>a[Math.floor(r()*a.length)]
 const clock={value:0},stone=0xce7842,oak=0x754022,cedar=0x995736,pine=0x16464a,ivory=0xffe6aa,brick=0xb63622,ink=0x34232b,teal=0x357074
 const sky=new T.Mesh(new T.SphereGeometry(1,32,22),new T.ShaderMaterial({
  uniforms:{clock},side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 v;void main(){v=position;gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;}`,
  fragmentShader:`varying vec3 v;uniform float clock;
  ${noise}
  void main(){
   vec3 d=normalize(v);float y=max(0.,d.y);
   float dist=length(d-normalize(vec3(.459,.238,-1.)));
   vec3 c=mix(vec3(1.,.416,.177),vec3(1.,.731,.381),smoothstep(.01,.134,y));
   c=mix(c,vec3(.053,.371,.455),smoothstep(.087,.539,y));
   c=mix(c,vec3(.019,.134,.239),smoothstep(.535,1.,y));
   c+=vec3(.81,.386,.12)*exp(-dist*6.);
   c+=vec3(.89,.781,.45)*(1.-smoothstep(.061,.064,dist));
   vec2 p=d.xz/(y+.082)*1.4+vec2(.005*clock,0.);
   float h=n(p)+.53*n(p*2.4)+.23*n(p*5.1);
   float cloud=smoothstep(1.086,1.126,h)*smoothstep(.046,.215,y);
   c=mix(c,mix(vec3(1.,.759,.481),vec3(.764,.772,.735),smoothstep(1.13,1.5,h)),cloud*.86);
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`
 }))
 sky.frustumCulled=false;sky.renderOrder=-100
 scene.background=new T.Color(0xffc885)
 scene.fog=new T.FogExp2(0xffc082,.0064)
 const sun=new T.DirectionalLight(0xffdb99,2.18)
 sun.position.set(30,35,-57);sun.castShadow=true
 sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.024;sun.shadow.bias=-.00018
 Object.assign(sun.shadow.camera,{left:-53,right:53,bottom:-49,top:49,near:1,far:150})
 sun.shadow.camera.updateProjectionMatrix()
 scene.add(sky,sun,new T.HemisphereLight(0xfff5df,0xe59b78,1.47))
 const ground=new T.Mesh(new T.PlaneGeometry(545,545).rotateX(-PI/2),new T.MeshStandardMaterial({roughness:1}))
 ground.position.y=-.022;ground.receiveShadow=true;scene.add(ground)
 ground.material.onBeforeCompile=sh=>{
  sh.vertexShader='varying vec2 soil;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsoil=position.xz;')
  sh.fragmentShader=noise+'varying vec2 soil;\n'+sh.fragmentShader.replace('#include <color_fragment>',`
  vec2 p=soil;
  float dust=n(p*.44)*.52+n(p*3.)*.33+n(p*32.)*.15;
  float prairie=n(p*.13)+.24*dust;
  float road=min(abs(p.y-3.+.26*sin(p.x*.4)),min(abs(abs(p.x)-24.6),abs(p.x-2.-2.*sin(p.y*.21))));
  float yard=length(max(abs(p-vec2(17.,16.))-5.9,0.));
  road=min(road,min(abs(p.y-75.),min(abs(abs(p.x)-107.6),abs(p.x-24.6))));
  vec3 earth=mix(vec3(.223,.256,.063),vec3(.58,.353,.108),smoothstep(.246,.867,prairie));
  earth=mix(earth,vec3(.489,.228,.08),1.-smoothstep(0.,.87,yard));
  earth=mix(earth,vec3(.819,.462,.164),1.-smoothstep(1.08,1.63,road+.77*(dust-.49)));
  float rut=abs(road-.721);
  earth*=.698+.61*dust-.13*(1.-smoothstep(.04,.136,rut));
  diffuseColor.rgb=earth;`)
 }
 let millOpen=false
 const blocked=[],collide=(x,z,w,d)=>blocked.push([x,z,w/2+.185,d/2+.185])
 const range={}
 function solid(x,z){
  if(range.extra?.(x,z))return true
  if(millOpen&&abs(x+18)<3.35&&abs(z+26)<3.35)return true
  if(abs(x)>132||abs(z)>104)return true
  for(const b of blocked)if(abs(x-b[0])<b[2]&&abs(z-b[1])<b[3])return true
  return false
 }
 const o=new T.Object3D(),batches=[],rotor=new T.Group()
 function parts(g,group=scene,vegetation=false){
  const list=[]
  batches.push(()=>{
   const m=new T.MeshStandardMaterial({flatShading:true})
   if(vegetation)m.onBeforeCompile=sh=>{
    sh.uniforms.clock=clock
    sh.vertexShader='uniform float clock;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x+=.35*(position.y+.5)*sin(dot(instanceMatrix[3].xz,vec2(.47,.37))+clock*2.45);')
   }
   const inst=new T.InstancedMesh(g,m,list.length)
   const c=new T.Color()
   list.forEach(([matrix,color],i)=>{inst.setMatrixAt(i,matrix);inst.setColorAt(i,c.set(color))})
   inst.castShadow=!vegetation;inst.receiveShadow=true;group.add(inst)
  })
  return (x,y,z,w,h,d,color,roll=0,pitch=0,yaw=0)=>{
   o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(pitch,yaw,roll,'YXZ');o.updateMatrix()
   list.push([o.matrix.clone(),color])
  }
 }
 const box=parts(new T.BoxGeometry()),rock=parts(new T.DodecahedronGeometry(.5)),round=parts(new T.CylinderGeometry(.5,.5,1,12)),tuft=parts(new T.ConeGeometry(.5,1,4),scene,true)
 const mill=new T.Group(),wheel=new T.Group()
 mill.position.set(-18,0,-26);scene.add(mill);mill.add(wheel);wheel.position.set(0,8,3.4)
 const beam=parts(new T.BoxGeometry(),mill),vane=parts(new T.BoxGeometry(),wheel)
 const tower=parts(new T.CylinderGeometry(.34,.5,1,12),mill),roof=parts(new T.ConeGeometry(.5,1,12),mill)
 tower(0,4.65,0,6,9.3,6,ivory)
 roof(0,10.9,0,5.8,3.5,5.8,brick)
 for(const y of [.35,3.5,6.5,9.1])tower(0,y,0,6.3-y*.2,.23,6.3-y*.2,cedar)
 beam(0,1.46,2.88,1.8,2.92,.29,oak)
 for(const x of [-.8,0,.8])beam(x,1.45,3.05,.084,2.9,.08,cedar)
 for(const x of [-.93,.93]){
  beam(x,5,2.29,.82,1.38,.22,pine)
  beam(x,5,2.44,.065,1.38,.1,ivory);beam(x,5,2.44,.83,.08,.1,ivory)
 }
 beam(0,8,2.63,.41,.41,1.81,ink)
 for(let i=0;i<4;i++){
  const a=i*PI/2,c=cos(a),s=sin(a)
  vane(-s*2.8,c*2.8,0,.22,5.6,.18,oak,a)
  vane(-s*3.6+c*.6,c*3.6+s*.6,0,1,4,.1,ivory,a)
  for(let j=2;j<=5.6;j+=.56)vane(-s*j+c*.55,c*j+s*.55,.08,1.14,.08,.07,brick,a)
 }
 vane(0,0,.2,.78,.78,.54,brick)
 const cliffs=parts(new T.CylinderGeometry(.41,.5,1,8))
 for(let i=0;i<65;i++){
  const a=i*tau/65,d=202+38*r(),x=d*sin(a),z=d*cos(a)
  const h=(6+r()**3*32)*(abs(a-2.72)<.17?.29:1),w=9+r()*26
  rock(x,-3,z,w*1.7,19,w*1.56,stone,.11,0,a)
  for(const [y,f,t,c] of [[0,.6,1,0x913c2f],[.6,.22,.84,0xc45332],[.82,.06,.74,0xff9c4a],[.88,.12,.72,0xb3482b]]){
   cliffs(x,h*(y+f*.5),z,w*t,h*f+.13,w*t*.853,c,0,0,a)
  }
  if(i%3===1)cliffs(x+w*.4,h*.473,z,w*.25,h*.986,w*.21,0xb95031)
 }
 // Board-and-batten barn with a gambrel roof, hay loft and weathervane.
 collide(-32,-9,12,12)
 box(-32,2.3,-9,12,4.6,12,brick)
 for(const s of [-1,1]){
  for(let i=-11;i<=11;i++){
   const h=4.6+Math.min(3.7-abs(i)*.109,9-abs(i)*.752)
   box(-32+i*.5,h/2,-9+6*s,.49,h,.12,pick([brick,0xc74329,0x972d1f]))
   box(-32+6*s,2.31,-9+i*.5,.14,4.62,.064,0x852320)
  }
  for(const j of [-1,1])box(-32+s*5.96,2.3,-9+j*5.96,.25,4.6,.25,ivory)
  for(const [x,y,w,a] of [[5.17,5.76,3.91,.983],[1.99,7.99,4.26,.215]]){
   box(-32+s*x,y,-9,w,.233,13.4,pine,-s*a)
   for(const j of [-1,1])box(-32+s*x,y,-9+j*6.72,w,.248,.12,ivory,-s*a)
  }
  box(-32+s*1.36,2,-2.88,2.68,4,.17,0x83211d)
  for(const j of [-1,1])box(-32+s*1.36,2,-2.77,.14,4.57,.09,ivory,.595*j)
  for(const x of [0,2.75])box(-32+s*x,2,-2.74,.138,4,.16,ivory)
  for(const z of [-14,-9,-4]){
   box(-32+6.11*s,2.71,z,.122,1.64,2.21,ivory)
   box(-32+6.19*s,2.71,z,.12,1.46,2.04,ink)
   box(-32+6.26*s,2.71,z,.11,1.46,.1,ivory)
  }
 }
 box(-32,4.14,-2.74,6,.24,.22,ivory)
 box(-32,6,-2.91,2.58,2,.14,ivory)
 box(-32,6,-2.82,2.34,1.74,.16,ink)
 for(let j=-1;j<=1;j++)box(-32+j*.68,5.51,-2.66,.65,.61,.46,0xf7ac32)
 round(-32,8.7,-9,.115,2,.115,ink)
 box(-31.57,9.42,-9,.91,.373,.04,ivory)
 round(-38,4,-20,5,8,5,0x90a5a0);collide(-38,-20,5,5)
 for(let j=1;j<=8;j++)round(-38,j,-20,5.09,.09,5.09,pine)
 rock(-38,8,-20,5.25,3.51,5.25,teal)
 // Open livestock gate and split rails.
 function fence(x,z,X,Z,n,wall=false){
  const dx=(X-x)/n,dz=(Z-z)/n
  if(wall)collide((X+x)/2,(Z+z)/2,abs(X-x)+.15,abs(Z-z)+.15)
  for(let i=0;i<=n;i++){
   box(x+i*dx,.68,z+i*dz,.19,1.38,.19,oak)
   box(x+i*dx,1.41,z+i*dz,.196,.09,.196,ivory)
   if(i<n)for(const y of [.46,1.088])box(x+(i+.5)*dx,y,z+(i+.5)*dz,abs(dx)+.095,.143,abs(dz)+.095,cedar)
  }
 }
 fence(11,10,23,10,6,true);fence(11,22,23,22,6,true);fence(23,10,23,22,6,true)
 fence(11,10,11,14,2,true);fence(11,18,11,22,2,true)
 for(const s of [-1,1]){
  fence(-132,104*s,132,104*s,90);fence(132*s,-104,132*s,104,72)
 }
 for(const j of [-1,1]){
  box(11,1.66,16+j*2,.231,3.34,.23,oak)
  box(11,3.44,16+j*2,.255,.23,.24,ivory)
 }
 box(11,3.31,16,.24,.29,4.62,cedar)
 // Supply counter, striped awning, hanging lantern and sacks.
 collide(-10,6,4.8,2.22)
 for(let k=0;k<12;k++){
  const x=-12.2+.4*k
  box(x,.418,5.13,.389,.836,.22,k%2?cedar:oak)
  box(x,2.744,6,.409,.123,2.7,k%2?ivory:teal,-0,-.145)
  box(x,2.434,4.68,.398,.27,.094,k%2?ivory:teal)
 }
 box(-10,.861,5.28,4.94,.106,.88,0xc48749)
 for(const s of [-1,1])for(const j of [-1,1])box(-10+s*2.24,1.34,6+j*.9,.135,2.7,.135,oak)
 for(let i=0;i<5;i++){
  rock(-11.91+i*.395,1.071,5.27,.42,.429,.48,0xf8c06c)
  round(-11.91+i*.395,1.294,5.27,.19,.12,.19,0xc28a45)
 }
 round(-8.12,1.983,5.23,.248,.45,.248,0xffc336)
 round(-8.12,2.356,5.23,.052,.45,.052,ink)
 for(const y of [1.74,2.21])round(-8.12,y,5.23,.314,.086,.314,ink)
 // Wind pump with a separately rotating wheel.
 collide(10,-22,3.5,3.5)
 for(const s of [-1,1])for(const j of [-1,1]){
  box(10+s,5,-22+j,.2,10.26,.2,oak,s*.151,-j*.151)
  for(let k=0;k<4;k++){
   let w=3.52-k*.68
   box(10,1.22+k*2.23,-22+j*w*.436,w,.14,.14,cedar)
   box(10,2.23+k*2.23,-22+j*(w-.366)*.422,.13,hypot(2.2,w-.66),.13,oak,s*Math.atan((w-.66)/2.2))
  }
 }
 box(10,9.93,-22,2.23,.193,2.43,cedar)
 box(10,10.52,-22,.96,1.11,1.72,brick)
 rotor.position.set(10,10.56,-20.68);scene.add(rotor)
 const sail=parts(new T.BoxGeometry(),rotor)
 for(let i=0;i<18;i++){
  const a=i*tau/18,x=cos(a),y=sin(a)
  sail(x*1.69,y*1.69,0,3.38,.058,.088,ink,a)
  sail(x*2.74,y*2.74,.055,1.75,.665,.068,i%3?ivory:brick,a,.286)
 }
 sail(0,0,.19,.567,.556,.52,brick,PI*.25)
 for(let i=0;i<8;i++){
  const x=-38+i%4*1.21,z=1+Math.floor(i/4)*1.3
  round(x,.69,z,1.38,1.166,1.38,0xe59b29,0,PI/2)
  for(const s of [-1,1])round(x,.69,z+s*.402,1.406,.045,1.406,oak,0,PI/2)
 }
 collide(-36.18,1.65,5.12,2.47)
 for(let i=0;i<410;i++){
  const x=(r()-.5)*355,z=(r()-.5)*300
  const inner=abs(x)<134&&abs(z)<106
  if(inner&&(abs(z)<30||abs(abs(x)-107)<4||abs(x)<41||abs(z-75)<5))continue
  const size=.55+1.2*r()
  if(r()<.42){
   if(inner)collide(x,z,1.62*size,1.62*size)
   rock(x,.36,z,2*size,2.09*size,2*size,stone,r())
   continue
  }
  if(inner)collide(x,z,.5*size,.5*size)
  round(x,1.46*size,z,.49*size,3.9*size,.49*size,oak)
  for(let j=0;j<5;j++){
   const a=j*tau/5
   rock(x+size*sin(a),(3.82+r()*.904)*size,z+size*cos(a),3.5*size,3.77*size,3.22*size,pick([0x48713c,0x748438,0x647934,0x858731]),r())
  }
 }
 for(let i=0;i<11500;i++){
  const x=r()*264-132,z=r()*208-104
  if((abs(abs(x)-83)<26&&abs(z+8)<9)||(abs(x)<26&&abs(z-64)<9))continue
  if(abs(x)<25.35&&z>=-16.5&&z<.92||abs(z-3)<1.55||abs(abs(x)-24.6)<1.62||abs(x-2-2*sin(z*.21))<1.54||solid(x,z))continue
  const size=.088+.24*r()*r(),tone=pick([0xc2a342,0x9e9b35,0x847928,0xd7ad4a])
  for(let j=-1;j<=1;j++)tuft(x+j*.077,.41*size,z+r()*.12,.075,size*(1+r()*.51),.099,tone,-j*.42)
 }
 for(const batch of batches)batch()
 return Object.assign(range,{solid,update(t,state){mill.visible=millOpen=!!state?.perks?.mill;wheel.rotation.z=t*.55;clock.value=t;rotor.rotation.z=-t*.541+.13*sin(t*.77)}})
}

