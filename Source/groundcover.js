import * as T from 'three'
import {roads} from './country.js'
import {normalize} from './geography.js'
import {random,clamp} from './world.mjs'

const SIZE=12,GRID=40,N=GRID*GRID,TAU=Math.PI*2
const {floor,max,min,abs,sin,cos,hypot}=Math
const lanes=[...roads,[[-48,-25],[-33,-34],[-12,-32],[0,-27]]].flatMap(points=>points.slice(1).map(([x,z],i)=>{
 const [u,v]=points[i],d=hypot(x-u,z-v)
 return [u,v,(x-u)/d,(z-v)/d,d]
}))
const hamlets=[[-57,27,10.6],[54,27,10.6],[0,50,10.8],[26,34,4.1],[-46,5,7],[32,11,7],[-40,5,7],[38,8,7]]
function homeClear(x,z){
 if(z< -22&&x> -53&&x<12||abs(abs(x)-24)<8.1&&abs(z-16)<8.5)return false
 for(const [u,v,r] of hamlets)if((x-u)**2+(z-v)**2<r*r)return false
 for(const [u,v,dx,dz,length] of lanes){
  const along=clamp((x-u)*dx+(z-v)*dz,0,length)
  if((x-u-along*dx)**2+(z-v-along*dz)**2<1.49**2)return false
 }
 return true
}

// The original island jitters each mesh vertex. Recover its actual triangle
// planes, so petals follow small ridges and never float above a deep valley.
function islandSampler(world,h){
 const attr=world.children.find(o=>o.isMesh&&!o.isInstancedMesh&&o.geometry?.attributes.position?.count===258*222*6)?.geometry.attributes.position
 if(!attr)return (x,z,out)=>{
   const y=h(x,z);out[0]=y;out[1]=(h(x+.1,z)-y)*10;out[2]=(h(x,z+.1)-y)*10
 }
 const data=attr.array
 return (x,z,out)=>{
   const ix=floor((x+86)*1.5),iz=floor((z+74)*1.5)
   for(let j=iz;j>=iz-1;j--)for(let i=ix;i>=ix-1;i--){
    if(i<0||j<0||i>=258||j>=222)continue
    for(let k=0;k<2;k++){
     const a=(i+j*258)*18+k*9
     const dx=x-data[a],dz=z-data[a+2],bx=data[a+3]-data[a],bz=data[a+5]-data[a+2]
     const cx=data[a+6]-data[a],cz=data[a+8]-data[a+2],det=bx*cz-bz*cx
     const u=(dx*cz-dz*cx)/det,v=(dz*bx-dx*bz)/det
     if(u<-.000001||v<-.000001||u+v>1.000001)continue
     const by=data[a+4]-data[a+1],cy=data[a+7]-data[a+1]
     out[0]=data[a+1]+by*u+cy*v
     out[1]=(by*cz-bz*cy)/det;out[2]=(bx*cy-by*cx)/det
     return
    }
   }
   out[0]=-100
 }
}

// Four metre frontier vertices are sampled once per patch. Match both halves
// of each indexed grid cell, including the diagonal between SW and NE.
function gridSampler(h,x,z){
 const heights=new Float32Array(16)
 for(let j=0;j<4;j++)for(let i=0;i<4;i++)heights[j*4+i]=h(x+i*4,z+j*4)
 if(heights.every(y=>y<.27))return null
 return (u,v,out)=>{
  let a=(u-x)*.25,b=(v-z)*.25
  const i=floor(a)+4*floor(b)
  a-=floor(a);b-=floor(b)
  const A=heights[i],B=heights[i+1],C=heights[i+4],D=heights[i+5]
  if(a+b<=1){
   out[1]=(B-A)*.25;out[2]=(C-A)*.25;out[0]=A+(B-A)*a+(C-A)*b
  }else{
   out[1]=(D-C)*.25;out[2]=(D-B)*.25;out[0]=D+(C-D)*(1-a)+(B-D)*(1-b)
  }
 }
}

