import {room} from './rooms.js'
import {marine} from './marine.mjs'
import * as T from 'three'
import {random,clamp} from './world.mjs'
import {kit} from './country.js'
// Small feed-forward controllers. Inputs are proximity, hunger, swell and daylight.
function policy(rows,heads){
 return input=>{
 const layer=rows.map(([b,...w])=>Math.tanh(w.reduce((v,k,i)=>v+k*input[i],b)))
 let score=-Infinity,choice=0
 heads.forEach(([b,...w],j)=>{let val=w.reduce((v,k,i)=>v+k*layer[i],b);if(val>score){score=val;choice=j}})
 return choice}}
const sharkBrain=policy([[-1,2,1,-1,0],[-.9,1,2,-.5,-.2],[-.6,-.2,0,2,0]],[[.25,-.5,-.2,0],[0,1,1,-.3],[0,0,0,2]])
const fishBrain=policy([[-1,3,0,0,0],[-1,0,0,2,0],[-.5,0,1,0,1]],[[0,-1,-1,1.1],[0,2,-.1,0],[0,.1,2,-.3]])
export function ocean(root,h,seed){
 let waveCount=0,t=0,next=56,center=150
 const wave=(x,z)=>Math.sin(.58*x+.34*z+t*1.2)*.104+Math.sin(z*.94-t*1.44+x*.18)*.076
 const danger=(x,z)=>clamp((z-34)/8)*Math.exp(-(((z-center-2*Math.sin(.06*x))/4)**2))
 const height=(x,z)=>wave(x,z)+danger(x,z)*3.65
 let grid=new T.PlaneGeometry(350,290,350,290).rotateX(-Math.PI/2)
 let pos=grid.attributes.position,bathy=[]
 for(let i=0;i<pos.count;i++)bathy.push(clamp((h(pos.getX(i),pos.getZ(i))+5)/5))
 grid.setAttribute('shelf',new T.Float32BufferAttribute(bathy,1))
 let time={value:0},crest={value:200},day={value:1},water=new T.Mesh(grid,new T.ShaderMaterial({
 uniforms:{time,crest,day},vertexShader:`attribute float shelf;uniform float time,crest;varying vec3 p,toEye;varying float b,sw;
 void main(){
 p=position+modelMatrix[3].xyz;b=shelf;float k=(p.z-crest-2.*sin(.06*p.x))/4.;sw=clamp((p.z-34.)/8.,0.,1.)*exp(-k*k)*(1.-smoothstep(92.,142.,abs(p.x)));
 p.y=sin(.58*p.x+.34*p.z+time*1.2)*.104+sin(p.z*.94-time*1.44+p.x*.18)*.076+sw*3.65;
 vec4 mv=modelViewMatrix*vec4(position.x,p.y,position.z,1.);toEye=-mv.xyz*mat3(viewMatrix);gl_Position=projectionMatrix*mv;}`,fragmentShader:`
 varying vec3 p,toEye;varying float b,sw;uniform float time,day;
 void main(){
 float wrinkle=sin(.21*p.x+.31*p.z+time*.32)+sin(.32*p.z+.27*time);
 float ripple=sin(p.x*2.3+sin(p.z*2.+time)+time*.9+wrinkle)+sin(p.z*4.-time*2.+p.x*.57+wrinkle);
 float glints=sin(p.x*6.2+p.z*8.5+time)+sin(p.z*14.+wrinkle-time);
 
 float depth=b+.017*ripple;
 vec3 n=normalize(cross(dFdx(toEye),dFdy(toEye)));vec3 view=normalize(toEye);
 vec3 c=mix(vec3(.009,.105,.192),vec3(.022,.61,.57),smoothstep(.07,.9,depth));
 c+=.014*sin(.3*p.x+p.z+time+wrinkle)+.008*ripple;
 c+=vec3(.58,.81,.85)*smoothstep(1.64,2.,glints)*smoothstep(.9,1.55,ripple);
 c+=vec3(.04,.16,.19)*sw;
 c+=vec3(.5,.6,.66)*pow(max(0.,dot(view,reflect(normalize(vec3(.6,-.64,-.6)),n))),58.)*max(.05,ripple);
 c+=.12*pow(max(0.,1.-abs(dot(n,view))),3.);
 float foam=smoothstep(.83,1.04,depth)+step(.93,fract(depth*6.-time*.19))*smoothstep(.1,.68,depth)*.51+smoothstep(.8,.98,sw+.052*ripple);
 c=mix(c,vec3(.86,.98,1.),clamp(foam,0.,1.));
 c*=mix(vec3(.12,.22,.36),vec3(1.),day);
 c=mix(c,mix(vec3(.016,.036,.075),vec3(.46,.69,.78),day),smoothstep(160.,1210.,length(toEye)));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`}))
 water.name='homeSea';root.add(water)
 let {batch,put,flush}=kit(root)
 const barrel=batch(new T.CylinderGeometry(.83,1,1,16),24),lamps=batch(new T.CylinderGeometry(1,1,1,16),6,true),blocks=batch(new T.BoxGeometry(),240),body=batch(new T.DodecahedronGeometry(1,1),920),fin=batch(new T.ConeGeometry(1,1,5),840)
 let lx=26,lz=34,ly=h(lx,lz)
 barrel.frustumCulled=blocks.frustumCulled=true
 // The keeper's quarters open inland. The lantern and tapered tower sit above the room.
 room(root,(x,y,z,...args)=>put(blocks,lx-x,ly+.14+y,lz-z,...args),lx,ly+.14,lz,Math.PI,3.86,2.04,3.86,0xffefc9)
 put(blocks,lx,ly-.32,lz,4.05,.9,4.05,0x7f7466)
 put(blocks,lx,ly+2.16,lz,4.14,.17,4.14,0x5e4132)
 for(let side of [-1,1]){
   put(blocks,lx+side*1.94,ly+1.18,lz,.104,1.06,1.11,0x3a2b24)
   put(blocks,lx+side*2,ly+1.18,lz,.035,.88,.94,0xe6aa52)
   put(blocks,lx+side*2.04,ly+1.18,lz,.045,.9,.048,0x754931)
   put(blocks,lx+side*2.04,ly+1.18,lz,.045,.05,.95,0x754931)
 }
 for(let i=1;i<5;i++)put(barrel,lx,ly+i*2.1+1,lz,2.4-i*.22,2.14,2.4-i*.22,i%2?0xbf3727:0xffefc9)
 put(barrel,lx,ly+10.6,lz,2,.39,2,0x343442)
 put(lamps,lx,ly+11.6,lz,1,1.68,1,0xffd474)
 for(let i=0;i<12;i++){let a=i*Math.PI/6;put(blocks,lx+Math.sin(a),ly+11.6,lz+Math.cos(a),.1,1.9,.1,0x303345)}
 put(barrel,lx,ly+12.68,lz,1.54,.5,1.54,0xa63220)
 put(barrel,lx,ly+13.08,lz,.91,.58,.91,0x492533)
 for(let i=1;i<5;i++){
  const u=ly+1+i*2.1,v=lz+2.24-i*.22
  put(blocks,lx,u,v,.66,.95,.2,0x253238)
  put(blocks,lx,u,v+.104,.51,.79,.04,0xe9ad60)
  put(blocks,lx,u,v+.14,.052,.83,.057,0x253238)
  put(blocks,lx,u,v+.14,.56,.064,.05,0x253238)
 }
 const beam=new T.Mesh(new T.ConeGeometry(5.2,69,36,1,true).translate(0,-34.5,0).rotateX(-Math.PI/2),new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,uniforms:{day},vertexShader:`varying float a;void main(){a=position.z/69.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying float a;uniform float day;void main(){gl_FragColor=vec4(1.,.79,.41,(1.-a)*(.024+.17*(1.-day)));}`}))
 root.add(beam);beam.position.set(lx,ly+11.6,lz)
 const light=new T.SpotLight(0xffdf8a,2200,83,.095,.42,1.5);light.position.copy(beam.position);root.add(light,light.target)
 const life=marine(h,seed,danger,height,sharkBrain,fishBrain)
 const {actors,patches}=life
 const plankton=batch(new T.OctahedronGeometry(1),patches.length*18,true)
 const krill=batch(new T.IcosahedronGeometry(1,0),patches.length*10,true)
 for(let o of [body,fin,plankton,krill])o.userData.marine=true
 function renderFood(){
   plankton.count=krill.count=0
   for(const p of patches){
     const pulse=.44+.16*Math.sin(t*.48+p.phase)
     for(let j=0;j<Math.ceil(p.plankton*.18);j++){
       const a=p.phase+j*2.4+t*.09,d=.8+Math.sqrt(j)*.91
       const x=p.x+d*Math.sin(a),z=p.z+d*Math.cos(a)
       const w=(.07+.074*pulse)*(.78+.22*Math.cos(t*1.7+j))
       put(plankton,x,height(x,z)+.064,z,w,.043,w*1.45,j%3?0x69edd3:0xc0f9a8,a)
     }
     for(let j=0;j<Math.ceil(p.krill*.10);j++){
       const a=p.phase+j*2.4-.28*t,d=1.32+.8*Math.sin(.87*t+j*7)
       const x=p.x+d*Math.sin(a),z=p.z+d*Math.cos(a)
       put(krill,x,height(x,z)+.076,z,.059,.056,.181,j%2?0xff9867:0xffd19d,a-Math.PI/2)
     }
   }
   flush(plankton,krill)
 }
 function update(now,dt,hour){
 t=now;time.value=t;day.value=clamp(.35-.91*Math.cos(hour*Math.PI/12))
 if(t>=next+26)next=t+85+65*random(seed+13+(waveCount++)*7919)()
 center=crest.value=105-(t-next)*3.2
 beam.rotation.set(.14,t*.6,0,'YXZ')
 light.target.position.set(lx+65*Math.sin(t*.6),ly+1,lz+65*Math.cos(t*.6));light.intensity=(1-day.value)*2300
 life.update(t,dt,day.value)
 renderFood()
 body.count=fin.count=0
 for(let i=0;i<actors.length;i++){
 let a=actors[i]
 if(!a.active)continue
 let pred=a.kind==='Shark',whale=a.kind==='Whale',u=Math.sin(a.angle),v=Math.cos(a.angle)
 let m=whale?2.5:pred?1.22:.55
 let waveTail=Math.sin(t*(whale?2:5)+i)*.46
 function part(o,dx,dy,dz,w,b,l,c,angle=0,roll=0,pitch=0){
 put(o,a.x+m*(dx*v+dz*u),a.y+m*dy,a.z+m*(dz*v-dx*u),w*m,b*m,l*m,c,a.angle+angle,roll,pitch)}
 let coat=whale?0x385372:pred?0x648694:0x3d9fb1
 part(body,0,0,.22,.61,.53,1.58,coat)
 part(body,0,-.195,.39,.548,.37,1.37,0xc0d9d0)
 if(whale)part(body,0,.04,.95,.55,.46,.98,coat)
 part(fin,0,.51,-.22,.148,whale?.45:.94,.475,coat,0,0,-.47)
 part(body,waveTail*.32,0,-1.17,.305,.276,.75,coat,-waveTail*.6)
 part(body,waveTail*.88,0,-1.79,.146,.17,.55,coat,-waveTail)
 for(let k of [-1,1]){
 part(body,k*.69,-.14,.08,whale?.72:.48,.068,.196,coat,k*.52,-k*.34)
 if(whale)part(body,waveTail*1.38+k*.414,.12*Math.sin(t*2),-2.18,.588,.088,.23,coat,k*.44-waveTail)
 else part(body,waveTail*1.38,k*.328,-2.16,.069,.506,.217,coat,-waveTail,0,-k*.55)
 part(body,k*(whale?.522:.478),.1,1.078,.073,.078,.085,0x091927)
 part(body,k*(whale?.565:.524),.132,1.099,.021,.021,.02,0xffefbd)}
 if(whale&&Math.sin(t*.82+a.offset)>.91)for(let j=0;j<6;j++)part(body,.05*j,.53+.16*j,.46,.06,.12,.06,0xe9ffff)
 }
 flush(body,fin)}
 function submerged(v){
 for(let o of [body,fin,plankton,krill])o.position.y=v?-2.75:0
 water.visible=!v
 }
 return {actors,height,danger,update,submerged,catchFish:life.catchFish,diagnostics:life.diagnostics,
   get hunts(){return life.hunts},get eta(){return next+10-t},summon(){next=t-4},
   getState(){return {next,waveCount,hunts:life.hunts,...life.getState()}},
   loadState(s){if(!s)return;next=s.next??next;waveCount=s.waveCount??0;t=s.now??t;life.loadState(s)}}
}

