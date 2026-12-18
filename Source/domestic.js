// All members use the same household clock, including during distant simulation.
export function meal(hour,index){
 const shifted=(hour-(index%4)*.08+24)%24
 for(const start of [6.2,12.1,18]){
  const a=shifted-start
  if(a>=0&&a<1.15)return a<.48?'cook':'eat'
 }
 return ''
}
export function indoor(w,hour,t,dt,start,info,goingOut){
 const a=w.actor,f=a.family||a.household,house=w.home
 const slot=w.relative?1+Math.max(0,f.kin.indexOf(a.kin)):0
 const mealTime=f?meal(hour,f.id%12):''
 const night=w.job!==7?(hour>=21.25||hour<5.85):hour>8&&hour<15
 const asleep=!goingOut&&!mealTime&&night
 const task=goingOut?'exit':asleep?'sleep':mealTime==='cook'&&!slot?'cook':mealTime?'eat':'rest'
 const stairs=house.stairs
 const bed=info.beds[house.beds[slot%house.beds.length]]
 const local=(x,y,z,angle=0)=>({x:house.x+x*Math.cos(house.yaw)+z*Math.sin(house.yaw),y,z:house.z+z*Math.cos(house.yaw)-x*Math.sin(house.yaw),angle:house.yaw+angle})
 const center=house.center[0]
 if(!w.inside||w.inside.task!==task){
  const last=w.inside
  const path=[start,center]
  let target
  if(task==='sleep'){
   const sleepingLevel=slot>=house.beds.length?slot%house.floors:bed.level
   for(let i=0;i<sleepingLevel;i++){
    let s=stairs[i]
    path.push(local(.04,i*2.29,house.d*.5-.65),s.bottom,...s.steps,s.top,local(.04,(i+1)*2.29,-house.d*.5+.72),house.center[i+1])
   }
   target={...bed,y:bed.y+.082}
   if(slot>=house.beds.length){
    const l=slot%house.floors
    target={...local(-.57+.61*(Math.floor(slot/house.floors)-1),l*2.29+.125,.08,house.a-house.yaw),mat:true}
   }
  }else if(task==='cook')target=house.stove.stand
  else if(task==='eat'){
   const s=house.table.stand
   let dz=[0,.59,-.53,.93,-.81][slot%5]
   target={...s,x:s.x+dz*Math.sin(house.yaw),z:s.z+dz*Math.cos(house.yaw)}
  }else if(task==='exit')target=start
  else target=local((slot%3-1)*.51,0,slot%2?.68:-.57,Math.PI*.92)
  if(task==='exit')path.length=0
  path.push(target)
  const initial=!Number.isFinite(dt)||dt>3
  let route=last?[...(last.passed||[]).slice(goingOut?0:1).reverse(),...path.slice(goingOut?0:1)]:path
  if(!last&&goingOut)route=[]
  w.inside={task,path,route:initial?[]:route,pos:initial?target:last?.pos||start,passed:initial?path.slice(0,-1):[],target}
 }
 const live=w.inside
 let left=Math.max(0,dt)*1.25
 while(live.route.length&&left>0){
  let next=live.route[0],p=live.pos,dx=next.x-p.x,dy=next.y-p.y,dz=next.z-p.z,d=Math.hypot(dx,dy,dz)
  if(d<=left+.001){
   left-=d;live.pos=live.route.shift()
   if(live.path.includes(next))live.passed.push(next)
  }else{
   live.pos={x:p.x+dx*left/d,y:p.y+dy*left/d,z:p.z+dz*left/d,angle:Math.atan2(dx,dz)};left=0
  }
 }
 let moving=live.route.length>0
 if(!moving)live.passed=live.path.slice(0,-1)
 if(goingOut&&!moving){w.inside=null;return null}
 const activity=moving?(live.pos.y>.18?'Taking the stairs':'Walking indoors'):task==='sleep'?'Sleeping':task==='cook'?'Cooking supper':task==='eat'?(mealTime==='cook'?'Setting the table':'Eating together'):'Relaxing at home'
 return {...live.pos,moving,task:moving?'walk':task,activity:activity==='Cooking supper'&&hour<16?'Cooking a meal':activity}
}
