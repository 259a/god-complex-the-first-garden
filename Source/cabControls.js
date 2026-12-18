import * as T from 'three'
import {gear} from './gearbox.mjs'
import {clamp} from './world.mjs'

const {sin,cos,PI}=Math
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
const steel=0x849395,black=0x111a20,rust=0xe06b25,leather=0x78452b
export function cabControls(s,dash,wheel,eye,group,box,mesh){
 const hits=[],ray=new T.Raycaster(),labels=[],switches=[]
 const pt=new T.Vector3(),axis=new T.Vector3(0,0,1)
 function mark(parent,x,y,z,w,h,text,ink='#ffe4ac'){
  const canvas=document.createElement('canvas')
  canvas.width=256;canvas.height=64
  const g=canvas.getContext('2d');g.fillStyle=ink;g.textAlign='center'
  g.font='bold 48px Consolas, monospace';g.fillText(text,128,48,249)
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;labels.push(map)
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
  m.position.set(x,y,z);parent.add(m);return m
 }
 function hit(parent,x,y,z,w,h,d,key,hint){
  const hbox=box(parent,x,y,z,w,h,d,0)
  hbox.material.visible=false;hbox.userData={key,hint};hits.push(hbox)
  return hbox
 }
 const horn=hit(wheel,0,0,.036,.128,.08,.044,'n',()=> 'Sound horn')
 const board=group(dash,.311,-.36,-.565)
 box(board,0,0,-.035,.309,.264,.079,0x232d32)
 box(board,0,0,.006,.294,.248,.012,black)
 for(const x of [-.14,.14])for(const y of [-.116,.116])box(board,x,y,.015,.008,.008,.004,steel)
 const config=[
 ['l','LIGHTS',()=>s.lights?'Low beams':'Off'],
 ['p','WIPERS',()=>['Off','Low','High'][s.wipers]],
 ['j','HAZARD',()=>s.hazards?'Flashing':'Off'],
 ['g','GATE',()=>s.gate?'Open':'Closed'],
 ['i','ENGINE',()=>s.ignition?'Running':'Off'],
 ['u','GEARS',()=>s.manual?'Manual':'Auto'],
 ['y','DEFROST',()=>s.fan?'On':'Off'],
 ['t','STRAPS',()=>s.secured?'Secured':'Loose']]
 for(const [i,[key,label,value]] of config.entries()){
  const x=(i%4-1.5)*.068,y=i<4?.044:-.066
  const pivot=group(board,x,y,.033)
  const button=box(pivot,0,0,0,.05,.056,.023,key==='j'?0x972914:key==='i'?0x92552c:0x36454a)
  box(pivot,0,-.01,.013,.03,.003,.002,steel)
  const led=box(pivot,0,.012,.013,.026,.006,.003,0x2b3231)
  mark(board,x,y+.045,.019,.066,.018,label)
  const proxy=hit(board,x,y+.005,.039,.063,.089,.042,key,()=>label+' · '+value())
  switches.push({key,pivot,button,led,value,proxy})
 }
 box(dash,.211,-.764,-.242,1.58,.08,1.33,0x172027)
 box(dash,.292,-.636,-.252,.296,.23,.644,0x283237)
 box(dash,.292,-.52,-.252,.29,.014,.641,0x435050)
 const mount=group(dash,.209,-.513,-.307)
 for(let i=0;i<4;i++)box(mount,0,i*.011,0,.098-i*.013,.014,.102-i*.014,black)
 const stick=group(mount,0,.024,0)
 box(stick,0,.053,0,.017,.113,.017,steel)
 const knob=mesh(stick,new T.SphereGeometry(.038,16,12),leather,0,.118,0)
 for(let j=-1;j<=1;j++)box(stick,j*.011,.155,0,.002,.002,.028,0xffd798)
 box(stick,0,.156,0,.024,.002,.002,0xffd798)
 const shift=hit(stick,0,.118,0,.08,.085,.08,']',()=> 'Shifter · left + / right −')
 const handbrake=group(dash,.342,-.496,-.122)
 box(handbrake,0,0,-.095,.026,.027,.195,steel)
 box(handbrake,0,0,-.164,.043,.048,.136,black)
 box(handbrake,0,0,-.236,.028,.031,.017,0xe2ab51)
 const brake=hit(handbrake,0,0,-.15,.079,.076,.206,'h',()=>s.parking?'Release handbrake':'Set handbrake')
 for(const k of [-1,1]){
  box(dash,k*.39,-.634,.168,.402,.229,.446,0x694433)
  for(let i=-2;i<=2;i++)box(dash,k*.39+i*.07,-.517,.183,.062,.012,.357,0x805737)
 }
 const pedals=[]
 for(const [i,x] of [-.166,.003].entries()){
  const pad=group(dash,x,-.612,-.565)
  box(pad,0,.046,-.012,.019,.16,.019,steel)
  box(pad,0,0,0,.086,.112,.025,black)
  for(let j=-2;j<=2;j++)box(pad,0,j*.018,.016,.074,.006,.01,steel)
  pedals.push(pad)
 }
 const arms=[]
 for(const k of [-1,1]){
  const hand=group(dash)
  box(hand,0,0,.016,.061,.081,.059,leather)
  box(hand,k*.003,0,.047,.046,.061,.009,0x995536)
  box(hand,0,-.042,.026,.07,.026,.059,0x242b2c)
  const digits=[]
  for(let i=0;i<4;i++){
   const knuckle=group(hand,k*.023,.031-i*.016,.011)
   box(knuckle,k*.009,0,-.015,.022,.015,.044,0x985530)
   box(knuckle,0,0,-.039,.036,.015,.018,0x643521)
   digits.push(knuckle)
  }
  const thumb=box(hand,-k*.026,.009,.019,.024,.05,.033,0xb57944);thumb.rotation.z=-k*.52
  const sleeve=box(dash,0,0,0,.084,.087,1,rust)
  const cuff=box(dash,0,0,0,.086,.087,.041,0x363834)
  const stripe=box(dash,0,0,0,.086,.088,.017,0xeab66d)
  arms.push({k,hand,digits,sleeve,cuff,stripe})
 }
 const position=o=>o.getWorldPosition(new T.Vector3())
 let action=null,previous=gear(s),lastKey='',lastPick=null
 function reach(key){
  if(key==='['||key===']')key=']'
  const target=hits.find(o=>o.userData.key===key)
  if(target)action={target,key,elapsed:0,length:key===']'||key==='h'?.68:.54}
 }
 function point(x=0,y=0){
  eye.updateMatrixWorld();dash.updateMatrixWorld(true)
  ray.setFromCamera({x,y},eye)
  const obj=ray.intersectObjects(hits,false)[0]?.object
  lastPick=obj
  if(!obj)return null
  const {key,hint}=obj.userData
  return {key,label:hint()}
 }
 function animate(dt,keys){
  const v=s.car,g=gear(s)
  if(g!==previous&&!action)reach(']')
  previous=g
  if(action){
   action.elapsed+=dt
   if(action.elapsed>action.length)action=null
  }
  const u=action?action.elapsed/action.length:0
  const mix=smooth(u/.38)*smooth((1-u)/.36)
  const grip=action?.key==='h'||action?.key===']'
  const rate=1-Math.exp(-dt*17)
  const move=action&&grip?smooth((u-.31)/.31):rate
  const sx=g===-1?-.28:g===0?0:g<3?-.14:.14
  const sz=g===-1?.29:g===0?0:g%2?-.26:.29
  stick.rotation.x+=(sz-stick.rotation.x)*(action?.key===']'?move:rate)
  stick.rotation.z+=(sx-stick.rotation.z)*(action?.key===']'?move:rate)
  handbrake.rotation.x+=((s.parking?.82:.09)-handbrake.rotation.x)*(action?.key==='h'?move:rate)
  pedals[0].rotation.x=v.braking?.41:.08
  pedals[1].rotation.x=keys.w||keys.arrowup?.42:.1
  for(const sw of switches){
   const on=!['Off','Closed','Loose','Manual'].includes(sw.value())
   const press=sw.key===action?.key?mix:0
   sw.pivot.rotation.x+=((on?.27:-.27)-sw.pivot.rotation.x)*rate
   sw.pivot.position.z=.033-.012*press
   sw.led.material.emissive.setHex(on?(sw.key==='j'?(s.t%1<.5?0xff3311:0):0x6affbe):0)
   sw.button.material.emissive.setHex(lastPick===sw.proxy?0x484122:0)
  }
  knob.material.emissive.setHex(lastPick===shift?0x553514:0)
  dash.updateMatrixWorld(true)
  for(const {k,hand,digits,sleeve,cuff,stripe} of arms){
   const reaching=action&&k===(action.target===horn?-1:1)
   const amount=reaching?mix:0
   const rim=wheel.localToWorld(new T.Vector3(k*.155,.018,.006))
   hand.position.copy(rim)
   if(reaching){
    const aim=position(action.target)
    aim.z+=grip?.009:.056
    hand.position.lerp(aim,amount)
    hand.position.z+=sin(amount*PI)*.092
    hand.position.y+=sin(amount*PI)*.042
   }
   hand.rotation.set(-.23-amount*.26,-k*.22+amount*.36,wheel.rotation.z*(1-amount)-amount*.37,'YXZ')
   digits.forEach((f,i)=>{f.rotation.y=k*amount*(i===0&&!grip?.55:-.39);f.rotation.x=i===0&&!grip?amount*.6:0})
   const wrist=pt.set(0,-.028,.024).applyQuaternion(hand.quaternion).add(hand.position)
   const elbow=new T.Vector3(-.074+k*.24,-.568,.04)
   const direction=wrist.clone().sub(elbow)
   sleeve.scale.z=direction.length()
   sleeve.position.copy(elbow).lerp(wrist,.5)
   sleeve.quaternion.setFromUnitVectors(axis,direction.normalize())
   for(const part of [stripe,cuff]){part.position.copy(wrist).addScaledVector(direction,part===stripe?-.077:-.028);part.quaternion.copy(sleeve.quaternion)}
  }
 }
 return {animate,point,reach,dispose(){labels.forEach(t=>t.dispose())}}
}
