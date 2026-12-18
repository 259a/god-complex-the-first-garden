import {coast,flock} from './coast.js'
import {ranch} from './ranch.js'
import {people} from './people.js'
import {livestock} from './livestock.js'
export const residents=[]
let farms,stock,folk,aviary,marker
export function stash(s){
 if(folk?.getState)s.peopleState=folk.getState()
 if(stock?.getState)s.farmState=stock.getState()
 s.residentState=residents.map(a=>[a.energy,a.fedUntil||0])
}
import {hour,season} from './world.mjs'
import {physics} from './physics.js'
import {models} from './models.js'
import {wildlife} from './wildlife.js'
let effects,scenery,animals,sky,lastTime=0,night={value:0},autumn={value:0}
export function burst(...args){effects.burst(...args)}
import * as T from 'three'
import {terrain,random,clamp} from './world.mjs'
export const gl=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
document.body.prepend(gl.domElement)
gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap
export const cam=new T.OrthographicCamera(-23,23,14,-14,.1,180),scene=new T.Scene()
const vec=(...a)=>new T.Vector3(...a),color=x=>new T.Color(x)
let root,ground,sea,sun,herd,grass,birds,stones,rings,pointer,dust,H,clock={value:0},frost={value:0},obj=new T.Object3D()
export function size(){
gl.setPixelRatio(Math.min(devicePixelRatio,1.6,Math.sqrt(2800000/(innerWidth*innerHeight))))
gl.setSize(innerWidth,innerHeight)}
size();window.onresize=size
function add(o){root.add(o);return o}
function mesh(g,c){let o=add(new T.Mesh(g,new T.MeshStandardMaterial({color:c,flatShading:true})));o.castShadow=o.receiveShadow=true;return o}
function batch(g,n,c=0xffffff,shadow=true){
let o=add(new T.InstancedMesh(g,new T.MeshStandardMaterial({color:c,flatShading:true}),n));o.frustumCulled=false;o.count=0;o.castShadow=shadow;o.receiveShadow=true;return o}
function put(o,x,y,z,w,h,d,c,a=0,tilt=0,bank=0){
obj.position.set(x,y,z);obj.rotation.set(tilt,a,bank,'YXZ');obj.scale.set(w,h,d);obj.updateMatrix()
o.setMatrixAt(o.count,obj.matrix);if(c)o.setColorAt(o.count,color(c));o.count++}
function flush(o){o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true}
const cone=(n=6)=>new T.ConeGeometry(1,1,n),rock=()=>new T.DodecahedronGeometry(1),box=()=>new T.BoxGeometry(1,1,1)
function ring(r,c,opacity=.8){let m=add(new T.Mesh(new T.RingGeometry(r-.055,r,96),new T.MeshBasicMaterial({color:c,transparent:true,opacity,side:T.DoubleSide,depthWrite:false})));m.rotation.x=-Math.PI/2;return m}
export const sites=[]
export function build(s,wide=true){residents.length=0;farms=stock=folk=aviary=null;sites.length=0;
if(root){root.traverse(o=>{o.geometry?.dispose();o.material?.dispose();o.dispose?.();o.shadow?.dispose()});scene.remove(root)}
root=new T.Group();scene.add(root)
let {h,noise}=terrain(s.seed);let original=h;if(wide)h=coast(h,noise);H=h
let r=random(s.seed+14),pick=a=>a[Math.floor(r()*a.length)]
scene.background=color(0x10334a)
sky=add(new T.HemisphereLight(0xfff9e9,0x9aa7c9,1.65))
sun=add(new T.DirectionalLight(0xffe4ac,2.4));sun.position.set(-18,23,7);sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-39,right:39,top:34,bottom:-34,near:.1,far:120});sun.shadow.camera.updateProjectionMatrix()
sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.035;sun.shadow.bias=-.0002
let g=new T.PlaneGeometry(...(wide?[80,56,224,158]:[48,40,144,120])).rotateX(-Math.PI/2),p=g.attributes.position
for(let i=0;i<p.count;i++){let x=p.getX(i)+r()*.21,z=p.getZ(i)+r()*.21;p.setXYZ(i,x,h(x,z),z)}
g=g.toNonIndexed();g.computeVertexNormals();p=g.attributes.position
let colors=[]
for(let i=0;i<p.count;i+=3){
let x=p.getX(i),z=p.getZ(i),y=(p.getY(i)+p.getY(i+1)+p.getY(i+2))/3,n=noise(x*.24+32,z*.24),slope=g.attributes.normal.getY(i)
let c=color(y<.45?0xffdf9b:y<.72?0xe1c473:y>5.2+n||y>3.8&&slope>.83?0xf1f8ff:y>2.65+n*.4||slope<.64&&y>1.5?(y>3.7?0x697183:0x857c68):n>.42?0xcbbe56:n>-.2?0x94b849:0x579853)
c.multiplyScalar(.87+r()*.22);for(let j=0;j<3;j++)colors.push(c.r,c.g,c.b)}
g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
ground=mesh(g,0xffffff);ground.material.vertexColors=true
ground.material.onBeforeCompile=sh=>{sh.uniforms.fall=autumn;sh.uniforms.ice=frost;sh.uniforms.tick=clock;sh.vertexShader='varying vec3 wp;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwp=position;');sh.fragmentShader='uniform float ice,tick,fall;varying vec3 wp;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
float grain=fract(sin(dot(floor(wp.xz*24.),vec2(13.14,77.1)))*4572.);
float clouds=smoothstep(.42,1.,sin(wp.x*.36+tick*.19)*sin(wp.z*.38+tick*.09)+.21*sin(wp.x*.86+wp.z*.72));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.77,.32,.055),fall*.55*step(diffuseColor.r,diffuseColor.g));
diffuseColor.rgb=mix(diffuseColor.rgb,ice>0.?vec3(.68,.84,.97):vec3(.9,.42,.11),abs(ice)*.72)*(.92+grain*.16-clouds*.25);`)}
// Bathymetry is baked once per seed.
let data=new Uint8Array(512*512)
for(let i=0;i<data.length;i++)data[i]=255*clamp((h((i%512)/512*88-44,Math.floor(i/512)/512*88-44)+5)/7)
let map=new T.DataTexture(data,512,512,T.RedFormat);map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true
sea=add(new T.Mesh(new T.PlaneGeometry(230,230).rotateX(-Math.PI/2),new T.ShaderMaterial({
uniforms:{t:clock,night,depthMap:{value:map}},vertexShader:`varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
fragmentShader:`varying vec2 p;uniform float t,night;uniform sampler2D depthMap;
float hash(vec2 a){return fract(sin(dot(a,vec2(41.3,69.3)))*4375.4);}
void main(){
float d=texture2D(depthMap,p/88.+.5).r;
float w=sin(3.*p.x+sin(p.y*7.+t)+t)+sin(p.y*5.-t*1.7);
float b=d+.009*w;
vec3 c=mix(vec3(.005,.033,.08),vec3(.014,.195,.29),(1.-smoothstep(9.,40.,length(p))));
c=mix(c,vec3(.025,.55,.54),smoothstep(.02,.68,b));
c+=vec3(.054,.15,.11)*step(.39,b);
float wave=fract(b*9.-t*.34);
c=mix(c,vec3(.79,.99,.89),.8*smoothstep(.94,1.,wave)*smoothstep(.32,.64,b)+.53*smoothstep(.65,.73,b));
vec2 q=p*vec2(2.,10.)+vec2(t*.6,sin(p.x*2.+t));
float sparkle=step(.95,hash(floor(q)))*smoothstep(.4,1.,sin(t*2.+hash(floor(q))*370.))*(1.-smoothstep(.05,.5,length(fract(q)-.5)));
c+=.007*w+sparkle*.58;
gl_FragColor=vec4(mix(c,c*vec3(.13,.22,.41),night),1.);
#include <colorspace_fragment>
}`})))
sea.addEventListener('dispose',()=>map.dispose());sea.material.addEventListener('dispose',()=>map.dispose())
let leaves=batch(cone(7),7200),trunks=batch(box(),1800),rocks=batch(rock(),3500),brush=batch(cone(4),6000),crowns=batch(rock(),1700)
for(let i=0;i<(wide?8500:3300);i++){
let x=i<3300?r()*38-19:r()*72-36,z=i<3300?r()*30-15:r()*46-26,y=h(x,z),v=.45+r()*.8
if(wide&&((Math.abs(x)>16&&Math.abs(x)<32&&z>-1.6&&z<13.5)||(Math.abs(x)>8&&Math.abs(z-7)<.9)||(i>=3300&&Math.abs(x)<17&&z>-13)))continue
if(y<-.42||s.stones.some(b=>Math.hypot(b.x-x,b.z-z)<1.4))continue
if(y<.58||y>2.45){if(r()<.42&&y<5)put(rocks,x,y-.09,z,.43*v,.39*v,.39*v,pick([0x787879,0xa49a82,0x535867]),r()*5,r());continue}
if(noise(x*.25+3,z*.31+24)+r()*.7<.59||r()<.23||Math.abs(x)<5&&z>0)continue
put(trunks,x,y+.22*v,z,.09*v,.9*v,.09*v,0x54372a)
if(noise(x*.32+6,z*.4)>.36){let c=pick([0xffb529,0xe86524,0xf59024,0xd44918])
put(crowns,x,y+.86*v,z,.55*v,.56*v,.49*v,c,r()*5);put(crowns,x+.25*v,y+.69*v,z+.23*v,.35*v,.41*v,.4*v,c)}
else{let c=pick([0x136050,0x17554a,0x287349,0x174746,0x358246])
for(let j=0;j<3;j++)put(leaves,x,y+v*(.72+j*.36),z,v*(.46-j*.075),v*.98,v*(.46-j*.075),color(c).multiplyScalar(.79+j*.24),r())}}
for(let i=0;i<5200;i++){let x=r()*34-17,z=r()*26-13,y=h(x,z);if(y>.5&&y<2.34)put(brush,x,y+.055,z,.065,.14+r()*.23,.064,pick([0xffe7a2,0xf6b43d,0x77a12b,0x56852c]),r()*6,r()*.5)}
grass=batch(rock(),1600,0xffffff,false)

