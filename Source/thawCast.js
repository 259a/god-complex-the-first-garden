import * as T from 'three'

// Local +Z is forward. Bake the costume once, then only move the bones.
export function actor(kind,index=0){
 const {sin,cos,abs,min,max,PI}=Math
 const hero=kind==='hero',human=hero||kind==='survivor',brute=kind==='brute',fast=kind==='runner'
 const id=Math.abs(Math.trunc(index))%6
 const coat=hero?0xff6615:human?[0x227d88,0x9e3655,0x85a043,0x4269b4,0xbd7727,0x8451a5][id]:
  brute?0x384f52:fast?0x803648:[0x496772,0x564f57,0x596344,0x376453,0x504157,0x446082][id]
 const dark=0x182033,black=0x111722,boot=0x432e2d,belt=0x603f34,silver=0xb4c9ce,
  cream=0xffedc3,trim=human?cream:0x9aaeb2,fur=0xcda879,ice=0x83f5e0,
  skin=human?[0xecaf77,0x9f5836,0xb46949,0xf6c194,0x7a4332,0xbc8152][id]:brute?0x699477:0x86b29a,
  hair=human?[0x432d2f,0x352526,0xcd7136,0x704635,0x291f25,0x503133][id]:0x364443,
  accent=human?(hero?0xffbe37:0xfe5335):fast?0xff9550:ice
 const root=new T.Group(),rig=new T.Group(),parts=[],scratch=new T.Object3D()
 root.name='Thaw '+kind+' '+index

 const joint=(parent,x,y,z)=>{
  const b=new T.Object3D()
  b.position.set(x,y,z);parent.add(b);return b
 }
 const pelvis=joint(rig,0,.87,0),torso=joint(pelvis,0,0,0),head=joint(torso,0,.62,.025)
 function put(bone,x,y,z,w,h,d,color,pitch=0,roll=0,yaw=0,shape=0){
  scratch.position.set(x,y,z);scratch.scale.set(w,h,d)
  scratch.rotation.set(pitch,yaw,roll,'YXZ');scratch.updateMatrix()
  parts.push({bone,shape,color,m:scratch.matrix.clone()})
 }
 const ball=(...a)=>put(...a,0,0,0,1)
 put(pelvis,0,.012,0,.393,.2,.28,dark)
 for(let j=0;j<4;j++)ball(torso,0,.087+j*.124,0,.542+.014*j,.24,.397,coat)
 put(torso,0,.313,.187,.026,.48,.026,dark)
 put(torso,0,.49,.21,.045,.074,.024,silver)
 put(torso,0,.074,0,.523,.073,.366,belt)
 put(torso,0,.075,.196,.099,.062,.034,silver)
 for(const k of [-1,1]){
  put(torso,k*.152,.084,.185,.106,.129,.075,boot)
  put(torso,k*.152,.131,.227,.102,.036,.014,belt)
  put(torso,k*.142,.335,.169,.117,.104,.037,coat)
  put(torso,k*.142,.38,.192,.12,.017,.012,trim)
 }
 if(human){
  // Canvas frame pack, bedroll, compressions, buckles and rescue patch.
  put(torso,0,.32,-.245,.443,.511,.242,hero?0x285464:dark)
  put(torso,0,.266,-.389,.328,.259,.091,belt)
  put(torso,0,.329,-.44,.343,.089,.025,boot)
  put(torso,0,.58,-.299,.586,.145,.168,0x63978b)
  for(const k of [-1,1]){
   put(torso,k*.18,.58,-.299,.051,.153,.18,boot)
   put(torso,k*.192,.422,.132,.059,.334,.077,dark,0,k*.135)
   put(torso,k*.184,.446,.178,.064,.04,.02,silver)
   put(torso,k*.22,.264,-.245,.093,.237,.152,dark)
  }
  put(torso,0,.246,-.444,.044,.119,.012,cream)
  put(torso,0,.246,-.444,.121,.038,.012,cream)
  for(let j=0;j<13;j++){
   const a=(j-6)*.32
   ball(torso,.262*sin(a),.57+.047*cos(a),-.184*cos(a),.174,.164,.138,j%3?cream:fur)
  }
 }else{
  put(torso,0,.306,.185,.044,.542,.041,belt,0,-.77)
  for(let j=0;j<(brute?13:6);j++){
   const x=.239*sin(j*2+id)
   put(torso,x,.58,-.112,.068,.213+.107*sin(j*3.7),.068,j%2?ice:0x408e84,-.39,-x*3)
  }
  for(let j=0;j<4;j++)put(torso,.074,.295-j*.042,.203,.134,.019,.016,0x361c32,0,.42)
 }
 put(head,0,.107,0,.329,.35,.314,skin)
 put(head,0,.167,-.085,.353,.31,.228,hair)
 put(head,0,.078,.177,.062,.069,.068,skin)
 for(const k of [-1,1]){
  put(head,k*.164,.105,.005,.049,.093,.078,skin)
  put(head,k*.077,.143,.163,.098,.062,.02,black)
  put(head,k*.077,.145,.176,.052,.04,.016,human?cream:accent)
  put(head,k*.076,.191,.172,.113,.025,.021,hair,0,k*(human?.1:.31))
 }
 if(human){
  put(head,0,-.008,.034,.393,.129,.375,dark)
  put(head,0,.031,.217,.34,.031,.025,accent,0,.041)
  ball(head,0,.276,-.014,.417,.283,.418,coat)
  put(head,0,.221,0,.388,.082,.371,dark)
  if(hero){
   put(head,0,.256,.198,.161,.094,.055,boot)
   put(head,0,.26,.234,.114,.058,.023,0xffffbd)
   for(const k of [-1,1]){
    put(head,k*.184,.138,.011,.058,.143,.132,coat)
    put(head,k*.079,.145,.188,.14,.094,.036,0x264656)
    put(head,k*.068,.166,.21,.088,.017,.008,0x91d9e1,0,.17)
   }
  }else ball(head,0,.417,-.043,.119,.11,.113,cream)
 }else{
  put(head,0,.002,.147,.203,.081,.055,0x322034,0,.106)
  for(let j=0;j<4;j++)put(head,j*.052-.076,.021,.181,.029,.04,.017,cream)
  put(head,-.078,.293,.01,.177,.055,.305,hair,0,.25)
  if(brute)for(const k of [-1,1])ball(torso,.311*k,.505,0,.388,.346,.47,0x487274)
 }
 const legs=[],arms=[]
 for(const k of [-1,1]){
  const hip=joint(pelvis,k*.117,0,0),knee=joint(hip,0,-.37,0),foot=joint(knee,0,-.375,0)
  legs.push({hip,knee,foot,k})
  put(hip,0,-.184,0,.195,.388,.223,dark)
  put(hip,k*.099,-.185,0,.044,.159,.163,0x35424f)
  put(knee,0,-.153,0,.182,.367,.2,0x273440)
  ball(knee,0,-.026,.084,.193,.181,.134,black)
  put(knee,0,-.217,0,.203,.064,.226,trim)
  put(foot,0,.038,.049,.209,.195,.334,boot)
  put(foot,0,-.059,.048,.219,.061,.351,black)
  put(foot,0,.031,.179,.202,.085,.103,dark)
  const shoulder=joint(torso,k*.285,.475,0),elbow=joint(shoulder,0,-.293,0)
  arms.push({shoulder,elbow,k})
  ball(shoulder,0,-.105,0,.234,.403,.267,coat)
  put(shoulder,0,-.154,0,.207,.042,.23,human?cream:dark)
  ball(elbow,0,-.092,0,.209,.326,.215,human||k===1?coat:skin)
  put(elbow,0,-.185,0,.189,.07,.19,human?dark:trim)
  ball(elbow,0,-.282,.016,.163,.211,.173,human?boot:skin)
  ball(elbow,-k*.059,-.262,.074,.079,.108,.084,human?belt:skin)
  if(!human)for(let j=-1;j<=1;j++)put(elbow,j*.044,-.402,.021,.029,.149,.043,skin,-.17)
  if(hero&&k===1){
   put(elbow,0,-.286,.113,.086,.17,.151,black)
   put(elbow,0,-.399,.188,.104,.358,.092,0x364051)
   put(elbow,0,-.584,.185,.069,.095,.065,black)
  }
 }
 const geometries=[new T.BoxGeometry(),new T.DodecahedronGeometry(.5)]
 const material=new T.MeshStandardMaterial({flatShading:true,roughness:.87})
 const batches=geometries.map((g,i)=>{
  const list=parts.filter(a=>a.shape===i)
  const mesh=new T.InstancedMesh(g,material,list.length)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),2)
  mesh.castShadow=mesh.receiveShadow=true
  list.forEach((a,j)=>mesh.setColorAt(j,new T.Color(a.color)))
  root.add(mesh);return {mesh,list}
 })
 if(brute)rig.scale.set(1.46,1.15,1.35)
 if(fast)rig.scale.set(.89,.95,.92)
 const tmp=new T.Matrix4()
 let phase=id*1.27,prev
 function animate(t=0,speed=0,attack=0){
  const dt=prev===undefined?0:max(0,min(.16,t-prev));prev=t
  const drive=min(1,abs(speed)/(human?2:1.25)),hit=min(1,max(0,attack))
  phase+=dt*(drive*4+abs(speed)*1.93)
  const wave=sin(phase),breath=sin(t*2.75+id)
  pelvis.position.y=.089+.745*cos(wave*drive*(human?.65:fast?.79:.43))*cos(.058) + .005*breath
  torso.rotation.set((human?.03:fast?.62:.29)+drive*.108-hit*.124,.17*wave*drive,(human?.02:.115)*sin(phase+.94))
  head.rotation.set(-torso.rotation.x*.76+.047*breath,-.13*wave*drive+.087*sin(t+id),human?0:.195*sin(t*2+id))
  for(const {hip,knee,foot,k} of legs){
   const stride=wave*k*drive*(human?.65:fast?.79:.43)
   const bend=.116+max(0,cos(phase)*k)*drive*.86
   hip.rotation.x=stride-bend*.54;knee.rotation.x=bend;foot.rotation.x=-stride-bend*.46
  }
  for(const {shoulder,elbow,k} of arms){
   const carry=hero&&k===1
   shoulder.rotation.set(human?(carry?-.31:.06)+k*drive*wave*(carry?.19:.53)-hit*.86:-1.26+k*.31*wave-hit*.7,0,k*(.122+.044*breath))
   elbow.rotation.x=human?(carry?-.77+hit*.36:-.251-drive*.28):-.21+.126*breath
  }
  // rig stays detached, so the actor's world transform is applied only by root.
  rig.updateMatrixWorld(true)
  for(const {mesh,list} of batches){
   for(let j=0;j<list.length;j++){
    const a=list[j]
    mesh.setMatrixAt(j,tmp.multiplyMatrices(a.bone.matrixWorld,a.m))
   }
   mesh.instanceMatrix.needsUpdate=true
  }
 }
 animate()
 return {root,animate}
}


