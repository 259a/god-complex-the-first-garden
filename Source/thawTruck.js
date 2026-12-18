import * as T from 'three'

const {PI,sin,cos,abs,min,max}=Math,half=PI/2
const red=0xc33120,ox=0x8d241d,trim=0xe8cc9c,steel=0x59636c,dark=0x232932,glass=0x234453,snow=0xe5f4fa,gold=0xffaa24,oak=0x915037
const cube=new T.BoxGeometry(),round=new T.CylinderGeometry(.5,.5,1,16)
// Bake static panels into one indexed mesh per articulated part.
function forge(){
 const points=[],colors=[],indices=[],o=new T.Object3D(),v=new T.Vector3(),tint=new T.Color()
 function put(g,x,y,z,w,h,d,c,p=0,yaw=0,r=0){
  o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(p,yaw,r,'YXZ');o.updateMatrix()
  const off=points.length/3,a=g.attributes.position
  tint.set(c)
  for(let i=0;i<a.count;i++){
   v.fromBufferAttribute(a,i).applyMatrix4(o.matrix)
   points.push(v.x,v.y,v.z);colors.push(tint.r,tint.g,tint.b)
  }
  for(const j of g.index.array)indices.push(j+off)
 }
 function mesh(name,lit=false){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals()
  const m=new T.Mesh(g,lit?new T.MeshBasicMaterial({vertexColors:true}):new T.MeshStandardMaterial({vertexColors:true,roughness:.72}))
  m.castShadow=!lit;m.receiveShadow=!lit;m.name=name
  return m
 }
 return {b:(...a)=>put(cube,...a),c:(...a)=>put(round,...a),mesh}
}
function tire(){
 const {b,c,mesh}=forge()
 c(0,0,0,.815,.365,.815,0x171e26,0,0,half)
 for(let j=0;j<20;j++){
  const a=j*PI/10
  b(0,.411*cos(a),.411*sin(a),.367,.068,.086,0x2b3035,a,(j%2?1:-1)*.135)
 }
 for(const k of [-1,1]){
  c(.186*k,0,0,.515,.024,.515,trim,0,0,half)
  c(.2*k,0,0,.417,.025,.417,ox,0,0,half)
  c(.223*k,0,0,.202,.068,.202,steel,0,0,half)
  for(let j=0;j<6;j++)c(.22*k,.145*cos(j*PI/3),.145*sin(j*PI/3),.04,.026,.04,dark,0,0,half)
 }
 return mesh('Studded snow tire')
}
export function truck(delivery=false){
 const root=new T.Group(),springs=new T.Group(),{b,c,mesh}=forge(),bulbs=forge()
 root.name='Northbound • field truck';root.add(springs)
 b(0,.591,0,1.53,.305,4.35,dark)
 const doors={}
 if(delivery){
  b(0,.79,.8,1.64,.17,2.62,red)
  b(0,1.05,1.46,1.64,.4,1.29,red)
  b(0,1.12,.675,1.52,.41,.28,dark)
  b(0,1.01,-.44,1.61,.49,.12,red)
  for(const k of [-1,1]){
   b(k*.368,.963,.04,.615,.2,.68,0x604838)
   b(k*.368,1.22,-.271,.61,.57,.137,0x6c5040,-.12)
   b(k*.368,1.56,-.28,.37,.23,.145,0x604838)
   const door=doors[k]=new T.Group(),panel=forge()
   door.position.set(k*.79,0,.76);springs.add(door)
   panel.b(0,1.01,-.54,.089,.47,1.08,red)
   panel.b(-k*.052,1.012,-.54,.027,.34,1.01,dark)
   panel.b(0,1.517,-1.037,.078,.568,.067,red)
   panel.b(0,1.785,-.54,.089,.055,1.06,red)
   panel.b(0,1.237,-.54,.094,.035,1.08,trim)
   panel.b(-k*.094,1.038,-.56,.105,.066,.484,0x4e4039)
   panel.b(-k*.082,1.137,-.67,.049,.055,.18,steel)
   panel.b(k*.055,1.061,-.895,.054,.045,.18,steel)
   panel.b(k*.148,1.358,-.063,.258,.049,.056,dark)
   panel.b(k*.253,1.428,-.066,.139,.213,.078,steel)
   door.add(panel.mesh('Cab door'))
   const window=new T.Mesh(cube,new T.MeshStandardMaterial({color:0xadd8ec,transparent:true,opacity:.19,depthWrite:false}))
   window.scale.set(.018,.51,.972);window.position.set(0,1.51,-.52);door.add(window)
  }
  const screen=new T.Mesh(cube,new T.MeshStandardMaterial({color:0x8db9c8,transparent:true,opacity:.17,depthWrite:false}))
  screen.scale.set(1.46,.58,.03);screen.position.set(0,1.514,.834);screen.rotation.x=-.22;springs.add(screen)
 }else b(0,.974,.8,1.64,.53,2.62,red)
 b(0,1.26,1.494,1.38,.185,1.24,red)
 b(0,1.365,1.36,1.32,.032,.55,snow)
 if(!delivery)b(0,1.49,.196,1.51,.65,1.318,glass)
 if(!delivery)b(0,1.509,.839,1.47,.591,.095,glass,-.22)
 b(0,1.835,.177,1.71,.14,1.466,trim)
 b(0,1.921,.15,1.64,.054,1.366,snow)
 b(0,1.52,.896,.035,.58,.039,dark,-.22)
 b(0,1.5,-.455,1.6,.655,.082,red)
 b(0,1.54,-.505,1.24,.399,.035,glass)
 b(0,1.008,2.13,1.45,.453,.11,dark)
 for(let j=-2;j<=2;j++)b(0,1.019+j*.083,2.193,.968,.028,.029,trim)
 b(0,.67,2.214,2.05,.184,.179,steel)
 b(0,.753,2.311,.497,.193,.168,dark)
 c(0,.781,2.372,.092,.328,.092,steel,0,0,half)
 b(0,.67,-2.239,2.06,.157,.196,steel)
 b(0,.81,-1.349,1.76,.129,1.708,ox)
 const gate=new T.Group(),panel=forge()
 gate.position.set(0,.79,-2.166);springs.add(gate)
 panel.b(0,.245,0,1.839,.49,.098,red)
 panel.b(0,.379,-.064,.363,.056,.066,dark)
 const links=[],flaps=[],axles=[]
 let reverse
 if(delivery){
  // Enamel letters read left to right in the rear mirror-free chase view.
  const font={S:[15,16,14,1,30],N:[17,25,21,19,17],O:[14,17,17,17,14],W:[17,17,21,21,10],L:[16,16,16,16,31],I:[31,4,4,4,31],E:[31,16,30,16,31]}
  panel.b(0,.213,-.056,1.344,.227,.029,ox)
  panel.b(0,.213,-.073,1.282,.188,.014,0x5e2625)
  for(const [i,char] of [...'SNOWLINE'].entries()){
   for(const [row,mask] of font[char].entries())for(let j=0;j<5;j++)
    if(mask&(16>>j))panel.b(.154*(3.5-i)+.024*(2-j),.213+.027*(2-row),-.084,.0245,.0275,.011,trim)
  }
  panel.b(0,.405,-.104,.283,.021,.022,steel)
  panel.b(0,.488,-.01,1.475,.037,.102,snow)
  const white=forge()
  for(let i=-5;i<=5;i++)b(i*.122,.884,-1.35,.037,.022,1.564,steel)
  for(const k of [-1,1]){
   panel.c(k*.531,.026,-.073,.071,.256,.071,steel,0,0,half)
   panel.b(k*.533,.068,-.066,.159,.095,.029,steel)
   for(const y of [.058,.376])panel.c(k*.668,y,-.092,.034,.026,.034,trim,half)
   panel.b(k*.475,.405,-.06,.447,.032,.025,trim)
   b(k*.745,.683,-2.341,.486,.134,.041,dark)
   white.b(k*.75,.683,-2.368,.204,.071,.019,0xe1f8ff)
   b(k*.906,.683,-2.366,.058,.072,.018,gold)
   b(k*.399,.6,-2.294,.081,.173,.111,ox)
   c(k*.401,.538,-2.295,.061,.126,.061,gold,0,0,half)
   const flap=forge()
   flap.b(0,-.24,0,.399,.492,.048,0x181e25)
   flap.b(0,-.401,-.026,.323,.047,.015,ox)
   for(const x of [-.133,0,.133])flap.c(x,-.049,-.028,.032,.021,.032,steel,half)
   const mud=flap.mesh('Flexible splash shield')
   mud.position.set(k*.863,.698,-1.977);springs.add(mud);flaps.push(mud)
  }
  b(0,.647,-2.346,.459,.163,.029,trim)
  for(let j=-3;j<=3;j++)b(j*.055,.643,-2.364,j%2?.032:.018,.084,.013,dark)
  reverse=white.mesh('Reverse lamps',true);springs.add(reverse)
  reverse.material.color.setScalar(.14)
  for(const z of [-1.463,1.433]){
   const shaft=forge()
   shaft.c(0,0,0,.106,1.776,.106,dark,0,0,half)
   shaft.c(0,0,0,.308,.26,.308,steel,half)
   const axle=shaft.mesh('Live axle');root.add(axle);axle.position.z=z;axles.push(axle)
   for(const k of [-1,1]){
    const strut=forge()
    strut.c(0,.5,0,.064,1,.064,trim)
    strut.c(0,.257,0,.108,.534,.108,red)
    for(let j=0;j<5;j++)strut.c(0,.14+j*.088,0,.135,.038,.135,gold)
    const link=strut.mesh('Coilover')
    root.add(link)
    links.push({mesh:link,anchor:new T.Vector3(k*.473,.706,z-.285),end:new T.Vector3(k*.717,.44,z-.199),dir:new T.Vector3(),up:new T.Vector3(0,1,0)})
   }
  }
 }else{
 panel.b(0,.141,-.06,.58,.143,.044,trim)
 for(let j=-4;j<=4;j++)panel.b(.18*j,.275,-.054,.041,.12,.02,ox)
 }
 gate.add(panel.mesh('Hinged tailgate'))
 const brake=forge()
 for(const k of [-1,1]){
  b(k*.786,1.519,.807,.097,.61,.104,red,-.22)
  b(k*.793,1.516,-.342,.119,.61,.15,red)
  if(!delivery){
  b(k*.781,1.493,.511,.041,.566,.044,dark)
  b(k*.825,1.156,.206,.033,.046,1.25,trim)
  b(k*.848,1.061,-.19,.054,.045,.18,steel)
  b(k*.938,1.358,.697,.258,.049,.056,dark)
  b(k*1.043,1.428,.694,.139,.213,.078,steel)
  }
  b(k*.925,.524,-.04,.225,.088,1.568,steel)
  b(k*.838,1.031,-1.371,.16,.482,1.679,red)
  b(k*.85,1.281,-1.391,.179,.053,1.71,snow)
  b(k*.808,1.023,-2.231,.146,.261,.054,ox)
  brake.b(k*.808,1.024,-2.263,.122,.223,.021,0xff4222)
  for(const z of [-1.463,1.433]){
   b(k*.896,1.023,z,.327,.155,1.126,red)
   b(k*.932,1.112,z,.249,.031,.878,snow)
   for(const dir of [-1,1])b(k*.894,.899,z+dir*.582,.335,.13,.325,ox,.894*dir)
   if(!delivery&&k===1)c(0,.45,z,.109,1.775,.109,dark,0,0,half)
  }
  c(k*.686,1.048,2.146,.353,.12,.353,trim,half)
  bulbs.c(k*.686,1.048,2.218,.27,.049,.27,0xffe795,half)
  b(k*.855,1.159,2.108,.098,.082,.057,gold)
  b(k*.446,1.378,.955,.596,.031,.023,dark,0,0,.135)
  b(k*.638,1.997,.19,.051,.128,1.277,dark)
  b(0,2.063,.18+k*.459,1.494,.055,.059,steel)
  for(const x of [.226,.552]){
   c(k*x,2.163,.653,.205,.135,.205,dark,half)
   bulbs.c(k*x,2.163,.728,.159,.025,.159,0xffdfa2,half)
  }
  // Cargo straps, roof blanket, fuel and radio mast
  b(.269+k*.22,2.22,.125,.063,.299,.669,oak)
  if(delivery)continue
  b(k*.393,1.048,-1.049,.698,.374,.72,oak)
  b(k*.393,1.263,-1.049,.73,.071,.745,trim)
  for(const x of [-1,1])b(k*.393+x*.225,1.271,-1.049,.058,.083,.77,steel)
 }
 b(.269,2.212,.125,.813,.265,.644,0x466352)
 b(-.41,2.255,.125,.386,.357,.551,gold)
 b(-.41,2.459,.125,.253,.081,.06,dark)
 const rod=forge()
 rod.c(0,.666,0,.026,1.332,.026,dark);rod.b(0,1.332,0,.055,.08,.055,gold)
 const aerial=rod.mesh('Whip antenna');aerial.position.set(-.747,1.378,-.506);springs.add(aerial)
 if(!delivery){
 c(.31,1.076,-1.727,.74,.365,.74,dark)
 c(.31,1.27,-1.727,.441,.04,.441,steel)
 for(let j=0;j<3;j++)c(-.45,1.03+j*.12,-1.698,.116,.637,.116,oak,0,0,half)
 }
 // Rescue shovel strapped to the right bedside.
 b(.951,1.108,-1.481,.044,.052,1.159,trim)
 b(.946,1.108,-1.963,.058,.251,.34,steel)
 b(.956,1.108,-.811,.066,.155,.124,gold)
 const shell=mesh('Enamel, frost and expedition pack'),lamps=bulbs.mesh('Warm beams',true)
 const indicators=forge()
 for(const k of [-1,1]){
  indicators.b(k*.808,1.192,-2.27,.123,.068,.035,gold)
  indicators.b(k*.855,1.159,2.141,.094,.08,.027,gold)
 }
 const blink=indicators.mesh('Hazard flashers',true);springs.add(blink);blink.visible=false
 const tails=brake.mesh('Stop lights',true)
 springs.add(shell,lamps,tails)
 const cargo=new T.Group(),web=forge()
 springs.add(cargo);cargo.position.set(0,.88,-1.34)
 for(const k of [-1,1]){
  web.b(0,.91,k*.34,1.41,.05,.09,gold)
  for(const j of [-1,1])web.b(j*.71,.455,k*.34,.054,.91,.09,gold)
 }
 const straps=web.mesh('Tie downs');cargo.add(straps);straps.visible=false
 const loads=new Map()
 let open=0
 function rig(s,kind,dt,motion){
  for(const k of [-1,1])if(doors[k])doors[k].rotation.y=motion?.side===k?-k*motion.swing:0
  const v=s.car
  open+=((s.gate?1:0)-open)*(1-Math.exp(-dt*11))
  gate.rotation.x=-open*half
  blink.visible=!!s.hazards&&s.t%1<.5
  tails.material.color.setScalar(v.braking?2.7:s.lights?.8:.22)
  wheels.forEach((w,i)=>{w.position.y=.445+(v.wheel?.[i]||0)})
  springs.position.y=s.bob;springs.rotation.set(s.tip,0,s.lean)
  if(delivery){
   reverse.material.color.setScalar(v.signed<-.05||v.reverse?2.1:.14)
   springs.updateMatrix()
   links.forEach(({mesh,anchor,end,dir,up},i)=>{
    end.y=wheels[i].position.y
    dir.copy(anchor).applyMatrix4(springs.matrix).sub(end)
    mesh.position.copy(end);mesh.scale.y=dir.length()
    mesh.quaternion.setFromUnitVectors(up,dir.normalize())
   })
   axles.forEach((a,i)=>{
    const l=wheels[2*i].position.y,r=wheels[2*i+1].position.y
    a.position.y=(l+r)/2;a.rotation.z=Math.atan2(r-l,1.76)
   })
   flaps.forEach((f,i)=>{
    const speed=v.signed??v.v
    f.rotation.x=max(-.21,min(.61,speed*.026))+.04*sin(s.t*22+i)*min(1,abs(speed)/6)+.12*(v.wheel?.[i]||0)
   })
  }
  aerial.rotation.z=-s.lean*2+s.sway*2+.026*sin(s.t*8)
  aerial.rotation.x=s.tip*2+.06*sin(s.t*9)*min(1,v.v/8)
  if(s.bed!=null)straps.scale.y=kind==='fuel'?.79:kind==='wood'?.65:.57
  cargo.visible=s.bed!=null?s.bed>0:s.loaded;straps.visible=s.secured
  if(cargo.visible&&!loads.has(kind)){
   const group=new T.Group()
   for(const j of [-1,1])for(const k of [-1,1]){
    const m=crate(kind);m.scale.setScalar(.78);m.position.set(j*.355,0,k*.34);group.add(m)
   }
   const top=crate(kind);top.position.y=kind==='fuel'?.71:.46;top.scale.setScalar(.66);group.add(top)
   cargo.add(group);loads.set(kind,group)
  }
  for(const [name,obj] of loads){
   obj.visible=name===kind
   if(s.bed!=null)obj.children.forEach((m,i)=>{
    m.visible=i<s.bed&&!(motion?.bedPick&&i===s.bed-1)
    m.position.set(i===0?-.36:.36,0,0);m.scale.setScalar(.78)
   })
  }
  cargo.position.x=max(-.1,min(.1,s.sway));cargo.rotation.z=s.sway*.55
  cargo.position.y=.88+(s.secured?0:min(.15,abs(s.bobRate||0)*.1))
 }
 const wheel=tire(),wheels=[]
 for(const z of [-1.463,1.433])for(const k of [-1,1]){
  const w=wheel.clone();w.position.set(k*.88,.445,z);root.add(w);wheels.push(w)
 }
 let last=0,spin=0
 function animate(t,speed=0,steer=0,lights=false){
  spin=(spin+min(.16,max(0,t-last))*speed/.445)%(2*PI);last=t
  wheels.forEach(w=>w.rotation.set(spin,w.position.z>0?steer*.45:0,0,'YXZ'))
  const drive=min(1,abs(speed)/6)
  springs.position.y=(.003+.018*drive)*sin(t*16)
  springs.rotation.set(.012*drive*cos(t*10),0,steer*drive*.046)
  lamps.material.color.setScalar(lights?1:.41)
 }
 animate(0)
 return {root,animate,rig}
}
export function crate(kind){
 const {b,c,mesh}=forge(),paint=({food:0xd99d29,fuel:0xb64327,wood:oak,med:0xe5eef4,ammo:0x576f52})[kind]||oak
 b(0,.111,0,.89,.183,.768,oak)
 for(const s of [-1,1]){
  b(s*.377,.052,0,.108,.104,.833,dark)
  b(0,.291,s*.361,.892,.19,.061,paint)
  b(s*.428,.291,0,.067,.194,.705,paint)
  for(const k of [-1,1])b(s*.4,.256,k*.355,.096,.374,.094,trim)
 }
 if(kind==='wood'){
  for(let j=0;j<3;j++)for(let i=j;i<4;i++){
   const x=(i-1.5-j*.5)*.193
   c(x,.31+j*.161,0,.202,.913,.202,j%2?oak:0x693a25,half)
   for(const k of [-1,1])c(x,.31+j*.161,.462*k,.146,.025,.146,trim,half)
  }
 }else if(kind==='fuel'){
  for(const x of [-.242,0,.242]){
   b(x,.532,0,.211,.558,.549,red)
   b(x,.879,0,.083,.064,.337,dark)
   for(const k of [-1,1])b(x,.845,k*.144,.08,.116,.064,dark)
   c(x,.853,.213,.083,.084,.083,gold)
  }
 }else if(kind==='food'){
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   const y=.5+.04*cos(2*i+j)
   c(i*.234,y,j*.218,.203,.338,.203,(i+j)%2?gold:0x78a858)
   c(i*.234,y+.16,j*.218,.211,.044,.211,trim)
  }
 }else{
  b(0,.42,0,.813,.358,.682,paint);b(0,.622,0,.873,.073,.731,paint)
  if(kind==='med'){
   b(0,.663,0,.401,.021,.133,red);b(0,.663,0,.133,.023,.401,red)
  }else for(let i=-1;i<=1;i++)b(i*.11,.663,0,.064,.027,.317,gold)
  for(const k of [-1,1])b(k*.317,.483,0,.053,.388,.756,dark)
 }
 const root=new T.Group();root.name=kind+' cache';root.add(mesh(kind));return root
}

