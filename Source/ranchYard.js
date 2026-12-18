import * as T from 'three'
const {sin,cos,PI}=Math
export function countyArt(scene,s,range){
 const p=s.perks,oak=0x744023,red=0xb63323,gold=0xf6ae35,cream=0xffedbd,iron=0x293740,teal=0x23736b
 const box=new T.BoxGeometry(),round=new T.CylinderGeometry(.5,.5,1,14),mat=new T.MeshStandardMaterial({flatShading:true})
 const o=new T.Object3D(),color=new T.Color()
 function model(build){
  const g=new T.Group(),parts=[[],[]]
  const piece=(x,y,z,w,h,d,c,rot=0,axle=0)=>{
   o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(0,0,rot);o.updateMatrix()
   parts[axle].push([o.matrix.clone(),c])
  }
  build(piece)
  parts.forEach((list,i)=>{
   if(!list.length)return
   const m=new T.InstancedMesh(i?round:box,mat,list.length)
   list.forEach(([matrix,c],j)=>{m.setMatrixAt(j,matrix);m.setColorAt(j,color.set(c))})
   m.receiveShadow=m.castShadow=true;g.add(m)
  })
  scene.add(g);return g
 }
 const flags=[]
 function claim(d){
  const marker=model(b=>{
   for(const k of [-1,1])b(1.3*k,1,0,.17,2,.17,oak)
   b(0,1.72,0,3.2,.92,.15,red)
   b(0,1.72,.085,.11,.67,.04,cream);b(0,1.72,.09,.7,.12,.04,cream)
   for(const k of [-1,1])for(const j of [-1,1])b(k*23,.65,j*6-8,.2,1.3,.2,oak)
  })
  marker.position.set(d.x,0,d.z);flags.push([marker,d])
 }
 const cart=model(b=>{
  b(0,.73,0,1.85,.22,2.7,teal)
  b(0,.43,1.99,.11,.12,1.55,iron)
  for(const k of [-1,1]){
   for(const j of [-1,1]){
    b(k*1,.43,j*.89,.86,.24,.86,iron,PI/2,1)
    b(k*1.14,.43,j*.89,.44,.07,.44,gold,PI/2,1)
    b(k*.89,1.19,j*1.24,.08,.93,.1,oak)
    b(k*.9,1.14+j*.18,0,.09,.19,2.69,teal)
   }
   for(const z of [-.8,0,.8])b(k*.4,1.2,z,.75,.7,.74,gold)
  }
 })
 const rake=model(b=>{
  b(0,.3,0,2.6,.1,.13,iron)
  for(let i=-8;i<=8;i++)b(i*.15,.18,0,.054,.31,.07,gold)
  b(0,.31,.57,.11,.11,1.18,oak)
 })
 const twine=model(b=>{
  for(const k of [-1,1])for(const z of [-.8,0,.8])for(const dx of [-.19,.19])b(k*.4+dx,1.21,z,.054,.72,.75,oak)
 })
 const bundle=model(b=>{
  for(const k of [-1,1])for(const z of [-.8,0,.8])b(k*.4,.36,z,.75,.7,.74,gold)
 })
 bundle.position.set(-14,0,6)
 const baler=model(b=>{
  b(0,.84,0,1.74,1.18,1.66,red);b(0,1.47,0,1.78,.14,1.75,cream)
  b(0,.8,-.88,1.29,.83,.14,iron);b(0,.81,-1.23,1.05,.56,.71,gold)
  for(const k of [-1,1]){
   b(k*.95,.43,0,.87,.24,.87,iron,PI/2,1);b(k*1.1,.43,0,.45,.1,.45,cream,PI/2,1)
   b(k*.2,.81,-1.25,.073,.58,.72,oak)
  }
  for(let i=-3;i<=3;i++)b(i*.26,.28,1,.19,.26,.64,gold)
  b(0,.36,1.89,.14,.14,1.65,iron)
 })
 const signs={}
 function install(key,x,z,build){
  const g=signs[key]=model(build);g.position.set(x,0,z)
 }
 install('market',32,-10,b=>{
  b(0,.45,0,9,.9,5,oak);b(0,4.5,0,10,.35,6,teal)
  for(const k of [-1,1]){
   for(const j of [-1,1])b(4*k,2.5,2*j,.23,4,.23,red)
   b(0,.12,-5+k*.73,18,.15,.15,iron)
   for(const j of [-1,0,1])b(2*j,1.53,k,1.6,1.28,1.6,gold)
  }
  for(let i=-8;i<=8;i++)b(i,.08,-5,.24,.15,2.5,oak)
  b(0,3.6,2,5,.57,.18,red)
 })
 install('brand',10,13,b=>{
  b(0,1.22,0,.16,2.44,.16,oak);b(0,2,0,1.44,1,.13,red)
  for(const k of [-1,1])b(k*.26,2,.09,.14,.82,.055,cream)
  b(0,2,.09,.6,.16,.055,cream)
 })
 install('clock',11,16,b=>{
  b(0,4.3,0,1.45,1.45,.33,oak);b(0,4.3,.19,1.24,1.24,.09,cream)
  for(let i=0;i<12;i++)b(.52*sin(i*PI/6),4.3+.52*cos(i*PI/6),.25,.065,.11,.05,iron,-i*PI/6)
  b(0,4.48,.25,.058,.4,.07,iron);b(.16,4.3,.25,.34,.06,.07,red)
 })
 install('prize',-10,4.73,b=>{
  b(0,1,0,.45,.24,.4,iron);b(0,1.27,0,.14,.41,.14,gold)
  b(0,1.57,0,.49,.45,.49,gold,0,1)
  for(const k of [-1,1])b(k*.3,1.55,0,.17,.23,.1,cream)
 })
 install('fair',17,24,b=>{
  for(let i=0;i<4;i++)b(0,.28+i*.34,i*.68,10,.27,.65,oak)
  for(const k of [-1,1])b(k*5,2.26,1,.21,4.52,.21,oak)
  for(let i=-5;i<=5;i++)b(i,4.56,1,.99,.23,4,i%2?red:cream)
 })
 const obstacles=[['market',32,-10,4.54,2.58],['fair',17,25,5.2,1.45]]
 range.extra=(x,z)=>obstacles.some(([key,a,b,w,h])=>p[key]&&Math.abs(x-a)<w&&Math.abs(z-b)<h)
 let follow=false
 function update(t,player,driver){
  for(const [g,d] of flags)g.visible=!d.f
  for(const [key,g] of Object.entries(signs))g.visible=!!p[key]
  const parked=!!s.park||!!driver
  const angle=parked?PI/2:player.angle,x=parked?-14:player.x,z=parked?6:player.z
  if(parked)follow=false
  bundle.visible=!!p.twine&&!p.sweep
  cart.visible=!!p.sweep;rake.visible=!!p.rake;twine.visible=!!p.twine;baler.visible=!!p.press
  if(!follow||Math.hypot(x-cart.position.x,z-cart.position.z)>9){
   cart.position.set(x-3*sin(angle),0,z-3*cos(angle));cart.rotation.y=angle;follow=true
  }
  const dist=Math.hypot(x-cart.position.x,z-cart.position.z)
  if(dist>2.5){
   const a=Math.atan2(x-cart.position.x,z-cart.position.z)
   cart.rotation.y=a;cart.position.set(x-2.5*sin(a),0,z-2.5*cos(a))
  }
  const a=cart.rotation.y
  twine.position.copy(cart.position);twine.rotation.y=a
  if(!cart.visible){twine.position.set(-14,-.85,6);twine.rotation.y=0}
  baler.position.copy(cart.position);baler.position.x-=2.96*sin(a);baler.position.z-=2.96*cos(a);baler.rotation.y=a
  rake.position.set(x-1.25*sin(angle),0,z-1.25*cos(angle));rake.rotation.y=angle
 }
 return {claim,update}
}