birds=batch(box(),60,0xffffff,false)
stones=s.stones.map(b=>{
let y=h(b.x,b.z)
for(let i=0;i<3;i++){let m=mesh(new T.CylinderGeometry(.76-i*.17,.84-i*.17,.29,6),i===1?0xffbd52:0x303541);m.position.set(b.x,y+i*.25,b.z)}
let core=mesh(new T.OctahedronGeometry(.49),0xffcf67);core.position.set(b.x,y+1.58,b.z);core.scale.y=1.68;core.material.emissive.set(0xff9624);core.material.emissiveIntensity=.55
let halo=ring(3.2,0xffefb6,.52);halo.position.set(b.x,1.95,b.z)
return {core,halo,y}})
rings=Array.from({length:20},()=>ring(1,0xffffff));pointer=ring(1,0xffedaf)
let points=[];for(let i=0;i<420;i++)points.push(r()*34-17,r()*4,r()*26-13)
dust=add(new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(points,3)),new T.PointsMaterial({size:.054,color:0xffe3a5,transparent:true,opacity:.72})))
scenery=models(root,h,s.seed,sites,wide);
if(wide){
 farms=ranch(root,h,s.seed);stock=livestock(root,h,s.seed,farms.pens);folk=people(root,h,s.seed,farms.spots);aviary=flock(root,h,s.seed)
 residents.push(...stock.actors,...folk.actors,...aviary.actors)
 folk.loadState(s.peopleState)
 if(s.farmState)stock.loadState?.(s.farmState)
 residents.forEach((a,i)=>{let saved=s.residentState?.[i];if(saved){a.energy=saved[0];a.fedUntil=saved[1]}})
 marker=ring(1,0xffdb6c);marker.visible=false
 let bridge=batch(box(),500)
 for(let dir of [-1,1]){
 for(let j=0;j<=42;j++){
 let x=dir*(10+j*.18),z=7,dy=h(x,z),y=Math.max(dy+.04,1.3)
 put(bridge,x,y,z,.17,.105,1.05,j%2?0xb47c46:0xcd9352)
 if(j%5===0)for(let k of [-1,1])put(bridge,x,y-.5,z+.53*k,.095,1.95,.1,0x72412d)
 }}
}
animals=wildlife(root,h);effects=physics(root,h,s.seed);lastTime=0
return original}
let ray=new T.Raycaster()
export function elevation(x,z){return H(x,z)}
export function hit(x,z){ray.setFromCamera({x:x/innerWidth*2-1,y:1-z/innerHeight*2},cam);let p=ray.intersectObject(ground)[0]?.point;return p&&p.y>.15?{x:p.x,z:p.z}:null}
export function screen(x,y,z){let p=vec(x,y,z).project(cam);return [(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2]}
export function draw(s,t,v,hover,rad,weather,show,selected){
let dt=lastTime?Math.max(0,t-lastTime):0;lastTime=t
let phase=(show?hour(s):10)/24*Math.PI*2,day=-Math.cos(phase),dark=clamp(.46-day*1.45),dusk=clamp(1-Math.abs(day)*2.6)
night.value=dark;autumn.value+=(Number(season(s)===2)-autumn.value)*Math.min(1,dt*2)
sky.intensity=1.65-.76*dark;sky.color.set(0xfff9e9).lerp(color(0x7599ff),dark)
sun.position.set(-22*Math.sin(phase),10+Math.abs(day)*16,9).multiplyScalar(2)
sun.color.set(0xffe4ac).lerp(color(0xff8c46),dusk).lerp(color(0x91baff),dark)
sun.intensity=2.4-dark*1.38
dust.material.color.set(dark>.5?0xffef5c:0xfff6cf);dust.material.size=.054+.069*dark
scenery(t,dt,dark)
if(show&&farms){
 let hr=hour(s)
 farms.update(t,dt,hr,weather);stock.update(t,dt,hr,weather);folk.update(t,dt,hr,weather);aviary.update(t,dt,hr,weather)
 let b=residents[-selected-1];marker.visible=!!b
 if(b){marker.position.set(b.x,(b.y??H(b.x,b.z))+.1,b.z);marker.scale.setScalar(b.kind==='cow'?.95:.57)}
}
effects.update(t,dt,weather);animals(s.herd,t,dt,selected)

clock.value=t;frost.value+=(weather-frost.value)*.035
let aspect=innerWidth/innerHeight,w=v.width
Object.assign(cam,{left:-w/2,right:w/2,top:w/aspect/2,bottom:-w/aspect/2})
let center=vec(v.x,v.y??1.5,v.z),a=v.angle
cam.position.copy(center).add(vec(Math.sin(a)*48,48*v.pitch,Math.cos(a)*48));cam.lookAt(center);cam.updateProjectionMatrix();cam.updateMatrixWorld()
grass.count=0
for(let f of s.food){if(f.f<.12||grass.count>=1600)continue;let y=f.y??(f.y=H(f.x,f.z));if(y>.15)put(grass,f.x,y+.08,f.z,.29*f.f,.35*f.f,.3*f.f,f.f>.7?0xc8e83d:0x69942a)}
flush(grass)
birds.count=0;birds.visible=!show
for(let i=0;i<17;i++){let a=t*.15+i*4.1,x=Math.sin(a)*(9+i%5),z=Math.cos(a)*8,y=5+i%4*.61
for(let k of [-1,1])put(birds,x+k*.19*Math.sin(a),y+.1*Math.sin(t*5+i),z+k*.19*Math.cos(a),.47,.035,.12,0x182739,a+Math.PI/2,0,k*.59*Math.sin(t*5+i))}
flush(birds);dust.position.y=.8+.46*Math.sin(t);dust.position.x=Math.sin(t*.46)
stones.forEach(({core,halo,y},i)=>{core.position.y=y+1.65+.16*Math.sin(t*2+i);core.rotation.y=t;let c=s.stones[i].p>=1?0x65ffdf:0xffac34;core.material.emissive.set(c);halo.visible=show;halo.material.color.set(c)})
rings.forEach((o,i)=>{let b=s.zones[i];o.visible=!!b;if(b){o.position.set(b.x,1.91,b.z);o.scale.setScalar([0,4,6,4,4,3][b.t]);o.material.color.set([0,0x9fff55,0xffbf43,0x86eaff,0xff91ff,0xff4433][b.t]);o.material.opacity=.5+.3*Math.sin(t*4)}})
pointer.visible=!!hover&&rad>0;if(hover){pointer.position.set(hover.x,Math.max(1.95,H(hover.x,hover.z)+.2),hover.z);pointer.scale.setScalar(rad)}
gl.render(scene,cam)}

