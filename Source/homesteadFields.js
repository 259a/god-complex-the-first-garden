import * as T from 'three'
import {random} from './world.mjs'

const {PI,sin,cos,floor,min,max}=Math
export const cropNames=['Wheat','Sweet corn','Pumpkins','Sunflowers']
const yields=[24,35,50,71], seasons=[12,16,19,23]
export const prices=[0,55,130,260], combines=[66,108,205,340]
const oak=0x875231,plank=0xcf9350,iron=0x334344,tire=0x262528
const gold=0xef9f26,cream=0xffe8a8,red=0xc63f26
const clamp=v=>max(0,min(1,v)),smooth=v=>v*v*(3-2*v)

// Each field has its own clock. A saved machine resumes the exact row it was cutting.
export function fields(scene,state,dx=0,dz=0){
 state.coins??=25
 state.harvests??=0
 const farm=state.farm??={count:1,irrigation:false,machines:0,speed:false,
   plots:cropNames.map((_,i)=>({stage:i?'bare':'growing',time:i?0:7,wet:false}))}
 // The driver relinquishes control when a saved ranch is opened.
 for(const a of farm.plots.slice(0,farm.machines))if(a.stage==='ripe'){a.stage='cutting';a.time=0}
 const root=new T.Group()
 root.name='Four Acres'
 scene.add(root)
 const lots=cropNames.map((name,i)=>({x:dx-18+i*12,z:dz-8,label:name,action:''}))
 const O=new T.Object3D(),tint=new T.Color(),rng=random(57181)
 const mat=new T.MeshStandardMaterial({flatShading:true,roughness:.85})
 function batch(geo,n){
  const m=new T.InstancedMesh(geo,mat,n)
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  m.castShadow=m.receiveShadow=true
  m.userData.noCollision=true
  m.boundingSphere=new T.Sphere(new T.Vector3(dx,1,dz-8),30)
  root.add(m)
  m.count=0
  return m
 }
 const land=batch(new T.BoxGeometry(),850),plants=batch(new T.BoxGeometry(),7300)
 const buds=batch(new T.DodecahedronGeometry(.5),2000)
 const body=batch(new T.BoxGeometry(),700),drums=batch(new T.CylinderGeometry(.5,.5,1,12),160)
 const drops=batch(new T.IcosahedronGeometry(.5),560)
 drops.castShadow=false
 const all=[plants,buds,body,drums,drops]
 function put(m,x,y,z,w,h,d,c,roll=0,yaw=0,pitch=0,frame){
  O.position.set(x,y,z);O.scale.set(w,h,d);O.rotation.set(pitch,yaw,roll,'YXZ');O.updateMatrix()
  if(frame)O.matrix.premultiply(frame)
  m.setMatrixAt(m.count,O.matrix);m.setColorAt(m.count++,tint.set(c))
 }
 function flush(m){
  for(const a of [m.instanceMatrix,m.instanceColor])if(a&&m.count){
   a.clearUpdateRanges();a.addUpdateRange(0,m.count*a.itemSize);a.needsUpdate=true
  }
 }
 const starts=lots.map((lot,i)=>{
  const seeds=[]
  for(let col=0;col<12;col++){
   for(let row=0;row<14;row++){
    let x=(col-5.5)*.8+(rng()-.5)*.22,z=(row-6.5)*.69+(rng()-.5)*.18
    seeds.push({x,z,h:.8+rng()*.36,a:rng()*2*PI,lane:floor(col/3)})
   }
  }
  return seeds
 })
 function ground(){
  land.count=0
  for(let [i,{x,z}] of lots.entries()){
   const open=i<farm.count
   for(let k of [-1,1])for(let l of [-1,1]){
    put(land,x+4.9*k,.38,z+5.84*l,.17,.76,.17,oak)
    put(land,x+4.9*k,.74,z+5.84*l,.195,.135,.195,open?cream:red)
   }
   if(!open){
    for(const l of [-1,1])for(let j=0;j<8;j++)
     put(land,x+l*(j%2?4.88:4.69),.05,z-5.1+j*1.46,.15,.074,.84,0xcdaa6b)
    for(const k of [-1,1]){
     put(land,x+k*4.9,.99,z+5.84,.07,.73,.07,oak)
     put(land,x+k*4.66,1.24,z+5.84,.45,.26,.044,0xb55235)
    }
    continue
   }
   put(land,x,.012,z,10,.05,12,0x744331)
   for(let k=-6;k<=6;k++){
    put(land,x+k*.8,.042,z,.326,.037,11.7,0x4b3129)
    if(k===6)continue
    for(let j=0;j<6;j++)put(land,x+(k+.5)*.8,.06,z-4.8+j*1.92,.609,.077,1.92,(j+k)%3?0x945631:0x9d633d)
   }
   if(farm.irrigation){
    put(land,x-4.83,.117,z,.087,.114,11.8,iron)
    for(const k of [-1,1]){
     put(land,x-4.83,.73,z+k*2.83,.092,1.4,.092,iron)
     put(land,x-4.83,1.39,z+k*2.83,.19,.14,.19,0x3e9798)
    }
   }
  }
  flush(land)
 }
 const sweep=13.6
 const positions=[],driver={index:-1},running=i=>i<farm.machines&&driver.index!==i
 function board(i){
  if(i<0||i>=farm.machines||!positions[i])return
  Object.assign(driver,positions[i],{index:i,v:0,spin:0})
  body.frustumCulled=drums.frustumCulled=false
  const plot=farm.plots[i]
  if(plot.stage==='cutting'){
   const pass=plot.time*4/sweep
   plot.cut??=[]
   starts[i].forEach((s,j)=>{
    const f=pass-s.lane
    if((f>=1||f>=0&&(s.lane%2?-1:1)*s.z<8.78*(f/(s.lane===3?1:.8)-.5)+1.08)&&!plot.cut.includes(j))plot.cut.push(j)
   })
   plot.stage='ripe';plot.time=0
  }
  return driver
 }
 function release(){
  const plot=farm.plots[driver.index]
  if(plot?.stage==='ripe'){plot.stage='cutting';plot.time=0}
  driver.index=-1;body.frustumCulled=drums.frustumCulled=true
 }
 function mow(d){
  if(!d||Math.abs(d.v)<.1)return
  for(let i=0;i<farm.count;i++){
   const plot=farm.plots[i],l=lots[i]
   if(plot.stage!=='ripe'||Math.hypot(l.x-d.x,l.z-d.z)>10)continue
   const cut=plot.cut??=[],sn=sin(d.a),cs=cos(d.a)
   for(const [j,s] of starts[i].entries()){
    const u=l.x+s.x-d.x,v=l.z+s.z-d.z
    if(Math.abs(u*cs-v*sn)<1.37&&Math.abs(u*sn+v*cs-1.18)<.83&&!cut.includes(j))cut.push(j)
   }
   d.percent=Math.min(100,Math.floor(100*cut.length/134))
   if(cut.length>=134&&Math.hypot(l.x-d.x,l.z-d.z)<7.6){
    pay(i);state.coins+=value(i);state.driven=(state.driven||0)+1
    farm.plots[i].stage='growing'
    return cropNames[i]+' · Driver sale +$'+2*value(i)
   }
  }
 }
 const rate=()=>(farm.speed?1.7:1)*(state.perks?.engine?1.35:1)
 const value=i=>Math.round(yields[i]*(state.perks?.market?1.5:1)*(state.perks?.mill?1.3:1))
 function income(){
  let total=0
  for(let i=0;i<farm.machines;i++)total+=value(i)*rate()/(seasons[i]/(farm.irrigation?1.85:1)+sweep)
  return total
 }
 const speed=i=>(farm.plots[i].wet||farm.irrigation?1.85:1)*rate()
 function pay(i){
  state.coins+=value(i);state.harvests++
  farm.plots[i]={stage:i<farm.machines?'growing':'bare',time:0,wet:false,returning:i<farm.machines}
 }
 function advance(i,dt){
  while(dt>0){
   const p=farm.plots[i]
   if(p.stage==='bare'||p.stage==='ripe')break
   const growing=p.stage==='growing'
   const end=growing?seasons[i]:sweep,r=growing?speed(i):rate()
   const left=max(0,(end-p.time)/r)
   if(left>dt){p.time+=dt*r;break}
   dt-=left
   if(growing){p.stage=running(i)?'cutting':'ripe';p.time=0}
   else pay(i)
  }
 }
 function hints(){
  for(const [i,l] of lots.entries()){
   const p=farm.plots[i],auto=i<farm.machines
   const eta=Math.ceil((seasons[i]-p.time)/speed(i))
   l.label=cropNames[i]
   l.action=i>=farm.count?'Expand at the shop':p.stage==='ripe'?'Harvest +'+value(i):p.stage==='bare'?'Sow '+cropNames[i].toLowerCase():
    p.stage==='cutting'?'Harvesting · '+Math.floor(p.time/sweep*100)+'%':
    (!farm.irrigation&&!p.wet?'Water':auto?'Auto':'Growing')+' · '+eta+'s'
  }
 }
 function use(i){
  if(!Number.isInteger(i)||!lots[i]||i>=farm.count)return 'Unlock this plot in the shop'
  const p=farm.plots[i]
  let msg
  if(p.stage==='ripe'){
   pay(i);msg=cropNames[i]+' sold · +'+value(i)+' coins'
  }else if(p.stage==='bare'){
   p.stage='growing';msg=cropNames[i]+' planted'
  }else if(p.stage==='growing'&&!p.wet&&!farm.irrigation){
   p.wet=true;msg='Watered · faster growth'
  }else msg=lots[i].action
  hints()
  return msg
 }
 function upgrades(){
  const out=[],m=farm.machines,n=farm.count
  if(m<n)out.push({id:'machine',name:'Auto harvester · '+cropNames[m],cost:combines[m],detail:'Cuts, sells and replants plot '+(m+1)+' automatically.'})
  if(!farm.irrigation)out.push({id:'irrigation',name:'Sprinkler line',cost:35,detail:'Waters every plot for 85% faster growth.'})
  if(n<4)out.push({id:'lot',name:'New lot · '+cropNames[n],cost:prices[n],detail:'First planting included. Earn '+value(n)+' coins per harvest.'})
  if(m&&!farm.speed)out.push({id:'speed',name:'Turbo threshers',cost:155,detail:'All crops and machinery run 70% faster.'})
  return out
 }
 function buy(id,included=false){
  const item=upgrades().find(a=>a.id===id)
  if(!item)return 'Upgrade unavailable'
  if(!included&&state.coins<item.cost)return 'Need '+(item.cost-state.coins)+' more coins'
  if(!included)state.coins-=item.cost
  if(id==='lot')farm.plots[farm.count++].stage='growing'
  if(id==='machine'){
   const p=farm.plots[farm.machines++]
   if(p.stage==='bare')p.stage='growing'
   if(p.stage==='ripe')p.stage='cutting'
  }
  if(id==='speed')farm.speed=true
  if(id==='irrigation')farm.irrigation=true
  ground();hints()
  return item.name+' installed'
 }
 const frame=new T.Matrix4()
 function combine(i,x,z,pass,t,active){
  const lane=min(3,floor(pass)),f=pass-lane,dir=lane%2?-1:1
  const run=lane===3?1:.8,progress=min(1,f/run),turn=(f-progress*run)/.2
  const theta=smooth(clamp(turn))*PI
  let a=(lane%2?PI:0)+theta*dir
  let center=x-3.6+lane*2.4+1.2*(1-cos(theta))
  let depth=z+dir*((progress-.5)*8.78+.47*sin(theta))
  const back=pass-4
  if(back>=0){
   center=x+3.6-7.2*smooth(back)
   depth=z-4.39-.28*sin(PI*back)
   a=PI*(1+.5*smooth(clamp(back*4))+.5*smooth(clamp((back-.75)*4)))
  }
  if(driver.index===i){
   center=driver.x;depth=driver.z;a=driver.a;active=Math.abs(driver.v)>.1;pass=driver.spin/27
  }
  positions[i]={x:center,z:depth,a}
  frame.makeRotationY(a);frame.setPosition(center,.109+(active?.014*sin(23*t):0),depth)
  const box=(x,y,z,w,h,d,c,roll=0,pitch=0)=>put(body,x,y,z,w,h,d,c,roll,0,pitch,frame)
  const disk=(x,y,z,w,h,c,spin=0)=>put(drums,x,y,z,w,h,w,c,PI/2,0,spin,frame)
  const paint=[red,0x267a73,0xc07527,0x536db2][i]
  const spin=active?pass*27:0
  box(0,.49,0,1.16,.33,1.87,iron)
  box(0,.924,-.413,1.35,.78,1.18,paint)
  box(0,1.32,-.48,1.43,.13,1.066,cream)
  box(0,1.21,.437,1.08,.86,.76,0x33546b)
  box(0,1.276,.825,.95,.495,.026,0x6ea8b3)
  box(0,1.726,.413,1.29,.168,1,cream)
  box(0,1.875,.41,.17,.16,.17,active&&sin(12*t)>0?0xffef93:gold)
  box(.452,1.66,-.779,.103,.81,.11,iron)
  box(.452,2.06,-.779,.15,.08,.17,tire)
  if(farm.speed)for(const k of [-1,1])box(k*.5,1.54,-.78,.22,.33,.4,0xdd4923)
  if(state.perks?.engine){
   box(0,1.55,-.52,.69,.37,.62,iron)
   for(const k of [-1,0,1])box(k*.23,1.76,-.58,.1,.06,.46,cream)
   box(-.53,1.91,-.8,.13,1.17,.13,tire)
  }
  if(driver.index===i)box(0,2.1,.43,.28,.23,.22,0xffdf33)
  box(0,.33,.916,2.24,.244,.397,gold)
  disk(0,.54,1.15,.199,2.17,iron,spin)
  for(let j=0;j<4;j++){
   const b=j*PI*.5+spin
   box(0,.54+cos(b)*.23,1.15+sin(b)*.23,2.19,.066,.066,gold)
  }
  for(let j=-5;j<=5;j++)box(j*.206,.22,1.24,.058,.08,.46,iron)
  for(let k of [-1,1]){
   box(.546*k,1.25,.765,.07,.805,.08,paint)
   box(.479*k,.87,.84,.175,.124,.087,cream)
   box(.68*k,.985,-.39,.047,.117,1.18,cream)
   for(const n of [-1,1]){
    const s=n>0?.39:.302
    disk(k*.683,s,n*.58,s*2,.27,tire,spin)
    disk(k*.835,s,n*.58,s,.056,gold)
    box(k*.874,s,n*.58,.021,s*.8,.052,iron,0,spin)
   }
  }
  if(active&&pass<4)for(let j=0;j<19;j++){
   const s=(j*.617+t*1.38)%1
   box(.65*sin(37*j),.41+s*1.22-s*s*1.6,-.98-s*.88,.052,.13,.067,0xe3b353,s*8)
  }
 }
 function draw(i,t){
  const lot=lots[i],p=farm.plots[i],cut=p.stage==='cutting',ripe=cut||p.stage==='ripe'
  const progress=p.stage==='bare'?0:ripe?1:p.time/seasons[i]
  const growth=.069+.931*Math.sqrt(progress),seed=clamp((progress-.43)*2.25)
  const returning=p.returning&&p.stage==='growing'&&p.time<4.4
  const pass=cut?p.time*4/sweep:returning?4+p.time/4.4:0,wet=farm.irrigation||p.wet
  if(i<farm.machines)combine(i,lot.x,lot.z,pass,t,cut||returning)
  if(wet&&p.stage==='growing'){
   for(let k of [-1,1])for(let j=0;j<55;j++){
    const f=(j*.617+t*1.21)%1,b=.523*sin(2.1*t-1.46*f+k)
    const distance=(6.16+2.9*sin(53*j))*f
    put(drops,lot.x-4.79+distance*cos(b),1.43+4*f-5.32*f*f,lot.z+k*2.83+distance*sin(b),.061,.113,.05,0x8ee2ed,-.56)
   }
  }
  if(!progress)return
  let index=-1
  for(const s of starts[i]){
   index++;if(p.cut?.includes(index))continue
   const x=lot.x+s.x,z=lot.z+s.z
   const f=pass-s.lane
   if(cut&&(f>=1||f>=0&&(s.lane%2?-1:1)*s.z<8.78*(f/(s.lane===3?1:.8)-.5)+1.08)){
    put(plants,x,.17,z,.068,.16,.075,0xcbaa61)
    continue
   }
   const wind=.053*sin(t*2.16+x*.71+z*.48)+.014*sin(s.a+t*4.61)
   const h=[.874,1.383,.21,1.165][i]*s.h*growth
   const stalk=ripe&&!i?0xdb992d:s.h<1?0x708b2c:0x587c27
   put(plants,x,.096+h*.5,z,.051,h,.053,stalk,wind)
   const top=x-wind*h
   for(let k of [-1,1]){
    const r=.12*growth*k
    put(plants,x+cos(s.a)*r,.096+h*(k>0?.51:.39),z-sin(s.a)*r,.092*growth,.363*growth,.073*growth,stalk,k*-.834+wind,s.a)
   }
   if(!seed)continue
   const y=.096+h
   if(i===0){
    const c=ripe?(s.h>1?0xffda65:0xffbf42):0xb7bd49
    put(buds,top,y,z,.151*seed,.358*seed,.151*seed,c,wind)
    for(const k of [-1,1])put(plants,top+.075*k*seed,y+.028,z,.04*seed,.274*seed,.046*seed,c,-k*.372+wind)
   }else if(i===1){
    put(buds,top+.05,y*.74,z,.168*seed,.36*seed,.163*seed,ripe?gold:0xafbd63,-.44)
    put(plants,top,y,z,.062,.29*seed,.066,cream,wind)
   }else if(i===2){
    const r=.55*seed*s.h,Y=.091+r*.37
    put(buds,x,Y,z,r,r*.814,r,ripe?0xed6a17:0xb5a42e,0,s.a)
    put(buds,x,Y,z,r*1.04,r*.677,r*.869,ripe?0xf7971b:0x98a046,0,s.a+.8)
    put(plants,x,Y+r*.4,z,.062,.145,.051,0x544726,.32)
   }else{
    put(buds,top,y,z,.21*seed,.21*seed,.14*seed,0x633118)
    for(let k=0;k<4;k++)put(plants,top,y,z-.038,.092*seed,.395*seed,.05*seed,ripe?0xffc424:0xc0b83b,k*PI*.25+wind)
   }
  }
 }
 function update(dt,t){
  for(const m of all)m.count=0
  for(let i=0;i<farm.count;i++){
   advance(i,dt)
   draw(i,t)
  }
  for(const m of all)flush(m)
  hints()
 }
 ground();update(0,0)
 return {driver,positions,board,release,mow,info:farm,income,update,lots,use,buy,upgrades,summary:()=>farm.count+'/4 lots · '+farm.machines+' auto · '+state.harvests+' harvests'}
}
