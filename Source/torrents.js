import * as T from 'three'
import {random} from './world.mjs'

// Use distance along the valley for the animated texture, never world XZ.
// The same phase therefore crosses each join, even far around the globe.
const riverVertex=`
attribute vec4 water;
attribute vec3 whitewater;
uniform float clock;
varying vec4 channel;
varying vec3 churn;
varying vec3 sight;
void main(){
 channel=water;
 churn=whitewater;
 float x=water.x, s=water.y;
 float ripple=sin(x*.69+s*.87-clock*2.1)+sin(x*1.24-s*.56+clock*1.4);
 float swell=(.024+.068*whitewater.x+.041*whitewater.y)*ripple;
 vec3 q=position;
 // Match the ocean swell where the channel fans out. A slight height
 // bias keeps the two surfaces from alternating at a flat estuary.
 vec2 sea=position.xz+modelMatrix[3].xz;
 float tide=sin(.58*sea.x+.34*sea.y+clock*1.2)*.104+sin(sea.y*.94-clock*1.44+sea.x*.18)*.076;
 float seaMix=smoothstep(.65,1.,whitewater.z);
 q.y+=mix(swell+.044,.13+tide*.48,seaMix);
 vec4 mv=modelViewMatrix*vec4(q,1.);
 sight=-mv.xyz*mat3(viewMatrix);
 gl_Position=projectionMatrix*mv;
}`
const riverFragment=`
uniform float clock,day;
varying vec4 channel;
varying vec3 churn;
varying vec3 sight;
float grain(vec2 p){
 vec3 k=fract(p.xyx*vec3(.0917,.1136,.1093));
 k+=dot(k,k.yzx+23.59);
 return fract((k.x+k.y)*k.z);
}
float swellNoise(vec2 p){
 vec2 i=floor(p),q=fract(p);
 q=q*q*(3.-2.*q);
 return mix(mix(grain(i),grain(i+vec2(1.,0.)),q.x),
            mix(grain(i+vec2(0.,1.)),grain(i+vec2(1.)),q.x),q.y);
}
void main(){
 float fall=churn.x, pool=churn.y, lake=channel.w;
 float range=length(sight);
 float detail=1.-smoothstep(25.,115.,range);
 float side=abs(channel.z);
 float s=channel.y;
 float x=channel.x;
 float t=clock;
 // A slower eddy under the banks and longitudinal streaks on steep drops.
 float curl=sin(.82*x+.48*s-t*.73)+.52*sin(x*.37-s*.47+t*1.4);
 float eddy=swellNoise(vec2(.94*x,.56*s-t*(.67+.9*fall)))-.5;
 float spray=swellNoise(vec2(4.8*x,2.6*s-t*(2.+4.*fall))+eddy)-.5;
 float lane=x+.18*curl+eddy*.87+spray*.16;
 float moving=s-2.05*t+curl*.32+eddy*.9;
 float normalWave=sin(lane*2.1+moving*2.64)+sin(lane*5.1-moving*3.07);
 float standing=sin(lane*1.73+s*1.29+t)+sin(x*2.24+s*2.4-t*1.52);
 float crest=mix(normalWave,standing,lake);
 float streak=sin(x*4.7+.27*sin(x*4.)+.086*s+eddy)+sin(x*9.5+.38*sin(s*.83-t*6.)+eddy)+spray;
 float plunge=sin(.84*s-6.3*t+streak)+sin(s*1.8+x*2.12-t*9.1);
 float ripples=mix(crest,plunge,fall)*detail;
 float shoal=smoothstep(.28,1.,side+.038*ripples+.043*curl*detail);
 vec3 c=mix(vec3(.009,.19,.237),vec3(.016,.122,.239),lake);
 c=mix(c,vec3(.055,.55,.467),shoal);
 c+=.009*curl*detail+.014*ripples+.026*(swellNoise(vec2(x,s)*.084)-.5);
 vec3 eye=normalize(sight);
 vec3 n=normalize(cross(dFdx(sight),dFdy(sight)));
 float grazing=pow(1.-clamp(abs(dot(n,eye)),0.,1.),3.);
 c+=vec3(.117,.19,.19)*grazing;
 float glint=sin(moving*6.47+lane*5.7)+sin(s*11.4+curl-t*1.3);
 c+=vec3(.66,.77,.78)*smoothstep(1.64,1.98,glint)*smoothstep(.53,1.43,crest)*detail;
 float ribbon=smoothstep(1.37,1.94,sin(lane*4.7)+sin(lane*3.21+moving*.83));
 float fringe=smoothstep(.84,.994,side+.04*ripples+(.024*curl+eddy*.18+spray*.11)*detail);
 float froth=fringe*(.52+(.21*standing+.45*spray)*detail)*(1.-.64*lake)+ribbon*(.13+.29*shoal)*(1.-lake)*detail;
 froth+=fall*clamp(.62+.18*streak+.17*plunge+.38*eddy,.21,1.);
 froth+=pool*clamp(.65+.28*normalWave+.22*glint+.35*spray+.51*eddy,.1,1.)*(1.-fall*.86);
 froth+=churn.z*.32;
 c=mix(c,vec3(.81,.954,.94),clamp(froth,0.,1.));
 c=mix(c,vec3(.009,.105,.192)+.012*ripples,smoothstep(.68,1.,churn.z)*.92);
 c*=mix(vec3(.12,.22,.36),vec3(1.),day);
 c=mix(c,mix(vec3(.016,.036,.075),vec3(.46,.69,.78),day),smoothstep(160.,1210.,range));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`

