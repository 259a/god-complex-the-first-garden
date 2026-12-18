import {instinct,senses} from './instinct.js'
import {clamp} from './world.mjs'

const {sin,cos,sqrt,atan2,min,max,abs,floor,PI}=Math,TAU=PI*2
const distance=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2

// Static water graph. A multi-source coast distance field gives large bodies
// clearance and the flow fields let a predator navigate around a peninsula.
function chart(h){
 const W=147,H=141,N=W*H,depth=new Float32Array(N),clear=new Uint8Array(N)
 const index=(x,z)=>Math.round((x+146)/2)+W*Math.round((z+136)/2)
 const X=i=>i%W*2-146,Z=i=>floor(i/W)*2-136
 const queue=new Int32Array(N),around=[-1,1,W,-W,W+1,W-1,-W-1,-W+1]
 let read=0,write=0
 clear.fill(250)
 for(let i=0;i<N;i++){
   const x=X(i),z=Z(i)
   depth[i]=-h(x,z)
   if(depth[i]<1.05||abs(x)>145||z< -135||z>142){
     clear[i]=0;queue[write++]=i
   }
 }
 while(read<write){
   const i=queue[read++]
   for(const d of around)if(clear[i+d]>clear[i]+1){
     clear[i+d]=clear[i]+1;queue[write++]=i+d
   }
 }
 const safe=(x,z,r)=>abs(x)<145&&z> -135&&z<142&&clear[index(x,z)]>=r
 const flows=new Map()
 function route(x,z,destination){
   const i=index(x,z),goal=index(destination.x,destination.z)
   if(!flows.has(goal)){
     const field=new Uint16Array(N)
     field.fill(65535);field[goal]=0
     read=0;write=1;queue[0]=goal
     while(read<write){
       const k=queue[read++]
       for(const d of around)if(clear[k+d]>=4&&field[k+d]===65535){
         field[k+d]=field[k]+1;queue[write++]=k+d
       }
     }
     flows.set(goal,field)
   }
   const f=flows.get(goal)
   let k=i
   for(let n=0;n<4&&f[k]>2;n++){
     let best=k,score=Infinity
     for(const d of around){
       const j=k+d
       if(f[j]>=f[k])continue
       const s=(X(j)-destination.x)**2+(Z(j)-destination.z)**2
       if(s<score){score=s;best=j}
     }
     if(k===best)break
     k=best
   }
   return i===k?atan2(destination.x-x,destination.z-z):atan2(X(k)-x,Z(k)-z)
 }
 function steer(a,angle,look){
   const {x,z,margin}=a
   for(let n=0;n<=16;n++){
     const heading=angle+(n%2?-1:1)*Math.ceil(n/2)*PI/8
     const dx=sin(heading),dz=cos(heading)
     if(safe(x+dx*.8,z+dz*.8,margin)&&safe(x+dx*look,z+dz*look,margin)&&safe(x+dx*look*.5,z+dz*look*.5,margin))return heading
   }
   return angle+PI
 }
 return {safe,route,steer}
}

