import {spherical,xyz} from './geography.js'
import * as T from 'three'
import {clamp,random} from './world.mjs'
const v=(...p)=>new T.Vector3(...p)

// One seamless volume is shared by the ground sky, terrain detail and orbit
// clouds. Bake four octaves up front instead of hashing every ray sample.
let fogVolume
function volume(){
 if(fogVolume)return fogVolume
 const N=64,field=new Uint8Array(N*N*N),rng=random(318147)
 const lattice=Float32Array.from({length:N*N*N},()=>rng())
 function octave(x,y,z,s){
  const mask=s-1
  let i=x|0,j=y|0,k=z|0
  x-=i;y-=j;z-=k;x*=x*(3-2*x);y*=y*(3-2*y);z*=z*(3-2*z)
  const a=i&mask,b=(i+1)&mask,c=(j&mask)*64,d=((j+1)&mask)*64,e=(k&mask)*4096,f=((k+1)&mask)*4096
  const lo=(lattice[a+c+e]*(1-x)+lattice[b+c+e]*x)*(1-y)+(lattice[a+d+e]*(1-x)+lattice[b+d+e]*x)*y
  const hi=(lattice[a+c+f]*(1-x)+lattice[b+c+f]*x)*(1-y)+(lattice[a+d+f]*(1-x)+lattice[b+d+f]*x)*y
  return lo*(1-z)+hi*z
 }
 for(let i=0;i<field.length;i++){
  let x=(i&63)/16,y=(i>>6&63)/16,z=(i>>12)/16
  const a=octave(x,y,z,4)*.54+octave(x*2,y*2,z*2,8)*.265+octave(x*4,y*4,z*4,16)*.135+octave(x*8,y*8,z*8,32)*.06
  field[i]=Math.round(clamp((a-.5)*1.38+.5)*255)
 }
 const tex=new T.Data3DTexture(field,N,N,N)
 tex.format=T.RedFormat;tex.type=T.UnsignedByteType
 tex.wrapS=tex.wrapT=tex.wrapR=T.RepeatWrapping
 tex.magFilter=tex.minFilter=T.LinearFilter;tex.unpackAlignment=1;tex.needsUpdate=true
 return fogVolume=tex
}
const noise=`
uniform highp sampler3D field;
float vol(vec3 p){return texture(field,p).r;}
float fb(vec2 p){return .78*vol(vec3(p*.196,.34))+.22*vol(vec3(p*1.136,.63));}
`
function weatherLayer(sun,t){
 const offset={value:v()}
 const material=new T.ShaderMaterial({
  uniforms:{sun,t,offset,field:{value:volume()}},transparent:true,side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 skyRay;
  void main(){
   skyRay=position;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,
  fragmentShader:`
  varying vec3 skyRay;
  uniform vec3 sun,offset;
  uniform float t;
  ${noise}
  // The density profile has a soft floor, towering middle and eroded cap.
  float density(vec3 p){
   float f=clamp((p.y-86.)/42.,0.,1.);
   float cover=vol(p*vec3(.0032,.0046,.0032));
   float shape=smoothstep(.0,.19,f)*(1.-smoothstep(.55,1.,f));
   float rough=vol(p*.013+vec3(.05,.0,t*.0026));
   return clamp((cover+.226*(rough-.5)-.65+.208*shape)*4.6,0.,1.)*shape;
  }
  void main(){
   vec3 rd=normalize(skyRay);
   if(rd.y<.018)discard;
   float enter=max(0.,(86.-offset.y)/rd.y);
   float leave=min(558.,(128.-offset.y)/rd.y);
   if(enter>=leave)discard;
   float daylight=smoothstep(-.21,.25,sun.y);
   float dusk=1.-smoothstep(.005,.36,abs(sun.y));
   float facing=max(0.,dot(rd,sun));
   float forward=pow(facing,11.)+.79*pow(facing,55.);
   float sunUp=smoothstep(-.18,.062,sun.y);
   vec3 ambient=mix(vec3(.014,.023,.063),vec3(.303,.435,.602),daylight);
   ambient+=dusk*vec3(.2,.061,.056);
   vec3 beam=mix(vec3(1.,.955,.82),vec3(1.22,.428,.118),dusk);
   float alpha=0.;
   vec3 L=vec3(0.);
   float dt=(leave-enter)/12.;
   float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   vec3 samplePos=offset+rd*(enter+(.35+.3*jitter)*dt);
   for(int i=0;i<12;i++){
    float rho=density(samplePos);
    if(rho>.002){
     float occlusion=density(samplePos+sun*10.);
     float direct=exp(-occlusion*2.13);
     float scatter=(.61+.46*forward)*direct+forward*.3*(1.-rho);
     vec3 tint=ambient*(.72+.5*(samplePos.y-86.)/42.)+beam*scatter*sunUp;
     float weight=(1.-alpha)*(1.-exp(-rho*dt*.113));
     L+=weight*tint;
     alpha+=weight;
     if(alpha>.977)break;
    }
    samplePos+=rd*dt;
   }
   // Integrate shaft visibility through the broken cloud shadow below the layer.
   float shafts=0.;
   if(sun.y>.038&&facing>.44&&enter>8.){
    float len=min(enter,230.);
    for(int i=0;i<4;i++){
     vec3 lower=offset+rd*(float(i)+.5)*len*.25;
     vec3 projected=lower+sun*((103.-lower.y)/sun.y);
     shafts+=1.-smoothstep(.425,.592,vol(projected*vec3(.0032,.0046,.0032)));
    }
    shafts*=.026*pow(facing,4.)*smoothstep(.038,.16,sun.y)*(1.-alpha);
   }
   L+=beam*shafts*1.4;
   alpha+=shafts;
   float fade=(1.-smoothstep(318.,557.,enter))*smoothstep(.018,.15,rd.y);
   gl_FragColor=vec4(L/max(.0001,alpha),alpha*fade);
   #include <colorspace_fragment>
  }`})
 const shell=new T.Mesh(new T.SphereGeometry(1870,36,18),material)
 shell.renderOrder=-8;shell.frustumCulled=false
 shell.userData.track=(camera,seconds)=>{
   const p=camera.position
   shell.position.copy(p)
   shell.visible=p.y<128
   // The wind origin wraps after 5000 m (16 and 65 noise
   // periods) so drifting clouds remain continuous at large coordinates.
   offset.value.set((p.x+seconds*1.37)%5000,p.y,(p.z+seconds*.437+6*Math.sin(seconds*.047))%5000)
 }
 return shell
}
export function heavens(scene,orbit=false){
 const sun={value:v()},t={value:0},moonA={value:v()},moonB={value:v()}
 const mesh=new T.Mesh(new T.SphereGeometry(orbit?600:2040,48,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{sun,t,moonA,moonB,field:{value:volume()}},vertexShader:`varying vec3 eye;void main(){eye=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 eye;uniform vec3 sun,moonA,moonB;uniform float t;
 ${noise}
 vec3 moon(vec3 dir,vec3 center,float size,vec3 color){
 vec3 local=(dir-center)/size;
 float r=length(local);if(r>1.05)return vec3(0.);
 float rock=fb((local.xy+local.z*.5)*6.);
 float lit=.32+.79*max(0.,dot(normalize(local-center*sqrt(max(0.,1.-r*r))),normalize(vec3(.75,.48,-.41))));
 return color*(.6+rock*.7)*lit*(1.-smoothstep(.96,1.,r));}
 void main(){
 vec3 d=normalize(eye);
 float day=${orbit?'0.':'smoothstep(-.19,.26,sun.y)'};
 float dusk=${orbit?'0.':'1.-smoothstep(.02,.36,abs(sun.y))'};
 float ht=clamp(d.y,0.,1.);
 vec3 c=mix(vec3(.002,.005,.018),mix(vec3(.52,.79,.94),vec3(.027,.229,.55),pow(ht,.58)),day);
 c=mix(c,vec3(.92,.278,.092),dusk*exp(-ht*4.)*.81);
 if(day<.99){
 vec2 p=d.xy*3.1+d.z*vec2(.32,1.4);
 float band=dot(d,normalize(vec3(.55,-.78,-.24)))+.07*sin(5.*d.x);
 float haze=fb(p*4.1);
 float galaxy=exp(-abs(band)*6.)*pow(fb(p*1.7)+.12,3.)*(.15+1.65*haze);
 vec3 nebula=mix(vec3(.07,.154,.46),vec3(.87,.48,.31),smoothstep(.42,.77,haze));
 c+=(1.-day)*(nebula*galaxy+vec3(.14,.14,.19)*exp(-abs(band)*20.)*haze);
 }
 float a=length(d-sun);
 c+=vec3(1.,.71,.39)*(.07/(a+.015)+2.*(1.-smoothstep(.047,.05,a)))*${orbit?'0.13':'smoothstep(-.18,.02,sun.y)'};
 c+=moon(d,moonA,${orbit?'.071':'.076'},vec3(.96,.78,.57))+moon(d,moonB,.042,vec3(.47,.81,1.05));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`}))
 mesh.renderOrder=-10;mesh.frustumCulled=false;scene.add(mesh)
 const r=random(2444),positions=[],colors=[]
 for(let i=0;i<11800;i++){
 let p=v(r()*2-1,r()*2-1,r()*2-1).normalize()
 if(i>6800)p.y=.705*p.x+.27*p.z+.25*(r()-.5)
 p.setLength(orbit?500:1830);positions.push(p.x,p.y,p.z)
 let k=.24+r()*.76;colors.push(k,k*(.75+r()*.25),k*(.67+r()*.64))}
 let stars=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(positions,3)).setAttribute('color',new T.Float32BufferAttribute(colors,3)),new T.PointsMaterial({size:1.36,sizeAttenuation:false,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 stars.material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{moonA,moonB})
  shader.vertexShader='uniform vec3 moonA,moonB;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   vec3 starDir=normalize(mat3(modelMatrix)*position);
   if(length(starDir-moonA)<${orbit?'.071':'.076'} || length(starDir-moonB)<.042)gl_Position=vec4(2.,2.,2.,1.);`)
 }
 stars.material.customProgramCacheKey=()=>orbit?'orbit-stars':'local-stars'
 stars.renderOrder=-9;scene.add(stars)
 const clouds=orbit?null:weatherLayer(sun,t)
 if(clouds)scene.add(clouds)
 return function update(camera,seconds,hour){
 let a=(hour-6)*Math.PI/12
 t.value=seconds;sun.value.set(Math.cos(a),Math.sin(a),-.39).normalize()
 moonA.value.set(.54*Math.cos(a+.4),-.67*Math.sin(a-.35),-.94).normalize()
 moonB.value.set(-.66*Math.cos(a-.71),-.87*Math.sin(a+.6),-.84).normalize()
 if(orbit){moonA.value.set(-.405+.056*Math.sin(seconds*.024),.275,-1).normalize();moonB.value.set(.5,.256+.08*Math.cos(seconds*.037),-1).normalize()}
 stars.material.opacity=orbit?.83:clamp(-sun.value.y*3+.21)
 stars.rotation.z=seconds*.0007;stars.position.copy(camera.position);mesh.position.copy(camera.position)
 if(clouds)clouds.userData.track(camera,seconds)
 return sun.value
 }}
const cloudMap=`
float orbitalCloud(vec3 p,float t){
 vec3 q=vec3(p.x,p.y*1.57,p.z);
 float shift=t*.00165;
 q+=vec3(.143*sin(p.y*9.+shift*.7),.06*cos(p.z*7.+p.x*5.),-.045*sin(p.x*11.));
 float bulk=vol(q*1.17+vec3(shift,0.,shift*.4));
 float curl=vol(q*3.58+vec3(.34+shift*4.,bulk*.15,.16));
 float wisps=vol(q*12.8+vec3(shift*12.,curl*.18,.56));
 return smoothstep(.547,.761,.71*bulk+.232*curl+.123*wisps);
}
`
const globeVertex=`
attribute float elevation;
varying vec3 localDir,worldNormal,toEye,radial;
varying float height;
void main(){
 vec4 world=modelMatrix*vec4(position,1.);
 localDir=position;
 radial=mat3(modelMatrix)*position;
 worldNormal=mat3(modelMatrix)*normal;
 toEye=cameraPosition-world.xyz;
 height=elevation;
 gl_Position=projectionMatrix*viewMatrix*world;
}`
const globeFragment=`
varying vec3 localDir,worldNormal,toEye,radial;
varying float height;
uniform vec3 lightDir;
uniform float time;
${noise}
${cloudMap}
void main(){
 vec3 p=normalize(localDir),n=normalize(worldNormal),r=normalize(radial),eye=normalize(toEye);
 float patchy=vol(p*4.56+vec3(.31,.58,.22));
 float hills=vol(p*18.+vec3(patchy*.109,.19,.75));
 float grain=vol(p*64.+hills*.14);
 float h=height+.043*(hills-.5)+.018*(grain-.5);
 float latitude=abs(p.y)+.081*(patchy-.5)+.044*(hills-.5);
 float dry=(1.-smoothstep(.31,.66,latitude))*smoothstep(.42,.63,vol(p*1.14+vec3(.52,.18,.1))+.25*(patchy-.5));
 float ridge=1.-abs(hills-.5)*2.;
 vec3 shore=vec3(.82,.56,.264);
 vec3 grass=mix(vec3(.046,.196,.079),vec3(.33,.49,.125),patchy);
 vec3 land=mix(grass,vec3(.724,.424,.137),dry);
 land=mix(shore,land,smoothstep(.008,.067,h));
 land=mix(land,vec3(.206,.192,.158),smoothstep(.41,.82,h+ridge*.24));
 float ice=smoothstep(.856,.927,latitude+max(.0,h)*.048);
 float snow=smoothstep(.72,.84,h+.184*(ridge-.5)+.13*latitude);
 land=mix(land,vec3(.832,.902,.94),max(ice,snow));
 vec3 ocean=mix(vec3(.003,.025,.083),vec3(.008,.113,.214),smoothstep(-.68,-.17,h));
 ocean=mix(ocean,vec3(.023,.46,.483),smoothstep(-.15,.004,h));
 ocean=mix(ocean,vec3(.607,.796,.902),ice);
 float coast=smoothstep(-.006,.006,h);
 vec3 c=mix(ocean,land,coast);
 c*=1.+(.16*(grain-.5)+.38*(hills-.5))*(.32+.68*coast);
 float a=dot(r,lightDir);
 float sunshine=smoothstep(-.26,.32,a);
 float lambert=max(.0,dot(n,lightDir));
 float haze=pow(1.-clamp(dot(r,eye),0.,1.),3.);
 float shadows=orbitalCloud(p+vec3(.016,-.012,-.01),time);
 c*=vec3(.048,.075,.147)+sunshine*(.22+lambert*1.074)*(1.-shadows*.42)*vec3(1.,.96,.86);
 float sparkle=pow(max(0.,dot(normalize(lightDir+eye),r)),58.);
 c+=sparkle*vec3(.64,.647,.531)*(1.-coast)*(1.-ice)*sunshine;
 float gold=exp(-abs(a)*11.);
 c+=vec3(.029,.126,.315)*haze*(.18+.82*sunshine);
 c+=vec3(.23,.068,.012)*gold*(.26+.61*haze);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`
function cityLights(globe,data,civilization,lightDir){
 if(!civilization?.cities?.length)return
 const positions=[],magnitudes=[]
 for(const city of civilization.cities){
  if(!Number.isFinite(city.x+city.z))continue
  const p=xyz(city.x,city.z),n=data.continent(...p)
  const radius=1.0024+clamp(n*.027,0,.038)
  positions.push(p[0]*radius,p[1]*radius,p[2]*radius)
  magnitudes.push(clamp(Math.log10(1+Math.max(0,city.pop||0))/6,.16,1))
 }
 if(!positions.length)return
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('magnitude',new T.Float32BufferAttribute(magnitudes,1))
 const lights=new T.Points(g,new T.ShaderMaterial({
   uniforms:{lightDir},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`uniform vec3 lightDir;attribute float magnitude;varying float lum;
   void main(){
    vec3 n=normalize(mat3(modelMatrix)*position);
    vec4 p=modelMatrix*vec4(position,1.);
    float facing=dot(n,normalize(cameraPosition-p.xyz));
    lum=magnitude*smoothstep(.015,.26,facing)*(1.-smoothstep(-.37,.09,dot(n,lightDir)));
    vec4 q=viewMatrix*p;
    gl_PointSize=clamp((6.+12.*magnitude)/max(.41,-q.z),2.,17.);
    gl_Position=projectionMatrix*q;
   }`,
   fragmentShader:`varying float lum;
   void main(){
    vec2 uv=gl_PointCoord*2.-1.;
    float r=dot(uv,uv);
    gl_FragColor=vec4(1.,.578,.214,lum*(exp(-21.*r)+.48*exp(-4.*r)));
    #include <colorspace_fragment>
   }`
 }))
 lights.renderOrder=1;globe.add(lights)
}
export function planet(geoData,civilization){
 let scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.1,1000),stars=heavens(scene,true)
 let globe=new T.Group();scene.add(globe)
 const time={value:0},lightDir={value:v(-4,3.5,3).normalize()}
 const uniforms={time,lightDir,field:{value:volume()}}
 const geo=new T.SphereGeometry(1,576,320),p=geo.attributes.position,elevation=new Float32Array(p.count)
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=geoData.continent(x,y,z)
  elevation[i]=n
  const k=1+clamp(n*.027,0,.038)
  p.setXYZ(i,x*k,y*k,z*k)
 }
 geo.setAttribute('elevation',new T.BufferAttribute(elevation,1))
 geo.computeVertexNormals()
 const surface=new T.Mesh(geo,new T.ShaderMaterial({uniforms,vertexShader:globeVertex,fragmentShader:globeFragment}))
 globe.add(surface)
 cityLights(globe,geoData,civilization,lightDir)
 const cloudVertex=`
 varying vec3 localDir,n,eye;
 void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  n=mat3(modelMatrix)*normal;localDir=position;eye=cameraPosition-p.xyz;
  gl_Position=projectionMatrix*viewMatrix*p;
 }`
 const clouds=new T.Mesh(new T.SphereGeometry(1.039,104,64),new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,vertexShader:cloudVertex,fragmentShader:`
  varying vec3 localDir,n,eye;uniform float time;uniform vec3 lightDir;
  ${noise}
  ${cloudMap}
  void main(){
   vec3 r=normalize(n);
   float light=dot(r,lightDir);
   float day=smoothstep(-.23,.42,light);
   float cloud=orbitalCloud(normalize(localDir),time);
   float fade=smoothstep(.03,.24,dot(r,normalize(eye)));
   vec3 c=mix(vec3(.027,.052,.1),vec3(.957,.962,.918),day);
   c+=vec3(.42,.14,.015)*exp(-abs(light)*10.);
   gl_FragColor=vec4(c,cloud*.81*fade);
   #include <colorspace_fragment>
  }`
 }))
 clouds.renderOrder=2;globe.add(clouds)
 // The rear atmosphere is depth occluded by the solid globe, leaving only
 // the sunlit scattering limb visible outside its silhouette.
 const air=new T.Mesh(new T.SphereGeometry(1.082,144,84),new T.ShaderMaterial({
   uniforms,transparent:true,side:T.BackSide,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:cloudVertex,fragmentShader:`
   varying vec3 localDir,n,eye;uniform vec3 lightDir;
   void main(){
    vec3 r=normalize(n),e=normalize(eye);
    float mu=abs(dot(r,e));
    float altitude=1.082*sqrt(max(0.,1.-mu*mu))-1.;
    vec3 tangent=normalize(r-e*dot(r,e)+e*.0001);
    float day=smoothstep(-.47,.36,dot(tangent,lightDir));
    float glow=exp(-max(0.,altitude)*39.)*(1.-smoothstep(.055,.082,altitude));
    vec3 c=mix(vec3(.034,.113,.48),vec3(.158,.61,1.),day);
    gl_FragColor=vec4(c,glow*(.29+.63*day));
    #include <colorspace_fragment>
   }`
 }))
 air.renderOrder=3;globe.add(air)
 let pin=new T.Mesh(new T.RingGeometry(.034,.045,36),new T.MeshBasicMaterial({color:0xffde70,side:T.DoubleSide}));pin.position.set(0,0,1.07);globe.add(pin)
 let ray=new T.Raycaster()
 function pick(x,y){
 ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},camera)
 let pt=ray.intersectObject(surface)[0]?.point
 if(!pt)return null
 const q=globe.worldToLocal(pt).normalize()
 return spherical(q.x,q.y,q.z)}
 return {globe,camera,scene,pick,render(gl,t,hour,yaw,tilt,dist){
 camera.aspect=innerWidth/innerHeight;camera.position.set(0,0,dist);camera.updateProjectionMatrix()
 globe.rotation.set(tilt,yaw,0,'YXZ');globe.position.x=innerWidth>900?.31:0
 time.value=t;pin.scale.setScalar(1+.19*Math.sin(t*2));stars(camera,t,hour)
 gl.render(scene,camera)}}
}



