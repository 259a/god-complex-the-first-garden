import {room} from './rooms.js'
import {details} from './features.js'
import {HOURS_PER_SECOND} from './calendar.js'
import * as T from 'three'
import {kit} from './country.js'
import {clamp,random} from './world.mjs'

// Hand-tuned two-layer ReLU utility network. Action feasibility is checked
// separately, so an attractive harvest score cannot create grain from dirt.
const hidden=[
 [1.4,.55,0,0,0,0,0,-.46],
 [0,0,1,0,0,-.1,.36,0],
 [0,0,.4,1,0,0,0,-.22],
 [0,0,0,0,1.25,0,0,-.32],
 [0,0,0,0,0,1.2,0,-.14],
 [-.22,-.32,0,0,0,0,0,.74]
]
const actions=[
 [3,0,0,0,0,0,-.26],
 [0,1.86,0,-.5,0,.18,-.65],
 [0,.45,1,0,0,.18,-.43],
 [0,0,0,2.17,0,.33,.12],
 [0,0,0,0,1.29,.2,-.27],
 [0,0,0,0,0,.75,.31],
 [0,0,0,0,0,0,.09]
]
function layer(matrix,inputs){
 return matrix.map(row=>row.reduce((sum,w,j)=>sum+w*(inputs[j]??1),0))
}
function score(input){return layer(actions,layer(hidden,input).map(v=>Math.max(0,v)))}
const tasks=['Resting','Watering wheat','Drawing well water','Reaping grain','Delivering grain','Sowing seeds','Checking seedlings']
const p=(x,z)=>({x,z}),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const pi=Math.PI,sin=Math.sin,cos=Math.cos
export function harvest(root,h,seed){
 const rng=random(seed+912),actors=[],farms=[],{batch,put,flush}=kit(root)
 const oak=0x663821,terra=0xb64429,slate=0x386171,cream=0xffeac2,wood=0xb47240,stone=0x847678,brass=0xe8a338,dark=0x322939
 const cube=()=>new T.BoxGeometry(),drum=()=>new T.CylinderGeometry(.5,.5,1,9)
 const still=batch(cube(),1040),round=batch(drum(),146),lamp=batch(cube(),20,true)
 const B=batch(cube(),750),D=batch(drum(),80),F=batch(new T.OctahedronGeometry(.5),380),spark=batch(new T.IcosahedronGeometry(.5),110,true)
 still.frustumCulled=true
 const chimney=[]
 function place(x,y,z,w,b,d,c,roll=0,yaw=0){put(still,x,h(x,z)+y,z,w,b,d,c,yaw,roll)}
 function cottage(x,z,i){
   const y=h(x,z),c=i?slate:terra
   put(still,x,y-.21,z,3.6,.45,2.73,stone)
   room(root,(u,v,q,...args)=>put(still,x+u,y+v,z+q,...args),x,y,z,0,3.37,2.19,2.55,cream)
   for(let k=-9;k<=9;k++){
     const rise=1.13*(1-Math.abs(k)/9.5)
     put(still,x+k*.176,y+2.16+rise*.5,z,.18,rise+.095,2.54,wood)
   }
   for(const k of [-1,1]){
     const a=-k*.588
     put(still,x+k*.99,y+2.69,z,2.44,.13,3.13,c,0,a)
     for(let j=0;j<7;j++)put(still,x+k*.99,y+2.75,z-1.47+j*.493,2.45,.076,.054,oak,0,a)
     put(still,x+k*1.58,y+1.26,z+1.29,.14,2,.16,oak)
     put(still,x+k*.995,y+1.36,z+1.33,.77,.81,.12,oak)
     put(lamp,x+k*.995,y+1.36,z+1.406,.641,.68,.04,0xffbd54)
     put(still,x+k*.995,y+1.36,z+1.46,.061,.71,.048,cream)
     put(still,x+k*.995,y+1.36,z+1.46,.67,.048,.048,cream)
     put(still,x+k*.995,y+.91,z+1.47,.88,.17,.28,wood)
     for(let n=-2;n<=2;n++)put(round,x+k*.995+n*.153,y+1.06,z+1.49,.14,.16,.14,n%2?0x4f8234:0xeb5232)
   }
   put(still,x,y+3.38,z,.169,.14,3.28,oak)
   put(still,x-.99,y+3.26,z-.38,.435,1.61,.508,terra)
   put(still,x-.99,y+4.03,z-.38,.61,.17,.65,dark)
   chimney.push([x-.99,y+4.14,z-.38])
 }
 function well(x,z){
   const y=h(x,z)
   put(round,x,y+.21,z,1.55,.79,1.55,stone)
   put(round,x,y+.616,z,1.18,.04,1.18,0x3686a3)
   for(let i=0;i<12;i++){
    const a=i*pi/6
    put(still,x+.662*sin(a),y+.687,z+.662*cos(a),.335,.19,.238,i%3?0x9b8875:0xbca186,a)
   }
   for(let k of [-1,1]){
    put(still,x+k*.72,y+1.21,z,.116,2.45,.114,oak)
    put(still,x+k*.468,y+2.54,z,1.112,.122,1.751,slate,0,-k*.46)
   }
   put(still,x,y+1.91,z,1.86,.15,.136,wood)
   put(still,x,y+1.52,z,.044,.82,.041,oak)
   put(round,x,y+1.06,z,.402,.374,.402,wood)
 }
 for(let i=0;i<2;i++){
   const x=i?32:-46,z=i?11:5
   const farm={x,z,well:23,seeds:12,coins:12,delivered:0}
   farms.push(farm)
   cottage(x,z-4.64,i);well(x+2.49,z-2.68)
   for(let k=0;k<2;k++){
     const j=2*i+k,px=x+(k?1.18:-1.18)
     actors.push({name:['Tessa','Robin','Galen','Anika'][j],kind:'Grower',eyeHeight:1.22,x:px,y:h(px,z+1.72),z:z+1.72,angle:pi,
      activity:'Inspecting soil',reason:'Checking wheat and water reserves',energy:82+k*6,coat:[slate,terra,0xb85478,0x54864b][j],skin:[0xd48258,0xffb57a,0x995231,0xeb9c71][j],
      field:p(px,z),farm:i,water:k?0:2,grain:0,moisture:k?.35:.22,growth:[.43,.81,.68,1][j],task:-1,route:[],remaining:0,active:false,market:-1,step:0})
     for(let n=-2;n<=2;n++){
       for(let l=-3;l<=3;l++){
         const xx=px+n*.399,zz=z+l*.478
         place(xx,.036,zz,.348,.14,.483,(n+l)%2?0x805232:0x69402a)
       }
     }
   }
   for(const side of [-1,1]){
     for(let j=-2;j<=2;j++)place(x+side*2.47,.346,z+j*.886,.114,.89,.12,oak)
     for(let j=0;j<2;j++)place(x+side*2.47,.27+.354*j,z,.08,.086,3.62,wood)
     for(let j=0;j<4;j++){
       const xx=x-1.74+j*.745
       put(round,xx,h(xx,z+2.8)+.32,z+2.8,.702,.732,.701,brass,0,pi/2)
       put(round,xx+side*.182,h(xx,z+2.8)+.32,z+2.8,.729,.064,.73,wood,0,pi/2)
     }
   }
 }
 function choose(a,hour,weather,markets){
   const f=farms[a.farm],night=hour<5.5||hour>=21
   const u=score([1-a.energy/100,Number(night),1-a.moisture,1-a.water/3,a.growth,Math.min(1,a.grain/8),Number(weather<0)])
   const ok=[true,a.growth>0&&a.growth<1&&a.water>=1&&a.moisture<.66,a.water<3&&f.well>=1,a.growth>=1,a.grain>=4&&markets.length>0,a.growth===0&&f.seeds>=1,true]
   const task=u.reduce((top,v,j)=>ok[j]&&v>u[top]?j:top,0)
   a.task=task;a.active=false
   a.remaining=[20,3.4,3,4,2,3.5,4][task]
   a.reason=[
    night?'Nightfall and fatigue favour rest':'Energy is low after fieldwork',
    'Soil moisture is '+Math.round(a.moisture*100)+'% and the can holds water',
    'Refilling from the well before the next dry spell',
    'The wheat has reached full maturity',
    'Taking '+a.grain+' grain to the nearest port',
    'The plot is bare and seeds are available',
    'Checking growth while the soil holds moisture'
   ][task]
   const west=a.farm===0,gate=p(f.x+2.05,f.z+2.28)
   const row=p(a.field.x,a.field.z+1.89)
   let route=[row]
   if(task===0)route=[p(a.field.x,f.z-2.57)]
   if(task===2)route=[p(f.x+1.77,f.z-1.94)]
   if(task===4){
     a.market=markets.reduce((k,m,j)=>dist(f,m)<dist(f,markets[k])?j:k,0)
     const m=markets[a.market]
     route=[gate,...(west?[p(-48,15),p(-57,21)]:[p(38,8),p(54,18)]),p(m.x,m.z-.2)]
   }
   if(a.z>f.z+9&&task!==4){
     route=[...(west?[p(-57,21),p(-48,15)]:[p(54,18),p(38,8)]),gate,...route]
   }
   a.route=route;a.activity=task===4?'Carrying grain to '+markets[a.market].name:'Walking to '+['the cottage','the rows','the well','the field','','the seedbed','the field'][task]
 }
 function advance(a,dt,hour,weather,markets){
   const f=farms[a.farm]
   a.moisture=clamp(a.moisture-dt*(weather<0?.024:.009))
   if(a.growth>0&&a.moisture>.02)a.growth=clamp(a.growth+dt*(weather===1?.007:.017)*(a.moisture*.47+.62)*(hour>5&&hour<21?1:.21))
   if(a.task<0)choose(a,hour,weather,markets)
   if(a.route.length){
     const target=a.route[0],d=dist(a,target),v=Math.min(dt*2.32,d)
     if(d>.0001){
       a.angle=Math.atan2(target.x-a.x,target.z-a.z);a.step+=v*3.75
       a.x+=(target.x-a.x)*v/d;a.z+=(target.z-a.z)*v/d
     }
     a.y=h(a.x,a.z);a.energy=Math.max(0,a.energy-dt*.24)
     if(d<=v+.0001)a.route.shift()
     return
   }
   a.active=true;a.activity=tasks[a.task]
   a.angle=a.task===2?2.37:pi
   if(a.task===0){
     a.energy=clamp(a.energy+dt*1.41,0,100)
     a.activity='Sleeping at the cottage'
   }else a.energy=Math.max(0,a.energy-dt*.18)
   a.remaining-=dt
   if(a.remaining>0)return
   if(a.task===1&&a.water>0){a.moisture=clamp(a.moisture+.61);a.water--}
   if(a.task===2){let take=Math.min(3-a.water,Math.floor(f.well));f.well-=take;a.water+=take}
   if(a.task===3&&a.growth===1){a.grain+=weather===1?4:6;a.growth=0;f.seeds=Math.min(20,f.seeds+2)}
   if(a.task===4&&markets[a.market]){
     const m=markets[a.market],sold=Math.min(Math.floor(m.coins/2),a.grain)
     m.coins-=sold*2;f.coins+=sold*2;f.delivered+=a.grain;m.stock.grain+=a.grain;a.grain=0
   }
   if(a.task===5&&f.seeds>0){f.seeds--;a.growth=.06}
   a.task=-1;a.active=false
 }
 function crop(a,t){
   if(a.growth<=0)return
   for(let i=-2;i<=2;i++)for(let j=-3;j<=3;j++){
     const x=a.field.x+i*.399,z=a.field.z+j*.478,y=h(x,z)+.1
     const size=(.22+a.growth*.854)*(.93+.084*sin(j*13+i))
     const sway=.104*sin(2*t+x*1.69+z*.8),color=a.growth>.76?0xe5aa2f:a.moisture<.14?0xc28231:0x749126
     put(B,x,y+size*.5,z,.048,size,.05,color,0,sway)
     put(F,x-sway*size,y+size,z,.188,.321*size,.154,a.growth>.83?0xffd45a:color,0,sway)
     for(let k of [-1,1])put(B,x+k*.075,y+size*.604,z,.069,size*.363,.08,color,0,-k*.57+sway)
   }
 }
 function farmer(a,t){
   const x=a.x,y=a.y,z=a.z,ang=a.angle,c=cos(ang),s=sin(ang)
   const box=(mesh,u,v,w,width,b,d,tint,roll=0,pitch=0)=>put(mesh,x+.84*(c*u+s*w),y+.84*v,z+.84*(-s*u+c*w),.84*width,.84*b,.84*d,tint,ang,roll,pitch)
   if(a.active&&a.task===0){
     box(B,0,.154,0,.61,.265,1.47,a.coat)
     box(B,0,.268,.698,.399,.407,.386,a.skin)
     box(D,.51,.156,.439,.711,.143,.756,brass)
     return
   }
   const work=a.active&&[1,3,5].includes(a.task)
   const stride=a.route.length?sin(a.step):0,lean=work?.214+.106*sin(t*4):0,offset=Math.abs(stride)*.052
   box(B,0,.899+offset,lean,.48,.65,.367,a.coat,0,lean)
   details(a,t,(...args)=>box(B,...args),offset,lean)
   if(!a.inPOV){
   box(B,0,1.4+offset,lean*1.46,.389,.425,.405,a.skin)
   box(B,0,1.47+offset,lean*1.46-.122,.409,.342,.229,dark)
   box(D,0,1.578+offset,lean*1.46,.874,.066,.812,brass)
   box(D,0,1.695+offset,lean*1.46,.464,.199,.45,wood)
   box(D,0,1.643+offset,lean*1.46,.477,.064,.46,a.coat)
   }
   for(let k of [-1,1]){
     const swing=k*stride

     box(B,k*.111,.38,.136*swing,.187,.58,.198,slate,0,-swing*.481)
     box(B,k*.111,.115,.272*swing+.06,.197,.166,.298,oak)
     const reach=work?.941+.372*sin(t*4):.184-.474*swing
     box(B,k*.289,1.115-.29*cos(reach),lean+.29*sin(reach),.133,.599,.167,a.coat,0,-reach)
     box(B,k*.289,1.115-.554*cos(reach),lean+.554*sin(reach),.139,.164,.152,a.skin)
   }
   if(a.task===4){
     box(B,0,.967,-.338,.597,.678,.391,wood)
     box(B,0,1.3,-.344,.554,.139,.348,brass)
   }
   if(a.task===1||a.task===2){
     const pour=a.active&&a.task===1
     const forward=pour?.742:.198
     box(D,.346,.667,forward,.436,.386,.379,slate,0,pour?.41:0)
     box(B,.346,.733,forward+.35,.1,.09,.494,slate,0,-.43)
     box(B,.346,.99,forward,.038,.269,.078,slate)
     if(pour)for(let i=0;i<18;i++){
       const f=(t*1.76+i/18)%1
       box(spark,.349+f*.245*sin(i*4),.827-.73*f*f,forward+.56+f*.56,.067,.092,.069,0x81e7ff)
     }
   }
   if(work&&a.task===3){
     box(B,.29,.665,.935,.058,1.19,.057,wood,0,-.93)
     box(B,.114,.302,1.4,.56,.078,.156,0xb2c5ce)
   }
   if(work&&a.task===5)for(let j=0;j<6;j++){
     const f=(t*1.31+j/6)%1
     box(F,.28+f*.57*sin(j*52),.92-.786*f*f,.53+f,.08,.063,.084,brass)
   }
 }
 function update(t,dt,hour=12,weather=0,markets=[]){
   const chunks=Math.ceil(Math.max(dt,0)/.25)
   for(let j=0;j<chunks;j++){
     const d=dt/chunks
     for(const f of farms)f.well=Math.min(25,f.well+d*(weather<0?.028:.089))
     for(const a of actors)advance(a,d,(hour+2400-d*(chunks-1-j)*HOURS_PER_SECOND)%24,weather,markets)
   }
   for(let o of [B,D,F,spark])o.count=0
   for(const a of actors){crop(a,t);farmer(a,t)}
   for(const [x,y,z] of chimney)for(let j=0;j<6;j++){
     const u=(j/6+t*.34)%1,size=(.18+.42*u)*(1-u**5)
     put(F,x+u*u*.91,y+u*2.42,z+.189*sin(5*u+t),size,size,size,0xc8c7bd,t)
   }
   lamp.material.color.setScalar(.64+clamp(.5+1.52*cos(hour*pi/12)))
   flush(B,D,F,spark)
 }
 function getState(){return structuredClone({farms,actors})}
 function loadState(v){
   if(v?.farms?.length!==2||v?.actors?.length!==4)return
   const copy=structuredClone(v)
   actors.forEach((a,i)=>Object.assign(a,copy.actors[i]))
   farms.forEach((f,i)=>Object.assign(f,copy.farms[i]))
   update(0,0)
 }
 update(0,0)
 return {actors,update,getState,loadState}
}
