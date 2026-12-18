import {details} from './features.js'
import {LEG as leg,port,lanes,skiff} from './navigation.js'
import {HOURS_PER_SECOND} from './calendar.js'
import * as T from 'three'
import {random,clamp} from './world.mjs'

export function commerce(root,h,seed){
 const rand=random(seed+755),pi=Math.PI,sin=Math.sin,cos=Math.cos
 const ink=0x272433,oak=0x69422d,plank=0xbd7940,cream=0xffefbe,red=0xd9462b,sea=0x208b8a,gold=0xf7ae29,iron=0x435163
 const paints=[sea,red,0x516cba],goods=['fish','grain','cloth'],prices=[3,2,5]
 const markets=[[-57,27,'Gullhaven'],[54,27,'Copper Bay'],[0,50,'Southport']].map(([x,z,name],i)=>({
  x,z,name,stock:{fish:i===0?52:17,grain:i===1?70:29,cloth:i===2?39:13},coins:180,sold:0,caught:0,shipments:0
 }))
 const personScale=new T.Vector3(.84,.84,.84),actors=[],families=['Oru','Chen','Vale'],names=[['Cael','Eira','Niko','Mae','Orin','Lyla','Steph'],['Lian','Asha','Rune','Wen','Suri','Thea','Theo'],['Ria','Remy','Elio','Freya','Dara','Ravi','Pia']]
 function person(i,n,kind){
  const a={name:names[i][n]+' '+families[i],kind,x:markets[i].x,y:1.2,z:markets[i].z,angle:0,activity:'Opening port',energy:95,eyeHeight:1.22,
  coat:[iron,gold,sea,red,0x40785d,0x865397,0x4688ac][n],skin:[0xb9764d,0xffc08c,0x985234,0xf1a068][Math.floor(rand()*4)]}
  actors.push(a);return a
 }
 const crews=markets.map((m,i)=>[person(i,0,'Sailor'),person(i,1,'Fisher'),person(i,2,'Fisher'),person(i,3,'Merchant'),person(i,4,'Merchant'),person(i,5,'Villager'),person(i,6,'Villager')])
 const cargo=markets.map((m,i)=>({good:goods[i],amount:0,coins:70}))
 let clock=0,ocean=null,voyageOffset=0,fleet=[]
 const plot=lanes(),baskets=Array(6).fill(0)
 const water=(x,z)=>ocean?.height?.(x,z)||0,danger=(x,z)=>clamp(ocean?.danger?.(x,z)||0)
 // All trade is processed on the simulation clock. Debits precede credits.
 function load(ship,idx){
   const m=markets[idx],c=cargo[ship],stock=m.stock
   if(c.amount)return
   let j=idx
   for(let k=0;k<3;k++)if(stock[goods[k]]>stock[goods[j]]*1.65)j=k
   c.good=goods[j]
   c.amount=Math.max(0,Math.min(12,stock[c.good]-6,Math.floor(c.coins/prices[j])))
   stock[c.good]-=c.amount;c.coins-=prices[j]*c.amount;m.coins+=prices[j]*c.amount
 }
 function unload(ship,idx){
   const m=markets[idx],c=cargo[ship],price=prices[goods.indexOf(c.good)]+1
   let amount=Math.min(c.amount,Math.floor(m.coins/price))
   m.stock[c.good]+=amount;c.amount-=amount;m.coins-=amount*price;c.coins+=amount*price
   if(amount)m.shipments++
 }

 function fishTime(t,i,k){return (t+i*7+k*21+10)%48}
 function visitorTime(t,i,k){return (t+i*3+k*9)%22}
 function transact(t,hour,weather){
  for(let i=0;i<3;i++){
   let m=markets[i],stock=m.stock,day=hour>5&&hour<22
   const voyage=t+voyageOffset; if(voyage%leg===0)unload(i,port(i,voyage/leg))
   if(voyage%leg===8)load(i,port(i,Math.floor(voyage/leg)))
   for(let k=0;k<2;k++){
    const q=fishTime(t,i,k),slot=i*2+k
    if(q===29){
      // Land only actual catches. Rest the fishery when the market is full,
      // during dangerous swells, or on every third haul in each skiff.
      const {x,z}=skiff(m,i,k,q,[]),rough=danger(x,z)
      const rest=stock.fish>=26||rough>.6||(Math.floor(t/48)+i+k)%3===2
      const requested=weather||rough>.25||stock.fish>=10?1:2
      baskets[slot]=rest?0:Math.floor(clamp(ocean?.catchFish?.(x,z,requested)||0,0,requested))
    }
    if(q===43){
      m.caught+=baskets[slot];stock.fish+=baskets[slot];baskets[slot]=0
    }
    if(day&&visitorTime(t,i,k)===7){
      let j=(Math.floor(t/22)+i+k)%3
      if(stock[goods[j]]<=0)j=goods.findIndex(g=>stock[g]>0)
      if(j>=0){stock[goods[j]]--;m.coins+=prices[j]+1;m.sold++}
    }
   }
   // Grain growers bring harvests and weavers restock the general store.
   if(day&&t%20===0&&m.coins>=4){
     let count=i===1?(weather<0?2:4):1
     stock.grain+=count;m.coins-=count
   }
   if(day&&t%32===0&&m.coins>=6){
     let count=i===2?3:1
     stock.cloth+=count;m.coins-=count*2
   }
   if(t%30===0)stock.fish=Math.max(0,stock.fish-Math.floor(stock.fish*.08))
  }
 }
 const o=new T.Object3D(),matrix=new T.Matrix4(),color=new T.Color(),v=new T.Vector3(),up=new T.Vector3(0,1,0)
 const geoBox=()=>new T.BoxGeometry(),geoDrum=()=>new T.CylinderGeometry(.5,.5,1,8)
 function batch(g,n,dynamic=false,material=new T.MeshStandardMaterial({flatShading:true})){
   const m=new T.InstancedMesh(g,material,n)
   root.add(m);m.count=0;m.castShadow=m.receiveShadow=true
   if(dynamic){m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage)}
   return m
 }
 const land=batch(geoBox(),1100),poles=batch(geoDrum(),300)
 const lamps=batch(geoBox(),42,false,new T.MeshStandardMaterial({emissive:gold}))
 const B=batch(geoBox(),2000,true),D=batch(geoDrum(),200,true),F=batch(new T.OctahedronGeometry(.5),400,true)
 const wake=batch(geoBox(),220,true,new T.MeshBasicMaterial({transparent:true,opacity:.47,depthWrite:false}))
 wake.receiveShadow=wake.castShadow=false
 function frame(x,y,z,a=0,b=0,p=0){
   o.position.set(x,y,z);o.scale.set(1,1,1);o.rotation.set(p,a,b,'YXZ')
   o.updateMatrix();matrix.copy(o.matrix)
 }
 function put(m,x,y,z,w,b,d,c,a=0,roll=0,pitch=0){
   o.position.set(x,y,z);o.scale.set(w,b,d);o.rotation.set(pitch,a,roll,'YXZ')
   o.updateMatrix();m.setMatrixAt(m.count,o.matrix.premultiply(matrix));m.setColorAt(m.count++,color.set(c))
 }
 function span(m,x,y,z,x2,y2,z2,r,c){
   v.set(x2-x,y2-y,z2-z);o.scale.set(r,Math.max(.001,v.length()),r)
   o.position.set((x+x2)*.5,(y+y2)*.5,(z+z2)*.5)
   o.quaternion.setFromUnitVectors(up,v.normalize());o.updateMatrix()
   m.setMatrixAt(m.count,o.matrix.premultiply(matrix));m.setColorAt(m.count++,color.set(c))
 }
 // Raised quays and striped awnings leave a two-unit cart lane down the centre.
 markets.forEach(({x,z},i)=>{
   frame(x,0,z)
   for(let j=0;j<21;j++)put(land,0,1.23,5+j*.28,2.71,.17,.262,j%3?plank:0xd4945a)
   for(const k of [-1,1]){
     for(let j=0;j<5;j++){
       put(poles,k*1.32,.31,5+j*1.36,.24,2.93,.24,oak)
       put(poles,k*1.32,1.65,5+j*1.36,.27,.12,.27,cream)
     }
     put(land,k*.95,1.09,7.85,.22,.29,5.98,oak)
     for(let j=0;j<2;j++){
       const xp=k*2.87,zp=j?1.82:-1.85,y=h(x+xp,z+zp)
       frame(x+xp,y,z+zp)
       let tint=[paints[i],red,sea,gold][j+(k>0?2:0)]
       put(land,k*.12,.14,0,2.48,.48,2.85,oak)
       put(land,-k*.8,.56,0,.72,.94,2.74,plank)
       put(land,-k*.8,1.02,0,.88,.12,2.88,oak)
       for(const q of [-1,1]){
         for(const u of [-1,1])put(land,q*1.08,1.22,u*1.36,.094,2.56,.094,oak)
         put(land,0,2.33,q*1.36,2.36,.11,.13,oak)
         put(land,k*1.1,1.24,q*.67,.12,1.83,1.28,tint)
       }
       for(let a=-3;a<=3;a++){
         const c=a%2?cream:tint
         for(const q of [-1,1]){
           put(land,.73*q,2.62,a*.436,1.57,.088,.44,c,0,-q*.337)
           put(land,1.44*q,2.271,a*.436,.091,.27,.438,c)
         }
       }
       put(lamps,-k*1.05,2.03,1.31,.19,.34,.21,gold)
       frame(x,0,z)
     }
     for(let j=0;j<3;j++){
       const tx=k*(2.53+j*.84),tz=4.68
       put(land,tx,1.58,tz,.781,.752,.81,plank)
       for(let b of [-1,1])put(land,tx+b*.31,1.58,tz,.071,.81,.847,oak)
       put(land,tx,1.58,tz+.431,1.01,.076,.067,oak,0,.748)
       put(poles,tx,1.72,tz+1.053,.751,1.09,.751,oak)
       for(let b of [-1,1])put(poles,tx,1.72+b*.31,tz+1.053,.789,.095,.789,iron)
     }
   }
   // Beacon with chequered bands and a weather vane.
   const tx=x+5.4, tz=z+3.3
   frame(tx,h(tx,tz),tz)
   for(let j=0;j<6;j++)put(poles,0,.46+j*.925,0,2.18-j*.146,.97,2.18-j*.146,j%2?red:cream)
   put(poles,0,5.54,0,2.18,.25,2.18,iron)
   put(lamps,0,6.09,0,1.045,.92,1.045,gold)
   for(let k=0;k<8;k++)put(poles,.738*sin(k*pi/4),6.11,.738*cos(k*pi/4),.084,1.14,.084,iron)
   for(let k=0;k<4;k++)put(poles,0,6.68+k*.147,0,1.98-k*.432,.17,1.98-k*.432,iron)
   put(poles,0,7.42,0,.1,1.08,.1,oak);put(land,.41,7.75,0,.82,.42,.08,paints[i])
 })
 // A double-sided curved square sail with a wind-filled belly.
 const sailGeo=new T.PlaneGeometry(1,1,6,5),pos=sailGeo.attributes.position
 for(let i=0;i<pos.count;i++)pos.setZ(i,.21*(1-4*pos.getY(i)**2)*(1-pos.getX(i)**2))
 sailGeo.computeVertexNormals()
 const sails=batch(sailGeo,22,true,new T.MeshStandardMaterial({flatShading:true,side:T.DoubleSide}))
 function human(a,t,motion=0,gesture=0){
   frame(a.x,a.y,a.z,a.angle);matrix.scale(personScale)
   const phase=t*7+a.name.length,bob=motion*.034*Math.abs(sin(phase))+.008*sin(t*2.58+phase*.05)
   put(B,0,.915+bob,0,.511,.64,.356,a.coat)
   put(B,0,.711+bob,0,.534,.081,.37,oak)
   details(a,t,(...args)=>put(B,...args),bob)
   if(!a.inPOV){
   put(B,0,1.406+bob,.011,.372,.417,.365,a.skin)
   put(B,0,1.52+bob,-.08,.398,.247,.241,ink)
   const hat=a.kind==='Fisher'?plank:a.kind==='Merchant'?red:iron
   put(D,0,1.564+bob,0,a.kind==='Fisher'?.82:.512,.052,.49,hat)
   put(D,0,1.662+bob,0,.395,.158,.384,hat)
   }
   for(let k of [-1,1]){
    const stride=k*motion*sin(phase)*.285
    const foot=.108+.12*motion*Math.max(0,k*cos(phase))**2
    const dz=stride,dy=.65+bob-foot,len=Math.hypot(dz,dy)
    const bend=Math.sqrt(Math.max(.0002,.31**2-len*len*.25))/len
    const ky=foot+.5*dy+dz*bend,kz=.5*dz+dy*bend
    span(B,.109*k,.65+bob,0,.109*k,ky,kz,.178,iron)
    span(B,.109*k,ky,kz,.109*k,foot,dz,.154,iron)
    put(B,.109*k,foot,dz+.056,.191,.177,.293,oak)
    const y=.741+bob+gesture*(.25+.057*sin(t*3+k)),z=.09-stride+gesture*.34
    const elbow=.5*(1.17+bob+y)-.076,back=z*.5-.089
    span(B,.274*k,1.173+bob,0,.296*k,elbow,back,.152,a.coat)
    span(B,.296*k,elbow,back,.271*k,y,z,.124,a.skin)
    put(B,.296*k,elbow,back,.159,.091,.153,cream)
    put(B,.271*k,y,z,.158,.189,.161,a.skin)
   }
 }
 function goodsOnDisplay(m){
   for(const k of [-1,1])for(let j=0;j<2;j++){
    const x=m.x+k*2.87,z=m.z+(j?1.82:-1.85),g=k===-1?j:2-j
    frame(x,h(x,z),z)
    const count=Math.min(12,m.stock[goods[g]])
    for(let n=0;n<count;n++){
     const xx=-k*.8+(n%2-.5)*.33,zz=(Math.floor(n/2)-2.5)*.42
     if(!g)put(F,xx,1.17,zz,.18,.199,.403,n%2?0x87c9d6:0x6f8ca3)
     else if(g===1)put(F,xx,1.215,zz,.29,.324,.332,n%2?gold:0xef6934)
     else put(B,xx,1.18,zz,.29,.225,.386,[red,sea,cream][n%3])
    }
   }
 }
 function town(i,t,hour){
   let m=markets[i],open=hour>=5&&hour<=22
   goodsOnDisplay(m)
   for(let k=0;k<2;k++){
    const sign=k?1:-1,seller=crews[i][3+k],buyer=crews[i][5+k],q=visitorTime(clock,i,k)
    const lane=(Math.floor((clock+i*3+k*9)/22)+k)%2?1.82:-1.85
    const u=clamp(Math.min(q/6,(16-q)/6)),v=u*u*(3-2*u)
    seller.x=m.x+sign*3.03;seller.z=m.z+lane;seller.y=h(seller.x,seller.z)+.38;seller.angle=-sign*pi/2
    seller.activity=open?(q>=6&&q<10?'Selling at '+m.name:'Tending stall'):'Keeping watch'
    seller.energy=open?96-(hour-5)*2:97
    buyer.x=m.x+sign*(.53+.78*v);buyer.z=m.z-6.2+(lane+6.2)*v;buyer.y=h(buyer.x,buyer.z)
    buyer.angle=u===1?sign*pi/2:q<6?0:pi
    buyer.activity=!open?'Evening stroll':u===1?'Buying provisions':q<6?'Visiting market':'Walking home'
    buyer.energy=79+11*cos(q*pi/11)
    human(seller,t,0,u===1?.91:.23)
    human(buyer,t,u>0&&u<1?1:0,u===1?.71:0)
    if(q>=7&&q<16&&open)put(B,.31,.73,.31,.34,.32,.38,plank)
   }
 }
 function foam(t,width,length,strength){
  for(let k of [-1,1])for(let i=0;i<10;i++){
    const f=(i/10+t*.47)%1
    put(wake,k*(width*.42+f*length*.26),.038,-length*(.13+f*.87),.12*(1-f)*strength,.017,.44+width*.061,0xb7f3ec,-k*.34)
  }
 }
 function hull(t,tint,big){
  const width=big?3.61:1.78,length=big?8.6:3.84,height=big?1.19:.48
  for(let j=-6;j<=6;j++){
    const u=j/6,z=u*length*.452,w=width*(1-.755*Math.abs(u)**(j>0?2:3)),y=height*.22*u*u
    put(B,0,y+height*.33,z,w,height*1.32,length*.082,j%2?oak:0x754533)
    put(B,0,y+height,z,w,.083,length*.082,plank)
    for(let k of [-1,1]){
     put(B,k*w*.49,y+height+.09,z,.109,.19,length*.082,tint)
     if(big&&j%2===0)put(B,k*w*.509,y+.72,z,.085,.261,.309,iron)
    }
  }
 }
 function sailing(i,t,weather){
  const voyage=clock+voyageOffset,j=Math.floor(voyage/leg),q=voyage%leg,from=port(i,j),to=port(i,j+1),a=markets[from],b=markets[to]
  const {x,z,angle,speed}=fleet[i]
  const swell=water(x,z),rough=danger(x,z),y=swell+.083*sin(t*1.36+i),roll=.029*cos(t+i)*(1+rough*2+(weather?.54:0))
  frame(x,water(x,z),z,angle)
  if(speed>.01)foam(t,3.61,8.6,speed)
  frame(x,y,z,angle,roll,.019*sin(t))
  hull(t,paints[i],true)
  // Two rigged masts, four canvas sails, shrouds and a signal flag.
  for(const k of [-1,1]){
    const z0=k*1.76,top=k<0?9.4:7.81
    put(D,0,(top+1)/2,z0,.179,top-1,.179,oak)
    for(let side of [-1,1])span(B,side*1.59,1.31,z0,0,top-.96,z0,.038,ink)
    const fill=.87+.13*sin(t*2.4+i)
    for(let u=0;u<2;u++){
      const w=u?3.19:4.79,ceiling=top-.61-u*2.12,yard=u?top-.52:top-2.69
      const height=(u?1.86:top-5.01)*(.1+.9*clamp(Math.min(q-4,leg-q)/4))
      put(B,0,yard,z0,w+.29,.088,.103,oak)
      put(sails,0,yard-height*.5,z0+.078,w,height,2.67*fill,u?paints[i]:cream)
    }
    put(B,.67,top-.11,z0,1.37,.432,.09,paints[i],0,.064*sin(t*3))
  }
  put(B,0,1.85,-2.94,1.95,1.06,1.22,oak)
  put(B,0,2.449,-2.94,2.15,.18,1.32,paints[i])
  for(let k=-1;k<=1;k++)put(B,k*.547,1.93,-3.571,.342,.39,.05,gold)
  for(let n=0;n<cargo[i].amount;n++){
    put(B,(n%2?1:-1)*1.07,1.48+.52*Math.floor(n/6),(.5*(Math.floor(n/2)%3)-.49),.61,.51,.475,plank)
  }
  const sailor=crews[i][0]
  sailor.x=x-.62*sin(angle);sailor.z=z-.62*cos(angle);sailor.y=y+1.27;sailor.angle=angle
  sailor.activity=q<9?'Loading at '+a.name:'Shipping '+cargo[i].good+' to '+b.name
  sailor.energy=97-q*.19
  human(sailor,t,0,.63)
 }
 function fishing(i,k,t,weather){
  const m=markets[i],q=fishTime(clock,i,k),aboard=baskets[2*i+k]
  const a=crews[i][k+1],{x,z,angle,u:f}=skiff(m,i,k,q,fleet),y=water(x,z)+.053*sin(t*2.32+i+k)
  const idle=q>=10&&q<=30
  const bob=sin(t*2+i)*.037,tilt=(weather?.071:.043)+danger(x,z)*.08
  frame(x,water(x,z),z,angle)
  if(f>0&&f<1)foam(t,1.78,3.84,.7)
  frame(x,y,z,angle,bob,tilt*sin(t*1.2+k))
  hull(t,paints[i],false)
  for(const j of [-1,1]){
    put(B,0,.69,j*.83,1.24,.094,.25,oak)
    // Oars sweep while travelling. A net basket hangs astern.
    put(B,j*1.133,.71,0,1.81,.067,.089,plank,j*(idle?.2:.51*sin(t*3)),j*(-.41+.14*cos(t*3)))
  }
  put(D,0,.956,-.94,.56,.52,.56,oak)
  for(let n=0;n<6;n++)put(D,0,.74+n*.086,-.94,.579,.029,.579,cream)
  if(q>=29&&q<43)for(let n=0;n<aboard;n++)put(F,.11*(n-2),1.23,-.97,.16,.162,.35,0x76bed2,n*.64)
  if(idle){
    const tipY=2.81+.26*sin(t*1.9),tipZ=2.77+.14*cos(t*1.9)
    span(B,.27,1.41,.33,.29,tipY,tipZ,.052,plank)
    span(B,.29,tipY,tipZ,.35,.077,3.26,.022,cream)
    put(F,.35,.102,3.26,.189,.263,.189,red)
    for(let n=0;n<6;n++){
      span(B,-.84,.66,.74-n*.23,-1.91,-.041,.4-n*.13,.028,cream)
      span(B,-.84-n*.168,.66-n*.112,.74-n*.048,-.84-n*.168,.66-n*.112,-.41+n*.009,.026,cream)
    }
  }
  a.x=x;a.y=y+.519;a.z=z;a.angle=angle;a.energy=93-q*.53
  a.activity=idle?'Casting nets':q<10?'Rowing out':q>=43?'Moored at '+m.name:aboard?'Bringing '+aboard+' fish ashore':'Returning empty-handed'
  human(a,t,0,idle?1:.33+.29*sin(3*t))
 }
 function update(t,dt,hour=12,weather=0,seaState=null){ocean=seaState
   const next=clock+Math.max(0,dt)
   for(let j=Math.floor(clock)+1;j<=Math.floor(next);j++)transact(j,(hour-(next-j)*HOURS_PER_SECOND+24000)%24,weather)
   clock=next;fleet=plot(clock+voyageOffset)
   lamps.material.emissiveIntensity=.21+1.61*clamp(.5+cos(hour*pi/12)*1.8)
   const draws=[B,D,F,sails,wake]
   for(const m of draws)m.count=0
   for(let i=0;i<3;i++){
     town(i,t,hour);sailing(i,t,weather);fishing(i,0,t,weather);fishing(i,1,t,weather)
   }
   for(const m of draws){
     m.instanceMatrix.needsUpdate=true
     if(m.instanceColor)m.instanceColor.needsUpdate=true
   }
 }
 function getState(){return {clock,voyageOffset,baskets:[...baskets],markets:markets.map(m=>({...m,stock:{...m.stock}})),cargo:cargo.map(c=>({...c}))}}
 function loadState(v){
   if(!v||!Number.isFinite(v.clock)||v.clock<0||v.markets?.length!==3||v.cargo?.length!==3)return
   clock=v.clock
   // Convert pre-voyage saves without changing the market / fishing clock.
   // Preserve the leg index and whether the ship loaded cargo at second 8.
   const old=Math.floor(clock),phase=old%90
   voyageOffset=Number.isInteger(v.voyageOffset)?v.voyageOffset:Math.floor(old/90)*leg+(phase<9?phase:9+Math.floor((phase-9)*(leg-9)/81))-old
   for(let n=0;n<6;n++)baskets[n]=clamp(v.baskets?.[n]||0,0,2)
   markets.forEach((m,i)=>{
    const {stock,...rest}=v.markets[i];Object.assign(m,rest);Object.assign(m.stock,stock);Object.assign(cargo[i],v.cargo[i])
   })
   update(clock,0)
 }
 update(0,0)
 return {actors,markets,update,getState,loadState}
}


