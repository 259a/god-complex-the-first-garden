import {innerTube} from './tube.js'
import {horse} from './horse.js'
import {floorAt} from './rooms.js'
import * as T from 'three'
import {normalize,POLE,distance} from './geography.js'
import {clamp} from './world.mjs'
const {sin,cos,abs,max,min,hypot,PI,exp}=Math
const V=(...args)=>new T.Vector3(...args)
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
const damp=(a,b,k,dt)=>a+(b-a)*(1-exp(-k*dt))

// Local-space articulated rig. Reuse two instance buffers even when camping.
function rowan(root){
 const ink=0x202337,leather=0x653627,rust=0xb86a32,red=0xcc3926,teal=0x157e7a,sea=0x225455
 const gold=0xf5ac34,linen=0xffe6b4,skin=0xc8794b,hair=0x392532,sole=0x271e24
 const make=(g,n)=>{
  const m=new T.InstancedMesh(g,new T.MeshStandardMaterial({flatShading:true}),n)
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.castShadow=m.receiveShadow=true
  m.frustumCulled=false;m.count=0;root.add(m);return m
 }
 const blocks=make(new T.BoxGeometry(),160),round=make(new T.CylinderGeometry(.5,.5,1,10),40)
 const light=new T.PointLight(0xffa235,3,4)
 light.position.set(.76,.55,.44);light.visible=false;root.add(light)
 const obj=new T.Object3D(),tint=new T.Color(),dir=V(),up=V(0,1,0),middle=V(),plane=V()
 const pelvis=new T.Object3D(),spine=new T.Object3D(),head=new T.Object3D()
 const shaft=new T.Matrix4(),scarf=new T.Object3D(),supine=new T.Matrix4().makeRotationY(PI)
 function stamp(m,frame,color){
  obj.updateMatrix()
  m.setMatrixAt(m.count,frame?shaft.multiplyMatrices(frame.matrix,obj.matrix):obj.matrix)
  m.setColorAt(m.count++,tint.set(color))
 }
 function shape(m,frame,x,y,z,w,l,d,col,pitch=0,roll=0,yaw=0){
  obj.position.set(x,y,z);obj.scale.set(w,l,d);obj.rotation.set(pitch,yaw,roll,'YXZ');stamp(m,frame,col)
 }
 const box=(frame,...a)=>shape(blocks,frame,...a),tube=(frame,...a)=>shape(round,frame,...a)
 function point(frame,x,y,z){return V(x,y,z).applyMatrix4(frame.matrix)}
 function attach(frame,parent,x,y,z,pitch=0,roll=0,yaw=0){
  frame.position.set(x,y,z);frame.rotation.set(pitch,yaw,roll,'YXZ')
  frame.updateMatrix()
  if(parent)frame.matrix.premultiply(parent.matrix)
 }
 function segment(a,b,w,d,col){
  dir.subVectors(b,a)
  const length=dir.length()
  if(length<.0001)return
  obj.position.copy(a).lerp(b,.5);obj.scale.set(w,length+.016,d)
  obj.quaternion.setFromUnitVectors(up,dir.normalize());stamp(blocks,null,col)
 }
 // A constrained hinge bends toward a pole vector. The boot remains planted
 // while the hip travels over it, including when each foot has a different height.
 function limb(a,b,pole,l,w,upper,lower,band){
  dir.subVectors(b,a)
  const span=dir.length();dir.normalize()
  plane.copy(pole).addScaledVector(dir,-pole.dot(dir)).normalize()
  middle.copy(a).lerp(b,.5).addScaledVector(plane,Math.sqrt(max(.0001,l*l-.25*span*span)))
  segment(a,middle,w,w*1.09,upper)
  segment(middle,b,w*.86,w*.94,lower)
  segment(middle.clone().lerp(b,.68),middle.clone().lerp(b,.84),w*.96,w,band)
 }
 function bed(t){
  box(null,0,.039,0,.947,.079,1.94,sea)
  box(null,0,.108,.614,.631,.133,.388,linen)
  box(null,0,.387,-.361,.812,.131,1.09,0x94392c)
  for(const k of [-1,1]){
   box(null,.37*k,.226,-.362,.081,.29,1.092,red)
   box(null,0,.461,.102*k,.813,.019,.06,rust)
   box(null,0,.459,.056*k,.813,.022,.018,linen)
  }
  tube(null,.76,.139,.44,.256,.156,.256,leather)
  tube(null,.76,.317,.44,.174,.216,.174,gold)
  tube(null,.76,.453,.44,.279,.066,.279,leather)
  for(const k of [-1,1])box(null,.76+.092*k,.32,.44,.021,.263,.024,ink)
  light.intensity=2.9+.24*sin(t*16)+.14*cos(t*23)
 }
 function torso(t,motion,sleep){
  box(spine,0,.252,0,.419,.477,.269,teal)
  box(spine,0,.087,0,.437,.081,.307,leather)
  box(spine,0,.085,.167,.107,.076,.026,gold)
  box(spine,0,.088,.182,.057,.036,.011,leather)
  box(spine,0,.272,.141,.043,.271,.025,sea)
  for(let i=0;i<3;i++)box(spine,0,.194+.081*i,.155,.023,.024,.011,gold)
  box(spine,0,.481,.014,.453,.103,.331,red)
  box(spine,0,.459,.163,.227,.083,.046,red,0,.217)
  tube(spine,0,.54,.018,.217,.122,.209,skin)
  if(root.userData.cowboy){
   box(spine,0,.254,-.135,.446,.375,.061,0x76402b)
   for(const k of [-1,1]){
    box(spine,k*.158,.273,.145,.134,.36,.041,0x91502f,0,-k*.107)
    box(spine,k*.229,.064,.013,.086,.135,.202,leather)
    box(spine,k*.271,.074,.021,.018,.055,.082,gold)
    box(spine,k*.144,.284,.176,.101,.11,.021,leather)
   }
   attach(scarf,spine,.087,.469,-.134,-.44+.23*sin(t*5),.1,.24*sin(t*3))
   box(scarf,0,0,-.157,.137,.034,.412,red)
   box(scarf,0,.021,-.406,.091,.04,.167,red,.18+.25*sin(t*6))
  }else if(!sleep){
   // Expedition roll, shoulder straps, side pockets, canteen and compass.
   box(spine,0,.27,-.252,.384,.404,.218,leather)
   box(spine,0,.343,-.383,.353,.127,.064,rust)
   box(spine,0,.19,-.384,.326,.139,.045,0x76412d)
   tube(spine,0,.477,-.292,.151,.481,.151,linen,0,PI/2)
   for(const k of [-1,1]){
    box(spine,k*.153,.299,.152,.052,.33,.033,leather,0,k*.107)
    box(spine,k*.148,.288,.172,.057,.047,.013,gold)
    box(spine,k*.148,.288,.18,.028,.023,.012,leather)
    box(spine,k*.112,.265,-.42,.044,.282,.023,ink)
    box(spine,k*.112,.284,-.438,.055,.052,.012,gold)
    tube(spine,k*.151,.477,-.292,.164,.039,.164,leather,0,PI/2)
    box(spine,k*.212,.184,-.234,.096,.207,.138,rust)
   }
   tube(spine,-.219,.224,-.273,.149,.204,.149,0x829e97)
   tube(spine,-.219,.34,-.273,.084,.048,.084,ink)
   tube(spine,.146,.222,.194,.099,.023,.099,gold,PI/2)
   tube(spine,.146,.222,.211,.071,.018,.071,linen,PI/2)
   box(spine,.146,.222,.226,.014,.059,.012,red,0,-.52)
   attach(scarf,spine,.133,.473,-.134,-.167-.15*motion+.2*motion*sin(t*6),.12,.12*sin(t*3))
   box(scarf,0,0,-.148,.117,.034,.325,red)
   box(scarf,0,.02,-.361,.116,.033,.132,red,.33+.26*sin(t*7))
  }
  box(head,0,0,.031,.332,.323,.329,skin)
  box(head,0,.057,-.093,.368,.235,.187,hair)
  box(head,0,.133,.041,.358,.079,.282,hair)
  box(head,0,.146,.184,.318,.033,.057,hair)
  box(head,0,-.041,.207,.054,.049,.049,skin)
  box(head,0,-.102,.198,.097,.013,.013,leather)
  const eyes=sleep||t%4.27<.104?.009:.047
  for(let k of [-1,1]){
   box(head,k*.166,-.023,.036,.051,.079,.065,skin)
   box(head,k*.158,.079,.094,.041,.127,.138,hair)
   box(head,k*.077,.003,.201,.037,eyes,.013,ink)
   if(eyes>.04)box(head,k*.077-.006,.017,.211,.012,.011,.008,linen)
   box(head,k*.08,.058,.201,.057,.014,.009,hair,0,k*.09)
  }
  if(root.userData.cowboy){
   tube(head,0,.173,.02,.784,.046,.669,0x673522)
   tube(head,0,.273,.012,.427,.221,.435,0x9d562b)
   tube(head,0,.206,.012,.453,.066,.45,0x382023)
   for(const k of [-1,1]){
    box(head,k*.349,.201,0,.099,.047,.274,0x7a4127,0,k*.49)
    tube(head,k*.074,.38,.014,.223,.05,.341,0xb16c38)
   }
   box(head,0,.209,.239,.076,.075,.019,gold,0,.785)
  }else if(!sleep){
   tube(head,0,.176,.02,.622,.043,.589,gold)
   tube(head,0,.254,.018,.409,.139,.417,0xd48329)
   tube(head,0,.218,.018,.423,.054,.425,red)
   tube(head,0,.317,.017,.367,.044,.381,0xe59b32)
   box(head,-.211,.314,.019,.051,.223,.064,linen,.17,.441)
   box(head,-.242,.391,.009,.057,.058,.061,teal,.17,.441)
  }
 }
 return function pose(t,phase,pace,run,wet,air,sleep,lean,land,fatigue,footGround,turn,vertical,seat,angling){
  blocks.count=round.count=0;light.visible=!!sleep&&!root.userData.bed
  const breathing=sin(t*(1.82+fatigue*1.22))*(.009+.014*fatigue)
  const walk=seat?0:pace*(1-wet)*(1-air)
  const bounce=-cos(phase*2)*walk*(.024+.017*run)
  const bank=.046*walk*sin(phase)+.165*wet*sin(t*3.72)+clamp(turn*.12,-.14,.14)
  const centerY=seat?seat.y:sleep?.288:.578+bounce-land+.188*wet+.018*wet*sin(t*2.42)
  attach(pelvis,null,0,centerY,seat?seat.z:sleep?-.033:-.034*lean,sleep?PI/2:wet*1.072,0,0)
  if(sleep)pelvis.matrix.multiply(supine)
  attach(spine,pelvis,0,breathing,0,sleep?0:lean*(1-wet)+fatigue*.105+.51*land,bank,.082*walk*cos(phase))
  attach(head,spine,0,.693,.023,sleep?0:-lean*.62-.84*wet,0,sleep?0:.104*(1-pace)*sin(t*1.69))
  torso(t,walk,sleep)
  for(let k of [-1,1]){
   const cycle=phase+(k===1?0:PI),f=(cycle/(PI*2)%1+1)%1
   const duration=.5-.16*run,support=f<duration,progress=support?f/duration:(f-duration)/(1-duration)
   const swing=support?0:sin(progress*PI)
   const stride=(support?.5-progress:smooth(progress)-.5)*(.63+.172*run)
   const ankle=point(pelvis,k*.112,0,0),shoulder=point(spine,k*.262,.431,0)
   const dz=stride*walk,dx=k*.113
   const rise=seat?0:footGround(dx,dz)
   const foot=V(dx,.092+rise+swing*(.153+.095*run)*walk,dz)
   foot.lerp(point(pelvis,dx,-.388,k*.189-.081*vertical),air)
   foot.lerp(point(pelvis,dx,-.525,k*.17*sin(4.62*t)),wet)
   if(sleep)foot.set(dx,.181,-.81)
   if(seat){ankle.x=k*.158;foot.copy(seat.boots[k>0?1:0])}
   if(!sleep){
    limb(ankle,foot,V(k*(seat?.63:.135),0,1),seat?.322:.279,.163,ink,0x354456,leather)
    const tilt=seat?-.086:-.27*swing*walk+.71*wet+.27*air
    box(null,foot.x,foot.y,foot.z+.031,.178,.132,.267,leather,tilt)
    box(null,foot.x,foot.y-.06,foot.z+.039,.183,.047,.273,sole,tilt)
    box(null,foot.x,foot.y+.01,foot.z+.121,.17,.071,.106,rust,tilt)
   }
   const hand=point(spine,k*.287,.019+.145*run*pace,.068-.71*dz+.145*run*pace)
   hand.lerp(point(spine,k*.405,.38+.16*k,.18),air)
   const stroke=t*3.47+PI*(k===1?1:0)
   hand.lerp(point(spine,k*(.338+.124*cos(stroke)),.37+.408*sin(stroke),.343*cos(stroke)),wet)
   if(sleep)hand.set(-k*.271,.291,.083)
   if(seat)hand.copy(seat.hands[k>0?1:0])
   else if(angling&&!sleep&&wet<.18)hand.set(k>0?.222:.142,k>0?.894:.969,k>0?.296:.412)
   if(k===-1&&root.userData.cowboy){
    const c=root.userData.cowboy,base=seat?seat.y:.578
    if(c.loop||c.throwing)hand.set(-.39,base+(c.loop?.602:.282),c.loop?.23:.31)
    if(c.draw){
     hand.set(-.314,base+.354+.1*c.kick,.445)
     // Brass star focus for the arcade coin challenge.
     box(null,hand.x,hand.y+.074,hand.z+.126,.104,.117,.35,0x354253,-c.kick*.28)
     tube(null,hand.x,hand.y+.087,hand.z+.245,.128,.117,.128,0xf4b443,PI/2)
     box(null,hand.x,hand.y+.101,hand.z-.02,.106,.098,.071,gold,0,PI/4)
    }
   }
   limb(shoulder,hand,V(k*.258,-.27,-1),.25,.135,teal,sea,gold)
   box(null,hand.x,hand.y,hand.z,.118,.126,.14,skin)
   box(null,hand.x-.056*k,hand.y+.01,hand.z+.038,.049,.071,.059,skin)
  }
  if(sleep&&!root.userData.bed)bed(t)
  for(let m of [round,blocks]){
   m.instanceMatrix.needsUpdate=true
   if(m.instanceColor)m.instanceColor.needsUpdate=true
  }
 }
}
export function traveller(world,h,data,solid){
 const root=new T.Group(),rider=new T.Group(),pose=rowan(rider),mount=horse(root),raft=innerTube(root)
 root.add(rider);rider.userData.cowboy=world.userData.cowboy
 root.visible=false;world.add(root)
 const p={kind:'Traveller',name:'Rowan',eyeHeight:1.18,activity:'On foot',energy:data.energy??100,x:0,y:0,z:0,angle:0}
 data.packKg=clamp(data.packKg??8,0,40)
 const mass=68+data.packKg,load=mass/76
 let mounted=false,horsePhase=0,horseTired=false
 p.horseEnergy=clamp(data.horseEnergy??100,0,100)
 p.mounted=false
 let afloat=false
 function setFloat(on){
  afloat=raft.boat.visible=p.tubing=data.tubing=on
  if(on)p.tubeReady=data.tubeReady=false
  if(!on){rider.position.y=0;rider.rotation.z=0}
 }
 function tube(){
  if(afloat){setFloat(false);return 'Tube packed · Swimming'}
  if(p.tubeReady){p.tubeReady=data.tubeReady=false;return 'Tube packed'}
  if(resting||mounted||passage(p.x,p.z))return 'Ready your tube outdoors on foot'
  if(!water){p.tubeReady=data.tubeReady=true;return 'Tube ready · Walk into deep water'}
  if(stream(p.x,p.z)?.fall>.4)return 'Wait for calmer water'
  setFloat(true);return 'Afloat · WASD to paddle · T to pack'
 }
 function changeMount(on){
  mounted=data.mounted=p.mounted=mount.group.visible=on
  data.horseEnergy=p.horseEnergy
  p.eyeHeight=on?2.11:1.18
  jumping=0
  if(!on){
   const factor=min(1,3.2/max(.01,hypot(vx,vz)))
   vx*=factor;vz*=factor
  }
 }
 let checkedX=Infinity,checkedZ=0,checkedY=0,checkedA=0
 function fits(x,y,z,a,full){
  if(!full&&abs(checkedX-x)+abs(checkedZ-z)+abs(checkedY-y)+1.4*abs(checkedA-a)<.087)return true
  // A second capsule above the saddle accounts for the rider and lintels.
  const sa=sin(a),ca=cos(a)
  if(solid(world,x,y+.98,z))return false
  for(const [dx,dz,dy] of (full?footprint:lead)){
   const u=x+dx*ca+dz*sa,v=z+dz*ca-dx*sa
   if(solid(world,u,y+dy,v))return false
   if(full&&abs(surface(u,v)-y)>.83)return false
  }
  checkedX=x;checkedY=y;checkedZ=z;checkedA=a
  return true
 }
 const lead=[[0,1.71,.62],[-.252,.44,.22],[.252,.44,.22],[0,-.83,.23]]
 const footprint=[...lead,[-.27,-.57,.41],[.27,-.57,.41],[0,.68,.87]]
 function ride(){
  if(resting)return 'Wake up before riding.'
  if(passage(p.x,p.z))return 'Leave the tunnel to ride.'
  if(water||p.y<.13&&!world.userData.cowboy)return 'Find dry ground to call Juniper.'
  if(!grounded)return 'Land first.'
  if(mounted){changeMount(false);return 'Dismounted · on foot'}
  if(!fits(p.x,p.y,p.z,p.angle,true))return 'Find open, level ground for Juniper.'
  changeMount(true)
  return 'Riding Juniper · Shift to gallop · Space to jump'
 }
 let vx=0,vz=0,vy=0,phase=0,grounded=true,water=false,resting=false
 let jumping=0,grace=0,exhausted=false,pace=0,sprint=0,wet=0,air=0,lean=0,turn=0,impact=0,spring=0,restDelay=0
 const passage=(x,z)=>world.userData.underground?.sample(x,p.y,z)
 const stream=(x,z)=>{
  const q=world.userData.flow?.(x,z)
  return q&&abs(q.offset)<=q.width*1.08?q:null
 }
 function surface(x,z){
  const cave=passage(x,z)
  if(cave)return cave.floor
  const base=floorAt(world,x,z,bedrock(x,z))
  return world.userData.buildings?.level(x,z,p.y,base)??base
 }
 function bedrock(x,z){
  if(abs(x)<109&&abs(z)<109)return h(x,z)
  // The streamed terrain uses a four metre grid with two triangles per cell.
  const i=Math.floor(x/4)*4,j=Math.floor(z/4)*4,u=(x-i)/4,v=(z-j)/4
  return u+v<=1?h(i,j)*(1-u-v)+h(i+4,j)*u+h(i,j+4)*v:h(i+4,j+4)*(u+v-1)+h(i,j+4)*(1-u)+h(i+4,j)*(1-v)
 }
 function sample(dx,dz){
  const a=sin(p.angle),b=cos(p.angle)
  return clamp(surface(p.x+dx*b+dz*a,p.z+dz*b-dx*a)-p.y,-.19,.217)
 }
 function start(x,z,angle=0){
  p.y=Number.isFinite(data.y)&&hypot(data.x-x,data.z-z)<.5?data.y:bedrock(x,z)
  for(let i=0;i<99;i++){
   const u=x+Math.sqrt(i)*.88*sin(i*2.4),v=z+Math.sqrt(i)*.88*cos(i*2.4)
   if(!passage(u,v)?.solid&&!solid(world,u,surface(u,v),v)){x=u;z=v;break}
  }
  const floor=surface(x,z)
  p.x=x;p.z=z;p.y=max((stream(x,z)?.level||0)-.73,floor);p.angle=angle;p.eyeHeight=1.18
  water=floor<(stream(x,z)?.level||0)-.61;grounded=!water;resting=false;wet=+water
  vx=vz=vy=phase=pace=sprint=air=lean=turn=impact=spring=restDelay=jumping=grace=0
  exhausted=p.energy<3
  horsePhase=0;horseTired=p.horseEnergy<4
  changeMount(!!data.mounted&&grounded&&(world.userData.cowboy||p.y>.13)&&fits(p.x,p.y,p.z,p.angle,true))
  p.tubeReady=!!data.tubeReady
  setFloat(water&&!!data.tubing)
  root.position.set(x,p.y,z);root.rotation.y=angle
 }
 function jump(){
  if(resting||water||(mounted?p.horseEnergy<3:p.energy<1))return
  jumping=.115
 }
 function canRest(){
  return grounded&&!water&&surface(p.x,p.z)>.22&&[-1,1].every(k=>abs(surface(p.x+k*sin(p.angle),p.z+k*cos(p.angle))-p.y)<.41)
 }
 function update(t,dt,keys,yaw,eyes,sleep){
  resting=!!sleep
  if(resting&&mounted)changeMount(false)
  root.visible=!eyes||resting||mounted;rider.visible=!eyes||resting
  const f=+!!keys.w-+!!keys.s,r=+!!keys.d-+!!keys.a
  const input=resting?0:hypot(f,r)
  const ux=(sin(yaw)*f-cos(yaw)*r)/max(1,input),uz=(cos(yaw)*f+sin(yaw)*r)/max(1,input)
  const beforeX=p.x,beforeZ=p.z
  if(p.energy<2)exhausted=true
  if(p.energy>14)exhausted=false
  if(resting){vx=vz=vy=jumping=0;air=wet=pace=sprint=impact=spring=lean=turn=0}
  const fatigue=smooth((30-p.energy)/30)
  if(p.horseEnergy<4)horseTired=true
  if(p.horseEnergy>22)horseTired=false
  const run=!!(input&&keys.shift&&!water&&(mounted?!horseTired:!exhausted))
  const n=Math.ceil(dt*90)
  const d=n?dt/n:0
  let horizontal=0,uphill=0
  for(let j=0;j<n;j++){
   const now=t-d*(n-1-j)
   const floor=surface(p.x,p.z)
   if(grounded)grace=.084
   else grace=max(0,grace-d)
   if(jumping>0&&!passage(p.x,p.z)&&!world.userData.buildings?.interior(p)&&grace>0&&!water&&!resting&&(mounted?p.horseEnergy>=3:p.energy>=1)){
    vy=mounted?5.86:5.42*(1-.14*fatigue)/Math.sqrt(load)
    grounded=false;grace=jumping=0;spring=1.64
    if(mounted)p.horseEnergy-=2.86
    else p.energy=max(0,p.energy-1.12*load)
    restDelay=1
   }
   jumping=max(0,jumping-d)
   let grade=0
   if(input&&grounded)grade=clamp((surface(p.x+.46*ux,p.z+.46*uz)-floor)/.46,-1,1.5)
   const slopeFactor=1/(1+.54*max(0,grade)+.27*grade*grade)
   const target=mounted?(run?13.8:5.28)*slopeFactor*(1-.24*smooth((28-p.horseEnergy)/28)):(afloat?(keys.shift&&!exhausted?5.15:3.56):water?2.45:run?6.7:2.88)*slopeFactor*(1-.27*fatigue)/Math.sqrt(load)
   if(input){
    // Limit the planar change in velocity to an available traction impulse.
    const ax=target*ux-vx,az=target*uz-vz
    const grip=afloat?4.4:water?7.4:mounted?(grounded?13.48:3.4):grounded?(run?20.4:17.6):5.65
    const impulse=min(1,grip*d/(load*max(.00001,hypot(ax,az))))
    vx+=ax*impulse;vz+=az*impulse
   }else if(!resting){
    // Water drag and ground braking are stronger than air resistance.
    const drag=afloat?.93:water?4.14:mounted&&grounded?4.91:grounded?8.1:.43
    const factor=exp(-d*drag/load)
    vx*=factor;vz*=factor
    if(grounded){
     const friction=max(0,1-(d*5.77)/max(.00001,hypot(vx,vz)))
     vx*=friction;vz*=friction
    }
   }
   // Resolve axes separately to slide along walls; cancel only blocked momentum.
   for(let axis=0;axis<2;axis++){
    const river=water&&stream(p.x,p.z)
    const drift=river?(afloat?1.35:1)*(1-river.lake)*(.84+river.fall*2.8):0
    const speed=axis===0?vx+drift*(river?.dx||0):vz+drift*(river?.dz||0)
    if(abs(speed)<.000001)continue
    const X=p.x+(axis===0?speed*d:0),Z=p.z+(axis===1?speed*d:0)
    const [x,z]=normalize(X,Z),y=surface(x,z)
    const tunnel=passage(x,z)
    const obstacle=tunnel&&(tunnel.solid||mounted)||y-p.y>(grounded?.378:water?.43:.075)
    if(afloat&&solid.blocked?.(x,p.y+.61,z,.68,.33)){
     if(axis===0)vx=0;else vz=0
     continue
    }
    if(obstacle||solid(world,x,max(y,p.y),z)||mounted&&!fits(x,max(y,p.y),z,p.angle,false)){
      if(axis===0)vx=0;else vz=0
      continue
    }
    if(abs(Z)>POLE){vz=-vz;vx=-vx;p.angle+=PI}
    p.x=x;p.z=z
   }
   const ground=surface(p.x,p.z)
   const advance=hypot(vx,vz)*d
   horizontal+=advance
   if(grounded&&advance>0)uphill+=max(0,ground-floor)
   // Hysteresis prevents rapid toggling at the shoreline.
   const current=stream(p.x,p.z),surfaceY=current?.level||0
   const submerged=water?ground<surfaceY-.45&&p.y<surfaceY+.7:ground<surfaceY-.65&&p.y<surfaceY-.11
   if(submerged){
    if(mounted)changeMount(false)
    if(p.tubeReady&&!(current?.fall>.4))setFloat(true)
    if(!water){vy=max(vy*.27,-1.65);impact=.045}
    water=true;grounded=false;grace=0
    const swell=.063*sin(now*2.1+p.x*.13)+.031*sin(now*3.38+p.z*.27)
    const level=surfaceY-.719+swell-.051*(load-1)
    vy+=((level-p.y)*47-11.2*vy)*d
    p.y+=vy*d
    if(p.y<ground){p.y=ground;vy=max(vy,0)}
   }else{
    if(afloat)setFloat(false)
    water=false
    const wasGrounded=grounded
    p.y+=vy*d-7.5*d*d;vy-=15*d
    grounded=p.y<=ground+(wasGrounded?.263:0)
    if(grounded){
      if(!wasGrounded&&vy< -1.22){
       const impulse=min(9,abs(vy))*Math.sqrt(load)
       spring+=impulse*.82
       p.energy=max(0,p.energy-max(0,impulse-6.6)*.36)
      }
      p.y=ground;vy=0
    }
   }
   // A damped compression spring carries landing weight into pelvis and camera.
   spring+=(-352*impact-24*spring)*d
   impact=clamp(impact+spring*d,-.048,.151)
  }
  const moved=distance(beforeX,beforeZ,p.x,p.z)
  const speed=dt>0?horizontal/dt:0
  const motion=min(1,speed/2.16)
  const running=mounted?smooth((speed-5.1)/6.9):smooth((speed-2.9)/2.78)
  if((speed>.04||eyes)&&!p.angling){
   const target=eyes?yaw:Math.atan2(vx,vz)
   const delta=Math.atan2(sin(target-p.angle),cos(target-p.angle))
   const next=p.angle+delta*(1-exp(-dt*(mounted?6.25:water?6:eyes?18:12)))
   if(!mounted||abs(next-p.angle)<.00001||fits(p.x,p.y,p.z,next,false))p.angle=next
   turn=damp(turn,delta,11,dt)
  }else turn=damp(turn,0,11,dt)
  pace=damp(pace,motion,14,dt)
  sprint=damp(sprint,running,11,dt)
  wet=damp(wet,+water,6.4,dt)
  air=damp(air,+(!grounded&&!water),17,dt)
  lean=damp(lean,.074*pace+.196*sprint+.109*air,10,dt)
  phase=(phase+horizontal*(PI*(1-.32*sprint)/(.63+.172*sprint)))%(2*PI)
  if(mounted)horsePhase=(horsePhase+horizontal*2*PI/(2.11+3.77*sprint))%(2*PI)
  restDelay=max(0,restDelay-dt)
  const exertion=motion*(afloat?(input?(keys.shift?.35:.079):0):water?.428:run?.804:.058)*load
  const recover=resting?1:motion>.08||restDelay>0?0:water?.041:.223
  p.energy=clamp(p.energy+(mounted?.078*dt:(recover-exertion)*dt-uphill*.095*load),0,100)
  p.horseEnergy=clamp(p.horseEnergy+(resting?2.7:!mounted?.74:motion<.08?1.35:run?-1.36:.32)*dt-(mounted?uphill*.105:0),0,100)
  data.horseEnergy=p.horseEnergy
  p.activity=sleep?.bed?'Sleeping in bed':resting?'Sleeping under the stars':afloat?(input?'Paddling the tube':'Floating'):water?'Swimming':mounted?(!grounded?'Jumping with Juniper':motion<.08?'In the saddle':run?'Galloping':'Trotting'):!grounded?'Airborne':motion<.08?'Taking in the view':run?'Running':'Walking'
  const rideFloat=afloat?raft.draw(t,input?pace:0,turn,p,stream(p.x,p.z)):null
  const seat=rideFloat?rideFloat.seat:mounted?mount.draw(t,horsePhase,pace,sprint,air,impact,sample,turn):null
  if(rideFloat){rider.position.y=rideFloat.y;rider.rotation.z=rideFloat.roll}
  p.eyeHeight=rideFloat?rideFloat.y+.816:seat?2.11+(seat.y-1.52)*.58:1.18-.134*wet-.44*impact-.018*cos(phase*2)*pace
  data.x=p.x;data.z=p.z;data.y=p.y;data.angle=p.angle;data.energy=p.energy;data.distance=(data.distance||0)+moved
  p.reason=Math.floor(data.distance)+' m travelled'+(mounted?' · Juniper '+Math.round(p.horseEnergy)+'%':'')
  root.position.set(p.x,p.y+.009,p.z);root.rotation.y=p.angle
  rider.userData.bed=root.userData.bed=sleep?.bed
  if(sleep?.bed){const bed=sleep.bed;root.position.set(bed.x,bed.y-.11,bed.z);root.rotation.y=bed.angle}
  root.visible=rider.visible||mounted||afloat
  if(rider.visible)pose(t,phase,pace,sprint,afloat?0:wet,air,resting,afloat?-.085:lean,impact,fatigue,sample,turn,clamp(vy/5,-1,1),seat,p.angling)
 }
 return {p,root,start,update,jump,canRest,ride,tube,get mounted(){return mounted}}
}