// The same inexpensive low-poly tuft produces grasses, seed heads, blossoms
// and broad leaf rosettes. Unused heads collapse at the stalk tip.
function tuft(){
 const xyz=[],details=[],indices=[]
 function add(x,y,z,layer,light){
   xyz.push(x,y,z);details.push(layer,light)
   return xyz.length/3-1
 }
 for(let i=0;i<4;i++){
  const angle=2.4*i,dx=cos(angle),dz=sin(angle),height=[.84,.61,.77,.49][i]
  const blade=(r,y,w,shade)=>add(dx*r-dz*w,y,dz*r+dx*w,0,shade)
  const a=blade(.067,-.074,.071,.28)
  blade(.067,-.074,-.071,.34);blade(.144,.41*height,.064,.67)
  blade(.144,.41*height,-.064,.76);blade(.39,height,0,1.15)
  indices.push(a,a+1,a+2,a+2,a+1,a+3,a+2,a+3,a+4)
 }
 for(let i=0;i<2;i++){
   const s=i?.023:0,d=i?0:.023
   const a=add(s,-.04,d,1,.26)
   add(-s,-.04,-d,1,.31);add(-s,1,-d,1,.86);add(s,1,d,1,.96)
   indices.push(a,a+1,a+2,a,a+2,a+3)
 }
 for(let j=0;j<5;j++){
   const a=j*TAU/5,dx=sin(a),dz=cos(a)
   const k=add(0,.993,0,2,.76)
   add(.153*dx-.082*dz,1.072,.153*dz+.082*dx,2,1.21)
   add(.153*dx+.082*dz,1.072,.153*dz-.082*dx,2,1.05)
   indices.push(k,k+1,k+2)
 }
 // Speckled, broken patches of moss and fallen leaves lie flat on the slope.
 for(let j=0;j<4;j++){
   const a=j*2.41,dx=sin(a),dz=cos(a),r=.11+j*.109
   const i=add(r*dx,0,r*dz,3,j%2?.73:.42)
   add((r+.18)*dx+.104*dz,0,(r+.18)*dz-.104*dx,3,.56)
   add((r+.39)*dx,0,(r+.39)*dz,3,j===1?1.7:.81)
   indices.push(i,i+1,i+2)
 }
 return {xyz:new T.Float32BufferAttribute(xyz,3),parts:new T.Float32BufferAttribute(details,2),index:new T.Uint16BufferAttribute(indices,1)}
}
const vertex=`
attribute vec2 parts;
attribute vec4 start,traits,leaf;
uniform vec2 focus,focusFine,feet,feetFine;
uniform float t,day,sunset,press;
varying vec3 tint;
void main(){
  vec2 origin=modelMatrix[3].xz;
  vec2 offset=(origin-focus)+start.xz-focusFine;
  float fade=1.-smoothstep(44.,70.,length(offset));
  float stem=start.w;
  float size=stem*fade;
  vec2 windSpace=mod(origin,vec2(1024.))+start.xz;
  float angle=traits.x;
  float variation=sin(angle*4.2);
  float breeze=sin(dot(windSpace,vec2(53.,31.))*.006135923-t*1.44);
  float gust=.5+.5*cos(dot(windSpace,vec2(21.,-13.))*.006135923-t*.97);
  float wave=(.076+.088*gust)*breeze+.033*sin(t*3.24+angle);
  vec2 delta=(origin-feet)+start.xz-feetFine;
  float push=press*(1.-smoothstep(.18,.83,length(delta)));
  vec2 flatten=delta*inversesqrt(dot(delta,delta)+.004);
  float co=cos(angle),si=sin(angle);
  vec2 planar=mat2(co,si,-si,co)*position.xz;
  float y=position.y;
  vec3 c=leaf.rgb;
  if(parts.x<.5){
   planar*=leaf.w;
   y*=.91+.15*variation;
  }else if(parts.x<1.5){
   if(traits.w<.5)y*=.85;
  }else if(parts.x<2.5){
   if(traits.w<.5){planar*=0.;y=.85;}
   else if(traits.w<1.5)c=vec3(1.,.85,.46);
   else if(traits.w<2.5)c=vec3(1.,.238,.067);
   else if(traits.w<3.5)c=vec3(.58,.359,.969);
   else if(traits.w<4.5)c=vec3(.943,.984,.873);
   else {c=vec3(.42,.138,.044);planar*=.37;y=1.+(y-1.)*2.84;}
  }
  vec2 drift=(vec2(wave,.53*wave)+flatten*.725*push)*size*y*y;
  vec3 p=start.xyz;
  if(parts.x>2.5){
   vec2 off=planar*.57*fade;
   p.xz+=off;
   p.y+=dot(off,traits.yz)+.008;
   c=mix(c,vec3(.23,.152,.045),.33);
  }else{
   p.xz+=planar*size+drift;
   p.y+=y*size*(1.-.73*push)-.014;
  }
  float sunlit=clamp(.95-.26*traits.y+.16*traits.z,.58,1.33);
  tint=c*parts.y*sunlit*(.89+.085*gust+.069*variation);
  tint*=mix(vec3(.119,.17,.29),vec3(1.04,1.,.914),day)+sunset*vec3(.21,.041,.006);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`