// Water droplets leave the plunge pool on short ballistic arcs.
const sprayVertex=`
attribute vec4 jet;
uniform float clock;
varying float veil;
void main(){
 float span=jet.y*(2./9.81);
 float age=fract(clock/span+jet.w);
 float t=age*span;
 vec3 p=position+jet.xyz*t;
 p.y-=4.905*t*t;
 vec4 mv=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*mv;
 gl_PointSize=clamp((26.+jet.y*6.)/max(.3,-mv.z),1.,54.);
 veil=(1.-age*age)*(1.-smoothstep(48.,146.,-mv.z));
}`
const sprayFragment=`
varying float veil;
uniform float day;
void main(){
 float d=length(gl_PointCoord-.5);
 gl_FragColor=vec4(mix(vec3(.077,.194,.3),vec3(.88,.98,1.),day),veil*.64*(1.-smoothstep(.08,.49,d)));
 #include <colorspace_fragment>
}`

function channel(course,waterMat,sprayMat){
 const points=course.points,first=points[0],end=points.at(-1)
 const root=new T.Group()
 root.name='River · '+course.id
 root.position.set(first.x,0,first.z)
 const vertices=[],attrs=[],foam=[],index=[],spray=[],jets=[]
 const rng=random((Math.floor(first.x)*31991)^Math.floor(first.z))
 const across=20,stride=across+3
 let count=0
 function row(p,impact,cap=0){
  const width=p.width*Math.sqrt(Math.max(0,1-cap*cap))
  const ox=p.x-first.x+cap*p.dx*p.width,oz=p.z-first.z+cap*p.dz*p.width
  const down=p.down+cap*p.width
  for(let i=-1;i<=across+1;i++){
   const skirt=i<0||i>across
   const u=Math.max(-1,Math.min(1,i*2/across-1))*1.13
   const w=width*u
   const edge=Math.hypot(cap,w/p.width)
   vertices.push(ox-w*p.dz,p.level-(skirt?2.2:0),oz+w*p.dx)
   attrs.push(w,down,edge,p.lake)
   foam.push(p.fall,impact,Math.max(0,1-p.level/1.5))
   if(count&&i>=0){
    const a=count*stride+i,b=a+stride
    index.push(a,a+1,b,b,a+1,b+1)
   }
  }
  count++
 }
 function splash(p,force){
  const size=Math.floor(26*p.width*force)
  for(let j=0;j<size;j++){
   const side=(rng()-.5)*1.78*p.width
   const along=rng()*2.8,sideJet=rng()*3.6-1.8,speed=1+rng()*3.4
   spray.push(p.x-first.x+along*p.dx-side*p.dz,p.level+.032,p.z-first.z+along*p.dz+side*p.dx)
   jets.push(p.dx*speed-p.dz*sideJet,1.9+rng()*4.8,p.dz*speed+p.dx*sideJet,rng())
  }
 }
 for(let i=9;i>0;i--)row(first,0,-Math.sin(Math.PI*i/18))
 let impact=0,steep=0,last=first
 for(const p of points){
  impact*=Math.exp(-Math.max(0,p.down-last.down)/6)
  steep=Math.max(steep,p.fall)
  if(steep>.28&&p.fall<.19){
   impact=Math.min(1,steep*1.5)
   splash(p,impact);steep=0
  }
  row(p,Math.max(impact,last.fall*.75));last=p
 }
 for(let i=1;i<=9;i++)row(end,0,Math.sin(Math.PI*i/18))
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 g.setAttribute('water',new T.Float32BufferAttribute(attrs,4))
 g.setAttribute('whitewater',new T.Float32BufferAttribute(foam,3))
 g.setIndex(index)
 const river=new T.Mesh(g,waterMat)
 river.userData.noCollision=true
 root.add(river)
 if(spray.length){
  const particles=new T.BufferGeometry()
  particles.setAttribute('position',new T.Float32BufferAttribute(spray,3))
  particles.setAttribute('jet',new T.Float32BufferAttribute(jets,4))
  particles.computeBoundingSphere();particles.boundingSphere.radius+=8
  const mist=new T.Points(particles,sprayMat)
  mist.userData.noCollision=true
  root.add(mist)
 }
 return root
}

export function torrents(world,geo){
 const uniforms={clock:{value:0},day:{value:1}}
 const waterMat=new T.ShaderMaterial({uniforms,vertexShader:riverVertex,fragmentShader:riverFragment,side:T.DoubleSide})
 const sprayMat=new T.ShaderMaterial({uniforms,vertexShader:sprayVertex,fragmentShader:sprayFragment,transparent:true,depthWrite:false})
 const active=new Map()
 let lastX=Infinity,lastZ=Infinity,disposed=false
 function remove(root){
  root.removeFromParent()
  for(const m of root.children)m.geometry.dispose()
 }
 function update(x,z,t,day=1){
  if(disposed)return
  uniforms.clock.value=t
  uniforms.day.value=day
  if(Math.abs(x-lastX)+Math.abs(z-lastZ)<64)return
  lastX=x;lastZ=z
  const keep=new Set()
  for(const course of geo.waters(x,z,1420)){
   if(!course.points?.length)continue
   keep.add(course.id)
   if(active.has(course.id))continue
   const mesh=channel(course,waterMat,sprayMat)
   world.add(mesh);active.set(course.id,mesh)
  }
  for(const [id,mesh] of active)if(!keep.has(id)){
   remove(mesh);active.delete(id)
  }
 }
 function dispose(){
  disposed=true
  for(const mesh of active.values())remove(mesh)
  active.clear()
  waterMat.dispose();sprayMat.dispose()
 }
 return {update,dispose}
}
