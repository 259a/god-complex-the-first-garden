import * as T from 'three'
import {fields} from './homesteadFields.js'
import {horse} from './horse.js'
import {countyArt} from './ranchYard.js'
const {sin,cos,hypot,atan2}=Math
export function county(scene,s,home,range,herd){
 const lands=s.lands??={},hands=s.hands??={}
 s.riders??=0
 const art=countyArt(scene,s,range)
 const districts=[['Sunday Hill',0,0,0],['Red Mesa',83,0,475],['Coyote Flats',-83,0,1250],['Willow Bend',0,72,2600]].map(([name,x,z,cost],id)=>({name,x,z,cost,id}))
 const workers=[]
 function build(d){
  const {id,x,z}=d
  if(id===0)d.f=home
  else{
   const local={farm:lands[id],perks:s.perks}
   for(const k of ['coins','harvests','driven'])Object.defineProperty(local,k,{get:()=>s[k],set:v=>s[k]=v})
   d.f=fields(scene,local,x,z)
   lands[id]=local.farm
   if(!d.f.info.count)d.f.info.count=1
   while(d.f.info.count<4){d.f.buy('lot',true)}
  }
  d.f.lots.forEach((l,i)=>Object.assign(l,{d,i}))
 }
 for(const d of districts){
  if(!d.id||lands[d.id])build(d)
  if(d.id)art.claim(d)
 }
 const income=()=>districts.reduce((v,d)=>v+(d.f?.income()||0),0)
 const closest=(p)=>districts.find(d=>Math.abs(p.x-d.x)<24&&Math.abs(p.z-d.z+8)<9.6)
 function nearby(p){
  const d=closest(p)
  return d?.f?.lots.find(l=>Math.abs(p.x-l.x)<=6)
 }
 function options(){
  const offers=[]
  for(const d of districts){
   const i=d.id
   if(!d.f){offers.push(['deed'+i,d.cost,'Buy '+d.name,'Four planted fields']);continue}
   if(!hands[i])offers.push(['hand'+i,160+i*70,'Hire '+['June','Kit','Rosa','Bo'][i],d.name+' · sow, water & sell'])
   if(i&&d.f.info.machines<4)offers.push(['fleet'+i,300+155*d.f.info.machines,d.name+' · Combine '+(d.f.info.machines+1),'Harvest automatically or drive with F'])
  }
  if(s.riders<2)offers.push(['rider',s.riders?880:360,'Hire '+(s.riders?'Wren':'Clay'),'Mounted cowboy · herd cattle for cash'])
  return offers
 }
 function buy(key){
  const offer=options().find(a=>a[0]===key)
  if(!offer)return 'Already purchased'
  const [,price,title]=offer
  if(s.coins<price)return 'Earn $'+(price-s.coins)+' more'
  const d=districts[+key.at(-1)]
  s.coins-=price
  if(key==='rider')s.riders++
  else if(key.startsWith('deed'))build(d)
  else if(key.startsWith('hand'))hands[d.id]=true
  else{const f=d.f;f.buy('machine',true)}
  return title+' · confirmed'
 }
 function hire(id,mounted){
  const root=new T.Group(),body=new T.Group(),legs=[],arms=[]
  scene.add(root);root.add(body)
  const steed=mounted?horse(root):null
  if(steed)steed.group.visible=true
  const part=(x,y,z,w,h,d,c)=>{
   const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c}))
   m.position.set(x,y,z);m.castShadow=true;body.add(m);return m
  }
  const cloth=[0xbf4022,0x336477,0x207765,0xc27425,0x5c3823,0x80362c][id]
  part(0,.29,0,.39,.58,.26,cloth);part(0,.685,0,.295,.32,.29,0xc48151)
  part(0,.51,0,.42,.09,.3,0xffbd43);part(0,.02,0,.425,.09,.28,0x482b22)
  part(0,.87,0,.63,.047,.58,0x63311c);part(0,.96,0,.38,.19,.37,0xd69546)
  for(const k of [-1,1]){
   part(.07*k,.71,.15,.044,.037,.025,0x231815)
   legs.push(part(k*(mounted?.32:.11),-.28,0,.17,.63,.19,0x283949))
   arms.push(part(k*.248,.27,.09,.13,.51,.14,cloth))
  }
  let phase=0
  return {root,pose(t,dt,v){
   phase+=dt*v*3.9
   body.position.y=steed?steed.draw(t,phase,Math.min(1,v*.4),false,0,0,()=>0,0).y:.635+.026*Math.abs(sin(phase))
   for(let i=0;i<2;i++){
    legs[i].rotation.x=mounted?-.4:sin(phase+i*Math.PI)*Math.min(v*.21,.65)
    arms[i].rotation.x=mounted?-.91:-.43-legs[i].rotation.x
   }
  }}
 }
 function work(d,t,dt){
  const i=d.id,f=d.f
  if(!hands[i])return
  if(!workers[i]){
   const w=workers[i]=hire(i,false);w.j=0;w.wait=0;w.root.position.set(d.x-18,0,d.z-1)
  }
  const w=workers[i],p=w.root.position,l=f.lots[w.j],dx=l.x-p.x,dz=l.z+3-p.z,r=hypot(dx,dz)
  const v=Math.min(3.7,r/Math.max(.001,dt))
  if(r>.1){p.x+=dx/r*v*dt;p.z+=dz/r*v*dt;w.root.rotation.y=atan2(dx,dz)}
  else if((w.wait-=dt)<=0){
   const a=f.info.plots[w.j]
   if(f.driver.index!==w.j&&(a.stage==='ripe'||a.stage==='bare'))f.use(w.j)
   if(a.stage==='growing'&&!a.wet&&!f.info.irrigation)f.use(w.j)
   if(f.info.machines===f.info.count){s.coins+=4;w.wait=3}else w.wait=1
   w.j=(w.j+1)%f.info.count
  }
  w.pose(t,dt,v)
 }
 function update(t,dt,p,driver){
  art.update(t,p,driver)
  let sale=''
  for(const d of districts){
   const f=d.f
   if(!f)continue
   if(d.id){
    if(home.info.irrigation&&!f.info.irrigation){f.buy('irrigation',true)}
    f.info.speed=home.info.speed
   }
   if(dt){work(d,t,dt);sale=f.mow(driver)||sale}
   f.update(dt,t)
  }
  for(let i=0;i<s.riders;i++){
   const w=workers[4+i]??=hire(4+i,true),a=herd.actors[4+4*i],r=w.root
   const x=a.x-1.9,z=a.z+(i?1:-1)*.65
   if(!w.init){r.position.set(x,0,z);w.init=true}
   const dx=x-r.position.x,dz=z-r.position.z,v=Math.min(4,hypot(dx,dz)*3)
   r.rotation.y=atan2(a.x-r.position.x,a.z-r.position.z)
   r.position.x+=dx*Math.min(1,dt*3);r.position.z+=dz*Math.min(1,dt*3)
   w.pose(t,dt,v)
  }
  return sale
 }
 return {districts,nearby,closest,options,buy,update,income}
}
