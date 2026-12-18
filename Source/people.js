import * as T from 'three'
import {random,clamp} from './world.mjs'

export function people(root,h,seed,spots,workersOnly=false){
 const rng=random(seed+344), actors=[], PI=Math.PI
 const v=(x,z)=>({x,z}), gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
 const tmp=new T.Object3D(), tint=new T.Color()
 const up=new T.Vector3(0,1,0),dir=new T.Vector3()
 function batch(g,n,glow=false){
   const material=glow?new T.MeshBasicMaterial():new T.MeshStandardMaterial({flatShading:true})
   const m=new T.InstancedMesh(g,material,n)
   m.receiveShadow=m.castShadow=!glow;m.frustumCulled=false
   m.count=0;root.add(m);m.instanceMatrix.setUsage(T.DynamicDrawUsage)
   return m
 }
 const box=()=>new T.BoxGeometry(), cylinder=()=>new T.CylinderGeometry(.5,.5,1,8)
 const B=batch(box(),580),D=batch(cylinder(),100),F=batch(new T.OctahedronGeometry(.5),28,true)
 const still=batch(box(),200),stone=batch(new T.DodecahedronGeometry(.5),120)
 const dark=0x302632,leather=0x683825,iron=0x778694,snow=0xfff3da,red=0xd64621,amber=0xefad23
 function put(m,x,y,z,w,l,d,c,a=0,roll=0,pitch=0){
  tmp.position.set(x,y,z);tmp.scale.set(w,l,d);tmp.rotation.set(pitch,a,roll,'YXZ')
  tmp.updateMatrix();m.setMatrixAt(m.count,tmp.matrix);m.setColorAt(m.count++,tint.set(c))
 }
 function segment(m,a,b,w,c,depth=w){
  dir.subVectors(b,a);const l=Math.max(dir.length(),.0001)
  tmp.position.copy(a).lerp(b,.5);tmp.scale.set(w,l,depth)
  tmp.quaternion.setFromUnitVectors(up,dir.normalize())
  tmp.updateMatrix();m.setMatrixAt(m.count,tmp.matrix);m.setColorAt(m.count++,tint.set(c))
 }
 const skins=[0xd58352,0xe4a275,0x964f37,0xb96f40],coats=[0x21878c,red,amber,0x5668bd,0xce5067,0x68a26a,0xff5229,0xf6bf19,0x2198ba,0x8a6db3]
 const names=['Nell','Jori','Mara','Ivo','Ada','Taro','Sia','Len','Ren','Kavi']
 function add(start,kind,job){
   const i=actors.length
   let a={name:names[i],i,kind,job,x:start.x,z:start.z,y:h(start.x,start.z),activity:'Waking up',energy:80+rng()*18,
     fedUntil:0,angle:0,stride:rng()*6,route:[],skin:skins[(seed+i)%4],coat:coats[i]}
   actors.push(a);return a
 }
 // The outer pen perimeter provides a walkable ring. Only the south gate links to its interior.
 function path(a,b,c){
   const inside=p=>Math.abs(p.x-c)<5&&p.z>3&&p.z<11
   if(inside(a)&&inside(b))return [b]
   const gate=v(c,11.45),entry=v(c,10.45)
   const from=inside(a)?gate:a,to=inside(b)?gate:b
   const pts=[from,v(c-5.42,2.58),v(c+5.42,2.58),v(c+5.42,11.42),v(c-5.42,11.42),to]
   function clear(p,q){
    const n=Math.ceil(gap(p,q)*10)
    for(let j=1;j<n;j++){
     const x=p.x+(q.x-p.x)*j/n,z=p.z+(q.z-p.z)*j/n
     if(Math.abs(x-c)<5.14&&z>2.86&&z<11.14)return false
    }return true
   }
   const cost=[0,Infinity,Infinity,Infinity,Infinity,Infinity],prev=[]
   for(let k=0;k<4;k++)for(let i=0;i<5;i++)for(let j=1;j<6;j++){
    const d=cost[i]+gap(pts[i],pts[j])
    if(d<cost[j]&&clear(pts[i],pts[j])){cost[j]=d;prev[j]=i}
   }
   let route=[]
   for(let j=5;j>0;j=prev[j])route.unshift(pts[j])
   return [...(inside(a)?[entry,gate]:[]),...route,...(inside(b)?[entry,b]:[])]
 }
 for(let i=0;i<2;i++){
  const c=i?24:-24,site=spots[i]
  for(let j=0;j<3;j++){
    const home=v(site.home.x+.33*(j-1),site.home.z)
    const a=add(home,['Farmer','Herd keeper','Ranch hand'][j],j)
    a.home=home;a.center=c;a.site=site
    a.work=[site.field,v(c+(i?1:-1)*1.6,8.6),site.barn][j]
  }
 }
 // Search the seeded ridge instead of assuming the summit is in a fixed place.
 let peak=v(0,-6),high=h(0,-6)
 for(let i=-40;i<=40;i++)for(let j=-18;j<=18;j++){
   const y=h(i*.1,-6+j*.1)
   if(y>high){high=y;peak=v(i*.1,-6+j*.1)}
 }
 const trail=[v(0,1),v(peak.x-1.42,-.5),v(peak.x+1.72,-1.8),v(peak.x-1.53,-3.2),v(peak.x+1.1,-4.42),v(peak.x-.61,-5.22),peak]
 for(let i=1;!workersOnly&&i<trail.length;i++){
   const p=trail[i-1],q=trail[i],n=Math.ceil(gap(p,q)*4)
   for(let j=0;j<n;j++){
     let x=p.x+(q.x-p.x)*j/n,z=p.z+(q.z-p.z)*j/n
     put(stone,x,h(x,z)+.025,z,.32,.14,.27,j%2?0xaf9167:0x9d7a52,rng()*PI)
   }
   if(i<trail.length-1){
    const y=h(q.x,q.z)
    put(still,q.x,y+.22,q.z,.034,.62,.034,leather)
    put(still,q.x,y+.47,q.z,.17,.105,.04,red)
   }
 }
 for(let side of workersOnly?[]:[-1,1]){
  const x=side*1.48,z=1.83,y=h(x,z)+.075
  put(still,x,y-.145,z,1.55,.31,1.33,leather)
  for(let k of [-1,1]){
    put(still,x+k*.34,y+.39,z,1.1,.06,1.42,side>0?red:amber,0,-k*.84)
    put(still,x+k*.34,y+.39,z+.713,1.16,.051,.045,snow,0,-k*.84)
  }
  put(still,x,y+.8,z,.075,.08,1.56,dark)
  for(let k of [-1,1]){
   const a=add(v(x+.26*k,z+.23),'Mountaineer',(side>0?2:0)+(k>0?1:0))
   a.home=v(a.x,a.z);a.camp=true
  }
 }
 const fire=v(0,2.55),fy=h(fire.x,fire.z)+.08
 for(let i=0;!workersOnly&&i<10;i++){
  const u=i*PI/5
  put(stone,.315*Math.sin(u),fy,fire.z+.315*Math.cos(u),.26,.21,.21,0x655c56,u)
 }
 for(let i=0;!workersOnly&&i<3;i++)put(still,0,fy+.08,fire.z,.079,.09,.55,leather,i*2)
 let flag=false,day=-1,previous=24
 function schedule(a,hour,t){
   const j=a.job
   if(a.camp){
    if(a.day!==day&&hour>=5+j*.42&&hour<14&&t>=j*.55){
      a.day=day;a.route=trail.map(p=>v(p.x+(j-1.5)*.12,p.z));a.stage='up'
    }
    if(a.stage==='up'&&!a.route.length){a.stage='top';a.stop=t+1.6;flag=true}
    if(a.stage==='top'&&t>=a.stop){a.stage='down';a.route=trail.slice(0,-1).reverse().map(p=>v(p.x+(j-1.5)*.12,p.z));a.route.push(a.home)}
    if(a.stage==='down'&&!a.route.length)a.stage='rest'
    a.activity=a.stage==='up'?'Climbing the ridge':a.stage==='top'?(j===0?'Planting the flag':'Summit lunch'):a.stage==='down'?'Descending the trail':hour>=20||hour<5?'Sleeping':hour>16?'Eating by the fire':'Packing for ascent'
   }else{
    const u=hour-j*.19
    let dest=a.home,job='Sleeping'
    if(u>=5&&u<6){job='Breakfast'}
    else if(u>=6&&u<11.75){dest=a.work;job=['Tending crops','Feeding livestock','Preparing hay'][j]}
    else if(u>=11.75&&u<13.15){dest=a.work;job='Lunch'}
    else if(u>=13.15&&u<18.1){dest=j===2?a.site.well:a.work;job=['Harvesting','Brushing livestock','Drawing water'][j]}
    else if(u>=18.1&&u<21)job='Supper'
    if(dest!==a.dest){a.route=path(a,dest,a.center);a.dest=dest}
    a.activity=a.route.length?(dest===a.home?'Walking home':dest===a.site.well?'Walking to the well':'Walking to work'):job
   }
 }
 function advance(a,dt,weather,t){
  const gift=a.fedUntil>t
  a.eating=gift||/lunch|supper|breakfast|eating/i.test(a.activity)
  a.sleep=a.activity==='Sleeping'&&!gift
  if(gift)a.activity='Enjoying a meal'
  a.energy=clamp(a.energy+dt*(a.eating?8:a.sleep?4:-1.05-Math.abs(weather)*.56),0,100)
  let remaining=dt*(a.camp?2.95:3.15)*(.85+a.energy*.0015)*(gift?.86:1)
  a.walk=a.route.length>0
  while(a.route.length&&remaining>.00001){
    const q=a.route[0],d=gap(a,q)
    if(d<.00001){a.route.shift();continue}
    const dx=(q.x-a.x)/d,dz=(q.z-a.z)/d,probe=Math.min(.13,d)
    const grade=(h(a.x+probe*dx,a.z+probe*dz)-a.y)/probe
    const cost=Math.sqrt(1+grade*grade)
    const ds=Math.min(d,probe,remaining/cost)
    remaining-=ds*cost;a.x+=dx*ds;a.z+=dz*ds;a.y=h(a.x,a.z)
    a.angle=Math.atan2(dx,dz);a.stride+=ds*cost*6.6
    if(ds>=d-.00001)a.route.shift()
  }
  if(!a.walk)a.angle=0
 }
 // Body-space joints are transformed once per actor. Boots sample local ground on slopes.
 const joints=Array.from({length:12},()=>new T.Vector3())
 function draw(a,t){
  const q=a.angle,s=Math.sin(q),c=Math.cos(q),j=a.job,col=a.coat
  const gait=a.walk?Math.sin(a.stride):0,work=!a.walk&&!a.camp&&!a.eating
  const lift=.026*Math.abs(gait),beat=.5+.5*Math.sin(t*4+a.i)
  let x=a.x,y=a.y+.012,z=a.z
  if(a.sleep){
    put(B,x,y+.075,z,.4,.16,.93,col)
    put(B,x,y+.138,z+.38,.23,.19,.19,a.skin)
    put(B,x,y+.14,z+.455,.255,.204,.1,dark)
    for(let n=0;n<3;n++)put(B,x,y+.159,z-.29+n*.18,.41,.035,.034,snow)
    return
  }
  function point(i,u,v,w){
   return joints[i].set(x+u*c+w*s,y+v,z+w*c-u*s)
  }
  function part(m,u,v,w,width,height,depth,color,roll=0,pitch=0){
   put(m,x+u*c+w*s,y+v,z+w*c-u*s,width,height,depth,color,q,roll,pitch)
  }
  const waist=.33+lift,chest=.515+lift,neck=.632+lift
  const lean=a.walk?.045:work?.028+.063*beat:.008
  const pants=a.camp?0x30364c:0x334c62
  part(B,0,waist,0,.228,.106,.16,pants)
  part(B,0,waist+.118,lean*.55,.253,.228,.188,col,0,lean*3.6)
  part(B,0,waist+.039,.008,.266,.046,.198,leather)
  part(B,0,waist+.04,.112,.083,.045,.017,amber)
  part(B,0,neck-.067,lean,.251,.067,.199,j%2?snow:0x7f3020)
  part(B,0,neck+.03,lean,.226,.202,.205,a.skin)
  part(B,0,neck+.041,lean-.087,.246,.186,.072,dark)
  part(B,0,neck+.125,lean,.254,.065,.236,dark)
  for(let k of [-1,1]){
    part(B,k*.051,neck+.037,lean+.105,.03,.036,.015,dark)
    part(B,k*.109,neck+.016,lean,.039,.065,.04,a.skin)
    part(B,k*.081,chest-.041,lean+.083,.031,.169,.039,a.camp?dark:pants,0,lean*3)
    const dx=k*.072,dz=k*.161*gait
    const hip=point(0,dx,waist,0),foot=point(1,dx,.061,dz)
    foot.y+=clamp(h(foot.x,foot.z)-a.y,-.1,.14)+(a.walk?.085*Math.max(0,k*Math.cos(a.stride)):0)
    const knee=point(2,dx,.16+lift+.034*Math.abs(gait),dz*.48+.039)
    segment(B,hip,knee,.09,pants,.101);segment(B,knee,foot,.081,pants,.095)
    put(B,foot.x,foot.y,foot.z,.108,.101,.172,leather,q)
    const shoulder=point(3,k*.153,chest,lean)
    const reach=a.eating?.15:work?.135+.118*beat:-k*gait*.141+(a.camp?.071:0)
    const hand=point(4,k*(a.eating?.085:.191),a.eating?.46+.138*beat:work?.34+.1*(1-beat):.303+lift+.04*Math.abs(gait),lean+reach)
    const elbow=point(5,k*.197,(chest+hand.y-y)*.5-.044,lean+reach*.34-.017)
    segment(B,shoulder,elbow,.088,col);segment(B,elbow,hand,.07,a.camp?col:a.skin)
    put(B,hand.x,hand.y,hand.z,.083,.08,.078,a.camp?dark:a.skin,q)
    if(a.eating){
     if(k===1)part(B,0,.47+.138*beat,lean+.174,.177,.08,.084,amber)
    }else if(a.camp){
     const tip=point(6,k*.233,0,reach+.13)
     tip.y=h(tip.x,tip.z)+.012+.09*Math.max(0,-k*gait)
     segment(D,tip,hand,.024,iron)
     put(D,hand.x,hand.y+.046,hand.z,.045,.102,.045,leather,q)
    }else if(k===1){
      if(j===0){
       const blade=point(7,.22,.062,work?.455-.196*beat:.18)
       const top=point(8,.184,.648,(hand.z-z)*c+(hand.x-x)*s-.13)
       segment(B,hand,blade,.032,leather);segment(B,hand,top,.032,leather)
       put(B,blade.x,blade.y,blade.z,.183,.042,.095,iron,q)
      }else if(j===1){
       put(D,hand.x,hand.y-.149,hand.z,.17,.149,.17,0x976335)
       put(D,hand.x,hand.y-.078,hand.z,.177,.02,.177,amber)
       for(let m of [-1,1])put(B,hand.x+m*.064*c,hand.y-.034,hand.z-m*.064*s,.015,.092,.017,iron,q)
      }else{
       put(B,hand.x,hand.y+.069,hand.z,.034,.69,.034,leather,q)
       put(B,hand.x,hand.y+.43,hand.z,.156,.033,.039,iron,q)
       for(let m=-1;m<2;m++)put(B,hand.x+m*.07*c,hand.y+.496,hand.z-m*.07*s,.019,.141,.021,iron,q)
      }
    }
  }
  if(a.camp){
   part(B,0,chest-.033,lean-.174,.232,.313,.183,j%2?0x395064:0x743c24)
   part(D,0,chest+.134,lean-.175,.119,.343,.119,snow,PI/2)
   part(D,0,neck+.164,lean,.3,.126,.293,col)
   part(D,0,neck+.121,lean,.315,.044,.308,dark)
   part(B,0,neck+.055,lean+.112,.218,.073,.03,0x1d4053)
   part(B,0,neck+.15,lean+.15,.067,.047,.024,snow)
  }else{
   const hat=j===0?0xf6be52:j===1?0x70402a:col
   part(D,0,neck+.141,lean,j===0?.484:.362,.037,.353,hat)
   part(D,0,neck+.196,lean,.267,.1,.25,hat)
   part(D,0,neck+.171,lean,.274,.032,.255,leather)
  }
 }
 function update(t,dt,hour,weather=0){
   if(hour<previous)day++
   previous=hour
   B.count=D.count=F.count=0
   for(const a of actors){schedule(a,hour,t);advance(a,dt,weather,t);draw(a,t)}
   if(flag){
    put(B,peak.x,high+.61,peak.z,.042,1.46,.042,leather)
    for(let i=0;i<9;i++)put(B,peak.x+.038+i*.077,high+1.126+.023*Math.sin(t*5-i),peak.z+.092*Math.sin(t*5-i*.62),.092,.39-i*.03,.053,red)
   }
   const night=hour<6.5||hour>=17.5
   for(let i=0;!workersOnly&&i<8;i++){
     const f=.5+.5*Math.sin(8*t+i*9)
     put(F,.14*Math.sin(i),fy+.14+f*.072,fire.z+.141*Math.cos(i),.166,(.14+.29*f)*(night?1:.42),.17,i%3?0xff7224:0xffdc56,0,.3*Math.sin(i+t))
     if(night){
      const k=(t*1.5+i*.193)%1
      put(F,.104*Math.sin(i)+k*.17,fy+.266+k*.52,fire.z+.1*Math.cos(i),.022,.033,.023,amber)
     }
   }
   for(const mesh of [B,D,F]){
     mesh.instanceMatrix.needsUpdate=true
     if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
   }
 }
 function getState(){
 return {day,previous,flag,crew:actors.map(a=>({x:a.x,z:a.z,y:a.y,day:a.day,stage:a.stage,stop:a.stop,angle:a.angle,stride:a.stride,route:a.route,dest:a.dest===a.home?'home':a.dest===a.work?'work':a.dest?'well':''}))}
 }
 function loadState(state){
 if(!state?.crew)return
 day=state.day;previous=state.previous;flag=state.flag
 actors.forEach((a,i)=>{let b=state.crew[i];if(b){Object.assign(a,b);a.route=structuredClone(b.route);a.dest=b.dest==='home'?a.home:b.dest==='work'?a.work:b.dest==='well'?a.site.well:null}})
 }
 return {actors,update,getState,loadState}
}