const fragment=`
varying vec3 tint;
void main(){
 gl_FragColor=vec4(tint,1.);
 #include <colorspace_fragment>
}`
const colors={
 forest:[0x4e762e,0x76a53d,0x9cb84b,0x72943a],
 tropical:[0x246547,0x479d49,0x80bb42,0x4d8343],
 alpine:[0x648240,0x829e54,0x99a852,0xbead60],
 arid:[0xaf7939,0xba943f,0xedba64,0x899248],
 polar:[0x839698,0x83885d,0xa7b4a8,0xc9b48d]
}
export function groundcover(world,geo){
 const root=new T.Group();root.name='Windblown meadows';root.userData.noCollision=true;world.add(root)
 const island=islandSampler(world,geo.height),shape=tuft()
 const vector=()=>({value:new T.Vector2()})
 const uniforms={focus:vector(),focusFine:vector(),feet:vector(),feetFine:vector(),t:{value:0},day:{value:1},sunset:{value:0},press:{value:0}}
 const material=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms,side:T.DoubleSide})
 const active=new Map(),pool=[],all=[],queue=[],surface=new Float64Array(3),tint=new T.Color()
 let cx=Infinity,cz=Infinity,disposed=false
 function create(){
  const g=new T.InstancedBufferGeometry()
  g.setIndex(shape.index);g.setAttribute('position',shape.xyz);g.setAttribute('parts',shape.parts)
  for(let attr of ['start','traits','leaf'])g.setAttribute(attr,new T.InstancedBufferAttribute(new Float32Array(N*4),4).setUsage(T.DynamicDrawUsage))
  const m=new T.Mesh(g,material)
  m.name='Meadow patch';m.userData.noCollision=true;m.raycast=()=>{}
  all.push(m);return m
 }
 function populate(x,z,far){
  const home=max(abs(x+6),abs(z+6))<105
  const sample=home?island:gridSampler(geo.height,x,z)
  if(!sample)return null
  const [a,b]=normalize(x,z)
  const rng=random((geo.seed||741)^Math.imul(a,15691)^Math.imul(b,20029))
  const biome=home?'forest':geo.climate?.(x+6,z+6)||'forest'
  const palette=colors[biome]||colors.forest
  const chance=biome==='polar'?.09:biome==='arid'?.32:.92
  const m=pool.pop()||create(),g=m.geometry
  m.position.set(x,0,z)
  let n=0,lo=1e9,hi=-1e9
  const {start,traits,leaf}=g.attributes
  // Outposts are translated groups with a static building batch, market,
  // night windows and dynamic sails. Do not grow vegetation through the deck.
  let blocked=null
  if(!home)world.traverse(o=>{
   if(o.isGroup&&o.children.length===4&&o.children[0]?.isInstancedMesh&&o.children[3]?.instanceMatrix?.usage===T.DynamicDrawUsage&&
    abs(o.position.x-x-6)<31&&abs(o.position.z-z-6)<31)blocked=o.position
  })
  const grid=far?9:GRID
  for(let j=0;j<grid;j++)for(let i=0;i<grid;i++){
   const u=(i+rng())*(SIZE/grid),v=(j+rng())*(SIZE/grid),X=x+u,Z=z+v
   sample(X,Z,surface)
   const y=surface[0],gx=surface[1],gz=surface[2]
   if(y<.27||y>(home?10.8:62)||gx*gx+gz*gz>1.434)continue
   const shore=y<.91
   const field=sin(X*.77+Z*.317)+cos(Z*.98-X*.227)+sin(X*2.06-Z*1.749)*.47
   if(rng()>chance*clamp(.698+.214*field,.22,1))continue
   if(home&&!homeClear(X,Z))continue
   if(!home){
    if(blocked&&(X-blocked.x)**2+(Z-blocked.z)**2<441)continue
    if((geo.flow?.(X,Z)?.level??-999)>=y-.1||geo.threshold?.(X,Z)||geo.hamlet?.(X,Z)||geo.zone?.(X,Z))continue
   }
   const scatter=rng(),flowerBank=sin(X*.59-Z*1.331)+cos(X*.927+Z*.23)
   let hue=0,w=1,l=.139+.169*rng()+max(0,field)*.056
   if(shore){
    l=.39+rng()*.49;w=.55;hue=scatter<.47?5:0
    tint.set(scatter<.58?0x65852c:0x94af46)
   }else{
    tint.set(palette[floor(rng()*palette.length)])
    if(flowerBank>.45&&scatter<.31){
      hue=1+floor(clamp(.5+.34*sin(X*.28)+.14*cos(Z*.92)+.092*rng(),0,.999)*4)
      l+=.183
    }else if(field>.34&&scatter>.83){
      l*=1.36;w=1.83;tint.multiplyScalar(.71)
    }
    if(biome==='arid')l*=.71
   }
   start.setXYZW(n,u,y,v,l)
   traits.setXYZW(n,rng()*TAU,gx,gz,hue)
   leaf.setXYZW(n,tint.r,tint.g,tint.b,far?w*2.1:w)
   lo=min(lo,y);hi=max(hi,y);n++
  }
  if(!n){pool.push(m);return null}
  for(const attr of [start,traits,leaf]){
   attr.clearUpdateRanges();attr.addUpdateRange(0,n*4);attr.needsUpdate=true
  }
  g.instanceCount=n
  g.boundingBox=new T.Box3(new T.Vector3(-1,lo-.32,-1),new T.Vector3(SIZE+1,hi+1.36,SIZE+1))
  g.boundingSphere=g.boundingBox.getBoundingSphere(new T.Sphere())
  root.add(m);return m
 }
 function split(x,z,base,fine){
  // Keep full sub-metre precision even halfway around the planet.
  const u=floor(x),v=floor(z)
  base.value.set(u,v);fine.value.set(x-u,z-v)
 }
 function update(x,z,t,hour,walker){
  if(disposed)return
  uniforms.t.value=t
  uniforms.day.value=clamp(.51+.71*sin((hour-6)*TAU/24))
  uniforms.sunset.value=clamp(1-abs(12-abs(hour-12)*2)*.25)
  uniforms.press.value=walker?1:0
  split(x,z,uniforms.focus,uniforms.focusFine)
  if(walker)split(walker.x,walker.z,uniforms.feet,uniforms.feetFine)
  const u=floor(x/4)*4,v=floor(z/4)*4
  if(u!==cx||v!==cz){
   cx=u;cz=v
   const keep=new Set();queue.length=0
   const i=floor(x/SIZE),j=floor(z/SIZE)
   for(let a=i-7;a<=i+7;a++)for(let b=j-7;b<=j+7;b++){
     const X=a*SIZE,Z=b*SIZE,d=hypot(max(0,abs(u+2-X-6)-6),max(0,abs(v+2-Z-6)-6))
     if(d>74)continue
     const far=d>21,key=(a*1000003+b)*2+Number(far)
     keep.add(key)
     if(!active.has(key))queue.push({key,X,Z,d,far})
   }
   for(const [key,m] of active)if(!keep.has(key)){
    if(m){root.remove(m);pool.push(m)}
    active.delete(key)
   }
   queue.sort((a,b)=>b.d-a.d)
  }
  for(let k=0;k<6&&queue.length;k++){
   const q=queue.pop()
   active.set(q.key,populate(q.X,q.Z,q.far))
  }
 }
 function dispose(){
   if(disposed)return
   disposed=true
   root.removeFromParent()
   for(const m of all)m.geometry.dispose()
   material.dispose();active.clear();root.clear();pool.length=all.length=queue.length=0
 }
 return {update,dispose}
}