export function marine(h,seed,danger,height,sharkBrain,fishBrain){
 let state=(seed+551)>>>0,now=0
 const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 const nav=chart(h),actors=[],shoals=[],patches=[],tuna=[],sharks=[],whales=[]
 const counters={hunts:0,landed:0,recruits:0,starved:0,krillEaten:0,planktonEaten:0,avoidance:0}
 // Six inshore nurseries, southern shelf, west & east current and polar bank.
 const sites=[[-68,50],[-46,50],[43,50],[65,50],[-11,68],[11,68],[0,89],[-53,86],[56,86],[-109,4],[107,-18],[10,-106]]
 for(const [x,z] of sites){
   const g={x,z,members:[],food:[],patch:0,next:0}
   shoals.push(g)
   const bank=x===-109?[[-23,-10],[12,15]]:x===107?[[24,9],[-11,-10]]:z===-106?[[7,-17],[-13,17]]:z===89?[[5,18],[11,41]]:[[11,7],[-8,14]]
   for(const [dx,dz] of [[0,0],...bank]){
     const p={x:x+dx,z:z+dz,plankton:57+43*random(),krill:45+45*random(),phase:random()*TAU}
     while(!nav.safe(p.x,p.z,5)&&p.z<135)p.z+=1
     g.food.push(p);patches.push(p)
   }
 }
 function add(kind,j){
   const fish=kind==='Tuna',whale=kind==='Whale',id=actors.length
   const g=fish?shoals[j%shoals.length]:shoals[[6,0,3,4,9,11][j]]
   const p=g.food[0],theta=random()*TAU,r=fish?2+random()*4:whale?8:9
   const a={name:kind+' '+(id+1),kind,x:p.x+r*sin(theta),z:p.z+r*cos(theta),y:0,angle:theta,
    eyeHeight:whale?1.16:fish?.29:.55,activity:'Cruising',reason:'Open water',energy:52+random()*27,
    mode:0,offset:random()*TAU,school:shoals.indexOf(g),radius:whale?2.5:fish?.49:1.15,
    margin:whale?4:fish?2:3,active:true,returnAt:0,cool:0,depth:0,food:-1,think:0}
   if(!nav.safe(a.x,a.z,a.margin)){a.x=p.x;a.z=p.z}
   actors.push(a)
   if(fish){tuna.push(a);g.members.push(a)}else if(whale)whales.push(a);else sharks.push(a)
 }
 // Keep the original actor ordering so old observations retain their subjects.
 for(let i=0;i<4;i++)add('Shark',i)
 for(let i=0;i<5;i++)add('Whale',i)
 for(let i=0;i<84;i++)add('Tuna',i)
 add('Shark',4);add('Shark',5);add('Whale',5)
 function remove(a,why){
   a.active=false;a.returnAt=now+39+random()*23;a.energy=0
   a.activity=why;a.reason='Shoal recovering at the nursery';a.y=height(a.x,a.z)-.17
 }
 function returnFish(a){
   const g=shoals[a.school],p=g.food[g.patch]
   if(p.plankton<8){a.returnAt=now+8;return}
   const angle=random()*TAU
   a.x=p.x+sin(angle)*2;a.z=p.z+cos(angle)*2;a.energy=52;a.active=true
   a.returnAt=0;a.depth=0;a.angle=angle;a.cool=0;a.food=-1
   p.plankton-=5;counters.recruits++
 }
 function catchFish(x,z,count=1){
   if(!Number.isFinite(x+z+count)||count<1)return 0
   const pool=tuna.filter(a=>a.active&&(a.x-x)**2+(a.z-z)**2<=24*24)
   pool.sort((a,b)=>(a.x-x)**2+(a.z-z)**2-(b.x-x)**2-(b.z-z)**2)
   const n=min(floor(count),pool.length)
   for(let i=0;i<n;i++)remove(pool[i],'Caught by fishers')
   counters.landed+=n
   return n
 }
 function nearest(a,list){
   let d=Infinity,target=null
   for(const b of list)if(b.active){
     const k=distance(a,b)
     if(k<d){d=k;target=b}
   }
   return [target,sqrt(d)]
 }
 function migrate(g){
   if(now<g.next&&g.food[g.patch].plankton>12)return
   let best=-Infinity
   for(let j=0;j<g.food.length;j++){
     const p=g.food[j],score=p.plankton+random()*35-(j===g.patch?46:0)
     if(score>best){best=score;g.patch=j}
   }
   g.next=now+19+random()*20+(g.x===0||abs(g.x)>85||g.z<0?24:0)
 }
 function chooseFood(a){
   const whale=a.kind==='Whale'
   if(now<a.think&&a.food>=0&&patches[a.food].krill>4)return patches[a.food]
   let best=-Infinity
   for(let i=0;i<patches.length;i++){
     const p=patches[i],d=sqrt(distance(a,p))
     const score=p.krill*.39-d*.74+(whale&&p.krill>22?6:0)-abs(sin(p.phase+a.offset))*8
     if(score>best){best=score;a.food=i}
   }
   a.think=now+5
   return patches[a.food]
 }
 function advance(a,dt,day){
   const whale=a.kind==='Whale',fish=a.kind==='Tuna',shark=!whale&&!fish
   const g=shoals[a.school],swell=danger(a.x,a.z),hungry=1-a.energy*.01
   const [target,d]=whale?[null,Infinity]:nearest(a,fish?sharks:tuna)
   const food=fish?g.food[g.patch]:whale?chooseFood(a):null
   const range=food?sqrt(distance(a,food)):Infinity
   const observation=[clamp(1-(whale?range:d)/28),hungry,swell,day]
   const mode=a.mode=(shark?sharkBrain:fishBrain)(observation)
   const diving=mode===2||swell>.52
   const pulse=instinct(a,now,Math.max(swell*75,fish?clamp(1-d/18)*100:0),fish?.9:0)
   const fleeing=fish&&d<12+2*pulse[1]&&(mode===1||d<5)
   const hunting=shark&&a.cool<=now&&target&&a.energy<87+4*pulse[0]&&(mode===1||a.energy<49||d<7)
   let angle=a.angle+sin(now*.54+a.offset)*.32,speed=whale?1.48:fish?1.94:2.29
   let activity='Cruising',reason='Patrolling the shelf'
   if(diving){
     angle=PI;activity='Diving';reason='Sheltering under the swell'
   }else if(fleeing){
     angle=atan2(a.x-target.x,a.z-target.z)+sin(a.offset+now)*.34
     speed=3.35;activity='Escaping a shark';reason='Predator within '+Math.ceil(d)+' m'
   }else if(shark){
     if(target){
       const lead=min(2,d/5)
       angle=atan2(target.x-a.x+sin(target.angle)*lead,target.z-a.z+cos(target.angle)*lead)
       if(d>22)angle=nav.route(a.x,a.z,shoals[target.school].food[0])
       if(!hunting)angle+=d<14?1.64:.72
     }
     if(hunting){
       activity='Chasing tuna';reason='Tracking '+target.name;speed=4.6
       if(d<2.15&&target.active&&target.depth<.84){
         remove(target,'Taken by a shark');a.cool=now+16;a.energy=min(100,a.energy+46)
         counters.hunts++;activity='Feeding';reason='Tuna captured'
       }
     }else if(a.cool>now){
       activity='Digesting';reason='Last catch restored energy';speed=1.45
     }
   }else{
     const reach=fish?4.8:6,foodType=whale?'krill':'plankton'
     const center=atan2(food.x-a.x,food.z-a.z)
     angle=range>18?nav.route(a.x,a.z,food):center
     if(range<reach){
       angle=center+(a.offset>PI?1:-1)*(1.69-range*.081);speed=whale?.97:1.15
       if(a.energy<98&&food[foodType]>.15){
         const bite=min(food[foodType],dt*(whale?3.5:.86))
         food[foodType]-=bite
         counters[foodType+'Eaten']+=bite
         a.energy=min(100,a.energy+bite*(whale?1.86:4.55))
         activity=whale?'Filter feeding':'Grazing plankton'
         reason=Math.floor(food[foodType])+'% '+foodType+' remaining'
       }else {activity=whale?'Surfacing':'Schooling';reason='Circling the food patch'}
     }else{
       activity=whale?'Seeking krill':'Schooling';reason='Swimming to a feeding ground'
       if(fish){
         let ax=0,az=0,n=0
         for(const b of g.members)if(a!==b&&b.active&&distance(a,b)<56){
           ax+=sin(b.angle)+(b.x-a.x)*.15;az+=cos(b.angle)+(b.z-a.z)*.15;n++
         }
         if(n)angle=atan2(sin(angle)+.49*ax/n,cos(angle)+.49*az/n)
       }
     }
   }
   const alarm=diving?82:fleeing?98:fish&&d<17?45:0
   a.fear=(a.fear||0)+(alarm-(a.fear||0))*(1-Math.exp(-dt*(alarm?5:.6)))
   a.stress=(a.stress||0)+(a.fear-(a.stress||0))*(1-Math.exp(-dt*.41))
   a.hunger=100-a.energy
   a.emotion=diving?'Alarmed':fleeing?'Terrified':hunting?'Focused':a.stress>25?'Recovering':a.hunger>57?'Hungry':'Calm'
   if(fleeing)speed*=1+.09*a.fear/100
   if(a.energy<18)speed*=.82
   a.energy=clamp(a.energy-dt*((fish?.33:whale?.205:.36)+speed*.084),0,100)
   if(a.energy<=0&&fish){remove(a,'Lost to hunger');counters.starved++;return}
   if(a.energy<10&&!fish)reason='Hungry · conserving energy'
   angle+=sin(now*.84+a.offset)*.125
   const heading=a.escapeUntil>now?a.escape:nav.steer(a,angle,speed*1.35+1)
   if(heading!==angle){reason='Avoiding shallow water';counters.avoidance++}
   const torque=dt*(whale?.86:fish?3.64:2.19)
   a.angle+=clamp(atan2(sin(heading-a.angle),cos(heading-a.angle)),-torque,torque)
   const nx=a.x+sin(a.angle)*speed*dt,nz=a.z+cos(a.angle)*speed*dt
   if(nav.safe(nx,nz,a.margin)){a.x=nx;a.z=nz}
   else if(!(a.escapeUntil>now)){
     // Hold one turn direction at a concave shore, avoiding port/starboard oscillation.
     a.escape=nav.steer(a,a.angle+PI,5)
     a.escapeUntil=now+(whale?5.4:fish?2.1:2.8)
   }
   a.depth+=((diving?1:0)-a.depth)*(1-exp(-dt*3.2))
   a.activity=activity;a.reason=reason
 }
 const exp=Math.exp
 function separate(){
   for(let i=0;i<actors.length;i++){
     const a=actors[i]
     if(!a.active)continue
     for(let j=i+1;j<actors.length;j++){
       const b=actors[j],dx=a.x-b.x,r=a.radius+b.radius
       if(!b.active||abs(dx)>r)continue
       const dz=a.z-b.z,d2=dx*dx+dz*dz
       if(d2>=r*r)continue
       const d=sqrt(d2)||.00001,f=(r-d)*.52/d
       const x=dx*f,z=dz*f
       if(nav.safe(a.x+x,a.z+z,a.margin)){a.x+=x;a.z+=z}
       if(nav.safe(b.x-x,b.z-z,b.margin)){b.x-=x;b.z-=z}
     }
   }
 }
 function tick(dt,day){
   for(const p of patches){
     const regen=(.43+day*.46)*(1-p.plankton*.0065)
     const graze=min(p.plankton,dt*.18*(1-p.krill*.01))
     p.plankton=clamp(p.plankton+regen*dt-graze,0,100)
     p.krill=min(100,p.krill+graze*1.9)
   }
   for(const g of shoals)migrate(g)
   for(const a of actors){
     if(!a.active&&a.returnAt<=now)returnFish(a)
     if(a.active)advance(a,dt,day)
   }
   separate();separate()
 }
 function update(t,dt,day){
   const elapsed=min(8,max(0,dt||0)),n=Math.ceil(elapsed/.18)
   for(let i=0;i<n;i++){now=t-elapsed+(i+1)*elapsed/n;tick(elapsed/n,day)}
   now=t
   for(const a of actors){
     const whale=a.kind==='Whale'
     a.y=height(a.x,a.z)+(a.active?(whale?sin(t*.82+a.offset)*.52:sin(t*2+a.offset)*.13)-a.depth*(whale?2.7:1.75):-.17)
   }
 }
 function diagnostics(){
   const total=k=>Math.round(patches.reduce((sum,p)=>sum+p[k],0))
   return {...counters,alive:tuna.filter(a=>a.active).length,capacity:tuna.length,shoals:shoals.length,
     plankton:total('plankton'),krill:total('krill'),patches:patches.length,
     stranded:actors.filter(a=>a.active&&h(a.x,a.z)>=0).length,
     south:actors.filter(a=>a.active&&abs(a.x)<=85&&a.z>=45&&a.z<=105).length,
     hungry:actors.filter(a=>a.active&&a.energy<20).length}
 }
 function getState(){
   return {state,now,counters:{...counters},actors:actors.map(a=>({...a})),patches:patches.map(p=>({...p})),shoals:shoals.map(({next,patch})=>({next,patch}))}
 }
 function loadState(s){
   if(!s)return
   state=s.state??state;now=s.now??now
   Object.assign(counters,s.counters||{hunts:s.hunts||0})
   s.actors?.forEach((a,i)=>{
     const b=actors[i]
     if(!b||b.kind!==a.kind||!nav.safe(a.x,a.z,b.margin))return
     Object.assign(b,a)
   })
   s.patches?.forEach((p,i)=>Object.assign(patches[i],p))
   s.shoals?.forEach((g,i)=>Object.assign(shoals[i],g))
 }
 return {actors,patches,update,catchFish,diagnostics,getState,loadState,get hunts(){return counters.hunts}}
}


