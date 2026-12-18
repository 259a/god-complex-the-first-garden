import {meal} from './domestic.js'
import {personality,choose,memory as packMind,memoryOfKin} from './minds.js'
import {LOOP,POLE,xyz,distance,wrap} from './geography.js'
import {DAY,localHour} from './calendar.js'
import {random,clamp} from './world.mjs'
const W=192,H=W/2,S=LOOP/W,step=30
const pos=i=>[(i%W+.5)*S-LOOP/2,((i/W|0)+.5)*S-POLE]
const adjacent=i=>[(i%W===0?i+W:i)-1,(i%W===W-1?i-W:i)+1,i-W,i+W].filter(i=>i>=0&&i<W*H)
export const resources=['grain','fish','timber']
const title=(n,r)=>{let pick=a=>a.split(' ')[Math.floor(r()*a.split(' ').length)]
return pick('Orin Vale Glen Cedar North Osprey Moss East Briar Alder Bracken Sun Mist Fern Rose Ember Ash Raven Frost Red Stone Sage High Salt Silver Snow Cloud Drift Hawthorn Lark West Amber Birch Willow Gold Rain Fox Pine Bell Reed Thorn Gray Swan Kestrel Blue')+pick('wick mere by marsh ton haven dale crest bay fall wood bridge cliff ford brook vale view peak heath hill shore watch field bend ridge gate wall burn hollow stead point well run bank rest')}
// Identify connected land masses on a spherical atlas with a wrapped date line.
export function society(geo,restore=null,startTime=0){
 const rand=random(geo.seed^7721),land=new Int8Array(W*H),cities=[],routes=[],realms=[],events=[],used=new Set(),buckets=new Map()
 let tick=0,clock=0,delivered=0,epoch=Number.isFinite(startTime)?startTime:0
 for(let i=0;i<land.length;i++)land[i]=+(geo.continent(...xyz(...pos(i)))>.006)
 const landmasses=[]
 for(let i=0;i<land.length;i++)if(land[i]===1){
 let cells=[i],coast=[];land[i]=2
 for(let k=0;k<cells.length;k++){
 let a=cells[k],neighbors=adjacent(a)
 if(neighbors.some(j=>!land[j]))coast.push(a)
 for(let j of neighbors)if(land[j]===1){land[j]=2;cells.push(j)}
 }
 if(coast.length)landmasses.push({cells,coast})
 }
 landmasses.sort((a,b)=>b.cells.length-a.cells.length)
 function connect(a,b,type,waypoints=[]){
 let d=distance(a.x,a.z,b.x,b.z),id=routes.length
 let duration=type==='ship'?Math.round(360+Math.sqrt(d)*.72):90+Math.round(d/3)
 let route={id,from:a.id,to:b.id,type,waypoints,duration,age:Math.floor(rand()*duration),cargo:0,resource:'grain',trips:0}
 routes.push(route);a.links.push(id);b.links.push(id)
 }
 function name(){
 let text
 do{text=title(cities.length,rand)}while(used.has(text)&&used.size<1400)
 used.add(text);return text}
 let baseHeight=geo.height
 function createTown(x,z,region,rank,cell){
 let id=cities.length,pop=Math.floor(rank===0?2700+rand()*3970:rank===1?730+rand()*890:140+rand()*310)
 let c={id,region,seed:rand()*4294967295>>>0,name:name(),x,z,cell,pop,biome:geo.climate(x,z),port:rank===0,rank,links:[],coins:Math.round(pop*.67+160),goods:{grain:80,fish:64,timber:65},wild:Math.floor(34+rand()*90),habitat:Math.floor(91+rand()*105),mood:70,project:0,festival:0,births:0,arrivals:0}
 c.goods[resources[(rank+1)%3]]+=130
 cities.push(c)
 for(let u=Math.floor((x-440)/512);u<=Math.floor((x+440)/512);u++)for(let v=Math.floor((z-440)/512);v<=Math.floor((z+440)/512);v++){
 let key=u*32768+v
 if(!buckets.has(key))buckets.set(key,[])
 buckets.get(key).push(c)}
 return c}
 for(let mass of landmasses){
 let region=realms.length,realm={id:region,name:name(),ports:[],towns:[],cells:mass.cells.length}
 realms.push(realm)
 let count=Math.max(1,Math.ceil(mass.cells.length/138)),list=mass.coast
 let heads=[]
 for(let k=0;k<count;k++){
 let cell=list[Math.floor((k+.4)*list.length/count)]
 let [x,z]=pos(cell),seaCell=adjacent(cell).find(i=>!land[i])
 let [X,Z]=pos(seaCell)
 let dx=wrap(X-x),dz=Z-z,lo=0,hi=1
 for(let j=0;j<18;j++){let f=(lo+hi)/2;if((geo.portHeight||baseHeight)(wrap(x+dx*f),z+dz*f)>0)lo=f;else hi=f}
 let px=wrap(x+dx*lo),pz=z+dz*lo
 if(Math.abs(px)>LOOP/2-750||Math.abs(pz)>POLE-750||Math.hypot(px,pz)<4400){px=x;pz=z}
 if(Math.abs(px)<3000&&Math.abs(pz)<3000)px+=5400
 let capital=createTown(px,pz,region,0,seaCell)
 realm.ports.push(capital.id);heads.push(capital)
 for(let j=0;j<3;j++){
 let town=j===0?capital:createTown(px-(j===1?237:444),pz+(j===1?92:-22),region,j,seaCell)
 realm.towns.push(town.id)
 if(j)connect(cities[town.id-1],town,'road')
 }}
 }
 // Multi-source flood through ocean cells yields shipping lanes between neighboring ports.
 const src=new Int32Array(W*H).fill(-1),prev=new Int32Array(W*H).fill(-1),queue=[],links=new Set()
 function seaLink(a,b,points){
 if(a===b)return
 let key=Math.min(a,b)+'/'+Math.max(a,b)
 if(links.has(key))return
 links.add(key);connect(cities[a],cities[b],'ship',points)}
 for(let c of cities)if(c.port){if(src[c.cell]>=0)seaLink(c.id,src[c.cell],[pos(c.cell)])
 else{src[c.cell]=c.id;queue.push(c.cell)}}
 function trace(i){let arr=[];while(i!==-1){arr.push(pos(i));i=prev[i]}return arr}
 for(let k=0;k<queue.length;k++){
 let i=queue[k]
 for(let j of adjacent(i))if(!land[j]){
 if(src[j]===-1){src[j]=src[i];prev[j]=i;queue.push(j)}
 else if(src[j]!==src[i]&&!links.has(Math.min(src[j],src[i])+'/'+Math.max(src[j],src[i])))seaLink(src[i],src[j],[...trace(i).reverse(),...trace(j)])}}
 // Landlocked seas connect to the closest trading post via an overland relay.
 const parent=cities.map(c=>c.id)
 function find(x){while(parent[x]!==x)x=parent[x];return x}
 function join(a,b){parent[find(a)]=find(b)}
 for(let r of routes)join(r.from,r.to)
 let ports=cities.filter(c=>c.port)
 for(let c of ports)if(find(c.id)!==find(0)){
 let other=ports.filter(q=>find(q.id)===find(0)).sort((a,b)=>distance(c.x,c.z,a.x,a.z)-distance(c.x,c.z,b.x,b.z))[0]
 connect(c,other,'relay');join(c.id,other.id)}
 // Index the local plateau and the road surface with constant-time tile lookup.
 function nearby(x,z){return buckets.get(Math.floor(x/512)*32768+Math.floor(z/512))}
 function zone(x,z){
 let list=nearby(x,z);if(!list)return null
 for(let c of list){
 let dx=x-c.x,dz=z-c.z,d=Math.hypot(dx,dz)
 if(d<=59)return {c,dx,dz,d}
 }
 let nearest=null
 for(let c of list){
 let dx=x-c.x,dz=z-c.z,d=Math.hypot(dx,dz)
 if(dx<0&&c.rank<2){
 let q=cities[c.id+1],u=q.x-c.x,v=q.z-c.z,f=clamp((dx*u+dz*v)/(u*u+v*v)),gap=Math.hypot(dx-u*f,dz-v*f)
 if(gap<16)d=Math.min(d,51+Math.max(0,gap-6)*3.4)}
 if(d<85&&(!nearest||nearest.d>d))nearest={c,dx,dz,d}
 }
 return nearest}
 function height(x,z){
 let base=baseHeight(x,z),list=nearby(x,z)
 if(!list)return base
 let v=zone(x,z)
 let blend=0,target=3.2
 if(v)blend=clamp((85-v.d)/26)
 for(let c of list)if(c.port){
 let u=x-c.x,w=Math.abs(z-c.z)
 if(u>53&&u<196&&w<110){
 let sea=clamp((u-57)/10)*clamp((196-u)/46)*clamp((34+u*.38-w)/18)
 if(sea>0)return (base*(1-blend)+target*blend)*(1-sea)-sea*8}}
 return base+(target-base)*blend}
 geo.height=height;geo.zone=zone;geo.nearby=nearby
 function event(msg){events.unshift({tick,msg});events.length=Math.min(15,events.length)}
 const seasons=['Spring','Summer','Autumn','Winter']
 const seasonIndex=()=>((Math.floor((epoch+tick*step)/DAY)%4)+4)%4
 const jobs=['Baker','Weaver','Courier','Mason','Merchant','Carpenter','Florist','Guard','Potter','Fiddler','Herbalist','Dockhand']
 const work=['Selling bread','Trading linen','Delivering mail','Repairing masonry','Haggling over prices','Carving a beam','Arranging flowers','Guarding the square','Packing pottery','Playing a tune','Sorting herbs','Checking the quay']
 const starts=[4,7,6,7,8,7,6,19,8,13,6,5],hours=[10,10,12,10,11,10,9,11,10,10,10,11]
 const first='Nia Toren Ivo Aria Miro Tessa Nell Kai Essi Jori Remi Una Luka Freya Rowan Otto Anya Elias Sage Milo Ada'.split(' ')
 const last='Voss Meyer Brill Glen Wolff Thorn Novak Olsen Roux Leif Marsh Moss Shaw Winter Linn Gale Alder Wren'.split(' ')
 function localTime(c){return (localHour(epoch+tick*step)+c.x*24/LOOP+24)%24}
 function initCity(c){
   // This stream must not change the seed used for the route graph.
   const rng=random(c.seed^0x3c9ad7),start=Math.floor(rng()*first.length),surname=Math.floor(rng()*last.length)
   c.hour=localTime(c)
   c.households=jobs.map((job,i)=>({
     id:c.id*12+i,name:first[(start+i)%first.length]+' '+last[(surname+i*7)%last.length],
     job:i===11&&!c.port?'Forester':job,shift:starts[i]+Math.floor(rng()*6)/5,
     energy:68+Math.floor(rng()*32),food:58+Math.floor(rng()*40),coins:9+Math.floor(rng()*14),
     income:0,produced:0,working:false,sleeping:false,activity:'At home'
   }))
   let predators=Math.max(2,Math.floor(c.wild/15))
   c.ecology={prey:c.wild-predators,predators,forage:64+Math.floor(rng()*31),kills:0,incoming:0,outgoing:0}
   c.populationLimit??=c.pop*2
 }
 const traits=['Generous','Thrifty','Ambitious','Sociable','Resourceful','Cautious']
 const roles=['Child','Apprentice','Spouse','Elder']
 const choices=['Save for winter','Share provisions','Visit the herbalist','Repair the well','Invest in a workshop','Host a supper','Start a family','Rest and recover','Take an extra shift','Seek water','Train an apprentice','Reconcile','Stock the pantry','Care for a relative','Visit a neighbour']
 const stories=[
   'Opened the family stall','Gave food to a neighbour','A neighbour shared a meal','Paid for treatment',
   'Repaired the communal well','Opened a workshop','Hosted a neighbourhood supper','Ran short of food',
   'Went thirsty during a shortage','Fell out with a neighbour','Made peace with a neighbour','Worked an extra shift',
   'Married ','Welcomed a child named ','Began training ','A new household was founded by ',
   'Inherited the family trade from ','Retired from the family home: ','Received a festival invitation','Recovered after an illness',
   'Missed a shift due to illness','Received a supper invitation','Celebrated a birthday','Bought supplies for the family','Closed an unprofitable workshop','Took leave after a difficult shift','Outbid a rival for a workshop lease','Lost a workshop bid to a rival','Taught a craft to ','Spent the afternoon with ','Visited ','Received a visit from '
 ]
 const yearTicks=Math.round(4*DAY/step)
 function newName(a,offset){
   const start=(a.id*13+offset+tick*7)%first.length
   for(let n=0;n<first.length;n++){
     const name=first[(start+n)%first.length]+' '+a.surname
     if(name!==a.name&&!a.kin.some(k=>k.name===name))return name
   }
 }
 function remember(a,code,person=''){
   const part=person?first.indexOf(person.split(' ')[0])+1:0
   const key=part*32+code
   if(a.history[0]===key)return
   a.history.unshift(key);a.memories.unshift(stories[code]+(part?first[part-1]:''))
   if(a.history.length>4){a.history.pop();a.memories.pop()}
 }
 function addKin(a,role,age,name=newName(a,role*31+a.kin.length)){
   a.kin.push({name,role:roles[role],age,...memoryOfKin(a,age,role,name)})
   a.familySize=a.kin.length+1
   return name
 }
 function people(c){
   const r=random(c.seed^0x71314ac9),order=jobs.map((_,i)=>i)
   c.water=45+Math.floor(50*r())
   for(let i=11;i>0;i--){
     const n=Math.floor((i+1)*r());[order[i],order[n]]=[order[n],order[i]]
   }
   for(let j=0;j<12;j++){
     const a=c.households[order[j]]
     a.surname=a.name.split(' ')[1];a.kin=[];a.familySize=1
     a.health=72+Math.floor(29*r());a.thirst=7+Math.floor(41*r())
     a.happiness=53+Math.floor(36*r());a.age=20+Math.floor(43*r())
     a.friend=order[j^1];a.bond=j%2?c.households[a.friend].bond:Math.floor(105*r())-36
     a.trait=traits[(j+c.seed)%traits.length];a.enterprise=false;a.generation=1
     a.decision=choices[0];a.history=[];a.memories=[];a.steady=0
     a.birthday=Math.floor(r()*yearTicks)
     remember(a,0)
     if(a.age>24&&r()<.63){
       const spouse=addKin(a,2,a.age+Math.floor(7*r())-3)
       remember(a,12,spouse)
       if(a.age>=28&&r()<.76){
         const age=Math.floor(r()*Math.min(22,a.age-20))
         const child=addKin(a,age>=18?1:0,age)
         remember(a,age>=18?14:13,child)
       }
     }
   }
 }
 function anniversary(c,a){
   if(a.enterprise){
     // Renew the workshop lease only with a solvent family and a timber supply.
     if(a.coins>=8&&c.goods.timber>=2&&a.health>=40){a.coins-=8;c.coins+=8;c.goods.timber-=2}
     else{a.enterprise=false;remember(a,24)}
   }
   a.age++
   remember(a,22)
   for(let k=a.kin.length-1;k>=0;k--){
     const p=a.kin[k]
     p.age++
     if(p.role==='Child'&&p.age>=18){
       p.role='Apprentice';a.decision=choices[10];a.intentIndex=10;a.mind.intent=a.decision;a.mind.focus='Apprenticeship';a.mind.confidence=1;remember(a,14,p.name)
     }else if(p.role==='Apprentice'&&p.age>=24&&a.age<72){
       a.kin.splice(k,1);remember(a,15,p.name)
       const stake=Math.min(5,a.coins);a.coins-=stake;c.coins+=stake
     }else if((p.role==='Elder'||p.role==='Spouse')&&p.age>=85){
       a.kin.splice(k,1);remember(a,17,p.name)
     }
   }
   if(a.age>=72){
     const previous=a.name,child=a.kin.findIndex(k=>k.role==='Apprentice')
     const heir=child<0?{name:newName(a,89),age:21}:a.kin.splice(child,1)[0]
     for(const p of a.kin)if(p.role==='Spouse')p.role='Elder'
     if(a.kin.length<5)addKin(a,3,a.age,previous)
     a.name=heir.name;a.age=heir.age;a.generation++;a.steady=0
     a.energy=90;a.health=87;a.trait=traits[(a.id+a.generation)%traits.length]
     remember(a,16,previous)
     a.intentIndex=0;a.decision=choices[0];personality(a,c.seed)
   }
   a.familySize=1+a.kin.length
 }
 function relate(a,b,change){
   a.bond=b.bond=clamp(a.bond+change,-100,100)
 }
 function decide(c,a,i){
   const b=c.households[a.friend],healthy=a.health>=65&&a.thirst<65&&a.food>=31&&a.happiness>=55
   a.steady=healthy?Math.min(12,a.steady+1):0
   const generous=a.trait==='Generous',social=a.trait==='Sociable',ambitious=a.trait==='Ambitious'
   const festival=tick<c.festival
   let spouse=false,baby=false,student=null,relative=null
   for(const p of a.kin){
     if(p.role==='Spouse')spouse=true
     if(p.role==='Child'&&p.age<2)baby=true
     if((p.role==='Apprentice'||p.role==='Child'&&p.age>=10)&&p.skill<7&&(!student||p.skill<student.skill))student=p
     if(!relative||p.bond<relative.bond)relative=p
   }
   // Availability gates describe what the family can afford or physically do.
   // The neural policy ranks every available action, including saving and rest.
   let options=1|(1<<7)
   if(a.health<55&&a.coins>=2&&c.goods.grain>0)options|=1<<2
   if(c.water<14&&a.coins>=2&&c.goods.timber>=2)options|=1<<3
   if(a.thirst>=74)options|=1<<9
   if(a.food<17&&b.food<20)options|=1<<12
   if(b.food<27&&a.food>=54&&(generous||a.bond>=15))options|=1<<1
   if(!spouse?a.steady>=(social?4:7)&&(a.bond>=0||festival)&&a.age>=22&&a.age<58&&a.coins>=15&&a.kin.length<5:
     a.steady>=10&&a.age<=44&&a.coins>=16&&a.kin.length<4&&c.pop<c.populationLimit&&!baby)options|=1<<6
   if(!a.enterprise&&i!==7&&a.steady>=5&&a.coins>=(ambitious?21:35)&&c.goods.timber>=3&&c.households.filter(p=>p.enterprise).length<6-c.rank)options|=1<<4
   if(a.bond<0&&a.coins>=4&&(social||festival||a.mind.trust>=36))options|=1<<11
   if(a.food>=62&&a.coins>8&&(social||generous||festival))options|=1<<5
   if(a.energy>51&&a.food>41&&a.thirst<55&&c.coins>2&&(a.coins<8||ambitious))options|=1<<8
   if(student&&a.energy>=31&&a.food>=30)options|=1<<10
   if(relative&&relative.bond<94&&a.food>=34&&a.energy>=23)options|=1<<13
   if(!b.sleeping&&a.energy>=31&&a.food>=20&&a.bond>=-35)options|=1<<14
   const action=choose(a,b,c,options,festival)
   a.decision=a.mind.intent=choices[action]
   switch(action){
     case 1:
       a.food-=22;b.food+=22;relate(a,b,9);remember(a,1);remember(b,2);break
     case 2:
       a.coins-=2;c.coins+=2;c.goods.grain--;a.health=Math.min(100,a.health+17);remember(a,3);break
     case 3:
       a.coins-=2;c.coins+=2;c.goods.timber-=2;c.water+=19
       a.happiness=Math.min(100,a.happiness+4);remember(a,4);break
     case 4:
       a.coins-=12;c.coins+=12;c.goods.timber-=3;a.enterprise=true;remember(a,5)
       if(!b.enterprise&&b.bond<0&&b.coins>=21){
         relate(a,b,-7);remember(a,26);remember(b,27)
         b.happiness=Math.max(0,b.happiness-5)
       }
       break
     case 5:
       a.food-=10;b.food=Math.min(100,b.food+7)
       a.coins--;c.coins++;relate(a,b,3)
       a.happiness=Math.min(100,a.happiness+6);b.happiness=Math.min(100,b.happiness+4)
       remember(a,6);remember(b,festival?18:21);break
     case 6:
       if(!spouse){
         a.coins-=6;c.coins+=6;remember(a,12,addKin(a,2,a.age-1))
         a.happiness=Math.min(100,a.happiness+12)
       }else{
         remember(a,13,addKin(a,0,0));a.coins-=4;c.coins+=4;c.pop++;c.births++
       }
       a.steady=0;break
     case 7:
       if(a.energy<56&&!a.working)a.energy=Math.min(100,a.energy+3)
       break
     case 8:{
       a.energy-=9;a.coins++;c.coins--;a.income++
       const item=i===11&&c.port?'fish':i===5||i===11?'timber':'grain'
       c.goods[item]++;a.produced++;remember(a,11);break
     }
     case 9:
       if(c.water<1&&a.energy>18){a.energy-=9;a.thirst-=24}
       break
     case 10:
       a.energy-=3;student.skill++;student.bond=Math.min(100,student.bond+4)
       a.happiness=Math.min(100,a.happiness+2);remember(a,28,student.name);break
     case 11:
       a.coins-=2;c.coins+=2;relate(a,b,14);remember(a,10);remember(b,10);break
     case 12:
       relate(a,b,-9);remember(a,9);remember(b,9);break
     case 13:
       a.energy-=2;a.food-=3;relative.bond=Math.min(100,relative.bond+7)
       a.happiness=Math.min(100,a.happiness+4)
       if(relative.role==='Spouse'||relative.role==='Elder')a.health=Math.min(100,a.health+2)
       remember(a,29,relative.name);break
     case 14:
       a.energy-=2;relate(a,b,4)
       a.happiness=Math.min(100,a.happiness+3);b.happiness=Math.min(100,b.happiness+3)
       remember(a,30,b.name);remember(b,31,a.name);break
   }
 }
 function needs(c,a,i,season){
   if((tick+a.birthday)%yearTicks===0)anniversary(c,a)
   const hot=season===1||c.biome==='arid'
   a.thirst=Math.min(100,a.thirst+(a.sleeping?tick%2:1+Number(hot&&a.working)))
   if(a.thirst>=53&&c.water>=1){c.water--;a.thirst-=42}
   if(a.familySize>1&&(tick+a.id)%8<a.familySize-1)a.food=Math.max(0,a.food-1)
   const previous=a.health
   const sick=a.thirst>78||a.food<10
   if(sick){
     a.health=Math.max(1,a.health-2)
     if(a.thirst===79||a.thirst===80)remember(a,8)
     if(a.food===9||a.food===8)remember(a,7)
   }else if(a.working&&a.energy<49&&(tick+a.id)%5===0){
     a.health=Math.max(1,a.health-(a.age>55?3:2))
     if(a.health<60)remember(a,25)
   }else if(tick%6===0&&!a.working){
     a.health=Math.min(100,a.health+(a.sleeping?2:1))
   }
   if(a.health<38&&previous>=38)remember(a,20)
   if(a.health>=65&&previous<65)remember(a,19)
   if((tick+a.id)%6===0){
     const target=clamp(24+.24*c.mood+.28*a.health+.14*a.bond+Math.min(11,a.coins)+
       (tick<c.festival?16:0)+(a.familySize>1?4:0)-(sick?48:0)-(a.energy<18?12:0),0,100)
     a.happiness+=clamp(Math.round(target)-a.happiness,-4,3)
   }
   if((tick+a.id)%24===0&&!a.sleeping)decide(c,a,i)
 }
 function routine(c,i,a){
   const offset=(c.hour+24-a.shift)%24
   a.sleeping=offset>=16
   const service=meal(c.hour,i)
   a.working=!service&&offset<hours[i]&&a.energy>=14&&a.food>=8&&a.health>=38&&a.thirst<78&&a.happiness>=16
   if(service)a.sleeping=false
   a.activity=service?(service==='cook'?'Cooking a meal':'Eating with family'):a.sleeping?'Sleeping':a.health<38?'Recovering at home':a.thirst>=78?'Looking for water':a.happiness<16?'Taking time off':a.food<8?'Looking for food':a.working?(i===11&&!c.port?'Counting logs':work[i]):a.energy<14?'Resting at home':tick<c.festival?'At the festival':'At home'
 }
 function families(c,season){
   c.hour=localTime(c)
   let g=c.goods,workers=0,hungry=0
   const rain=c.biome==='arid'||season===1?4:season===3?3:2
   c.water=Math.min(100,c.water+Number((tick+c.id)%rain===0)+Number(c.project===2&&tick%5===0))
   for(let i=0;i<12;i++){
     const a=c.households[i]
     // Buy from the actual granary or fish market. A shortage affects the next shift.
     if(a.food<=39||meal(c.hour,i)==='cook'&&a.food<=45){
       const food=g.grain>=g.fish?'grain':'fish'
       if(g[food]>0&&(a.coins>0||a.food<12)){
         g[food]--;a.food+=54
         if(a.coins>0){a.coins--;c.coins++}
       }
     }
     routine(c,i,a)
     needs(c,a,i,season)
     if(meal(c.hour,i)==='eat'&&a.food>5){a.energy=Math.min(100,a.energy+1);a.happiness=Math.min(100,a.happiness+1)}
     routine(c,i,a)
     a.energy=clamp(a.energy+(a.sleeping?2:a.working?-1:tick%2),0,100)
     a.food=Math.max(0,a.food-(a.sleeping?tick%2:1))
     if(a.food<15)hungry++
     if(a.energy<=14||a.food<=8)routine(c,i,a)
     if(!a.working)continue
     workers+=(a.health>=70&&a.happiness>=65?1:.68)+(a.enterprise?.24:0)
     if((tick+a.id)%6!==0)continue
     // Wages are paid by the town. Short treasuries cannot mint private savings.
     const bonus=Number(a.enterprise)+Number(a.kin.some(p=>p.role==='Apprentice'))+Number(a.kin.some(p=>p.role==='Apprentice'&&p.skill>=4&&p.bond>=55))
     const wage=Math.min(c.coins,1+Number(c.project===1||tick<c.festival)+Number(bonus>0))
     a.coins+=wage;a.income+=wage;c.coins-=wage
     if(i===0||i===6||i===10){
       const batch=(season===3?1:2)+bonus
       g.grain+=batch;a.produced+=batch
     }else if(i===11){
       const batch=(c.port?4:c.project===2?1:3)+bonus
       g[c.port?'fish':'timber']+=batch;a.produced+=batch
     }else{
       // Service trades turn local products into market income.
       const material=i===3||i===5||i===8
       if(!material||g.timber>0){
         if(material)g.timber--
         c.coins+=(material?3:1)+bonus;a.produced+=1+bonus
         if(i===9)c.mood=Math.min(100,c.mood+.22)
       }
     }
   }
   // A gift may have changed a neighbour who already took their turn.
   for(let i=0;i<12;i++)routine(c,i,c.households[i])
   return {workers,hungry}
 }
 function fauna(c,season){
   const e=c.ecology,g=c.goods
   const cap=Math.max(24,c.habitat+(c.project===2?40:0)-Math.floor(g.timber/18))
   const harsh=c.biome==='polar'||c.biome==='arid'
   const growth=[4,3,2,1][season]+(c.project===2?1:0)-(harsh&&tick%3===0?1:0)
   const eaten=Math.min(e.forage,Math.floor((e.prey*2+(tick*17+c.id)%cap)/cap))
   e.forage=clamp(e.forage+growth-eaten,0,100)
   const phase=tick+c.id
   // Stagger litters and hunts to spread pressure over the season.
   if(e.prey>3&&phase%Math.max(3,Math.floor(48/e.predators))===0){
     e.prey--;e.kills++
   }
   if(e.forage>25&&e.prey<cap&&phase%[2,3,4,10][season]===0)e.prey++
   if((e.forage<8||e.prey>cap)&&phase%4===0&&e.prey>3)e.prey--
   if(phase%19===0){
     const supported=clamp(Math.floor(e.prey/13),1,20)
     e.predators+=Math.sign(supported-e.predators)
   }
   c.wild=e.prey+e.predators
 }
 function migrate(c,season){
   // Land mammals use contiguous roads, never overseas cargo lanes.
   const e=c.ecology
   let best=0,dest
   for(let id of c.links){
     const r=routes[id];if(r.type!=='road')continue
     const d=cities[r.from===c.id?r.to:r.from]
     const score=d.ecology.forage-e.forage+40*(e.prey/c.habitat-d.ecology.prey/d.habitat)+(d.project===2?9:0)
     if(score>best){dest=d;best=score}
   }
   if(dest&&best>(season===3?4:10)&&e.prey>8&&dest.ecology.prey<dest.habitat+35){
     const count=season===3?3:2
     e.prey-=count;e.outgoing+=count;c.wild-=count
     dest.ecology.prey+=count;dest.ecology.incoming+=count;dest.wild+=count
   }
 }
 function advance(){
   tick++
   const season=seasonIndex()
   for(const c of cities){
     const g=c.goods,{workers,hungry}=families(c,season)
     const need=1+Math.floor(c.pop/1800),harvest=[1.1,1,1.18,.56][season]
     let productivity=(.29+workers*.093)*(c.project===1?1.5:1)
     for(let j=0;j<3;j++){
       const item=resources[j]
       let yieldRate=j===(c.rank+1)%3?9:1
       if(j===0)yieldRate*=harvest
       if(j===1&&!c.port)yieldRate=0
       if(j===2&&c.project===2)yieldRate*=.5
       let amount=Math.floor(yieldRate*productivity+((tick*c.seed)%17)/17)
       g[item]=clamp(g[item]+amount-(j===2?+(tick%3===0):need),0,500)
     }
     const plenty=g.grain+g.fish>=need*3
     c.mood=clamp(c.mood+(plenty?.34:-2.5)+(tick<c.festival?1:0)-hungry*.42,5,100)
     c.coins+=plenty?1:0
     if(tick%10===0&&plenty&&c.mood>60&&c.pop<c.populationLimit){
       let birth=Math.min(1+Math.floor(c.pop/3000),c.populationLimit-c.pop);c.pop+=birth;c.births+=birth
     }
     fauna(c,season)
   }
   for(const c of cities){
     if((tick+c.id)%11===0)migrate(c,season)
     if(tick%14===0&&c.links.length){
       let b=routes[c.links[(tick/14+c.id)%c.links.length]],dest=cities[b.from===c.id?b.to:b.from]
       if(dest.mood>c.mood+8&&c.pop>50&&dest.pop<dest.populationLimit-1){c.pop-=2;dest.pop+=2;dest.arrivals+=2}
     }
   }
 }
 function dispatch(r){
 let a=cities[r.from],b=cities[r.to],item=resources.reduce((u,v)=>a.goods[u]-b.goods[u]>a.goods[v]-b.goods[v]?u:v)
 const staffing=(a.households[2].working?4:0)+(a.households[4].working?4:0)
 const capacity=(r.type==='ship'?40:16)+staffing
 r.resource=item;r.cargo=Math.min(capacity,Math.max(0,a.goods[item]-12),Math.max(0,Math.floor((a.goods[item]-b.goods[item])/2)),Math.floor(b.coins/2))
 a.goods[item]-=r.cargo;b.coins-=r.cargo*2}
 function move(dt){
 for(let r of routes){
 r.age+=dt
 if(r.age>=r.duration){
 r.age-=r.duration
 let a=cities[r.from],b=cities[r.to]
 if(r.cargo){a.coins+=2*r.cargo;b.goods[r.resource]+=r.cargo;
 const broker=a.households[r.type==='ship'?4:2]
 broker.coins++;broker.income++;a.coins--;delivered+=r.cargo;r.trips++
 if(r.type==='ship'||r.id%13===0)event(a.name+' sent '+r.cargo+' '+r.resource+' to '+b.name+'.')}
 ;[r.from,r.to]=[r.to,r.from];r.waypoints.reverse();dispatch(r)
 }}}
 function update(dt){
 if(!Number.isFinite(dt)||dt<=0)return
 while(dt>1e-6){let inc=Math.min(dt,step-clock);clock+=inc;move(inc);dt-=inc
 if(clock>=step-1e-6){clock=0;advance()}}
 }
 // Names, shifts and roles are reproduced by seed. Store only mutable values.
 function snapshot(){
   return {seed:geo.seed,epoch,tick,clock,delivered,events:events.slice(),
     cities:cities.map(c=>{
       const e=c.ecology
       return [c.pop,c.coins,c.goods.grain,c.goods.fish,c.goods.timber,c.wild,c.mood,c.project,c.festival,c.births,c.arrivals,
         [e.prey,e.predators,e.forage,e.kills,e.incoming,e.outgoing],
         c.households.map(a=>[a.energy,a.food,a.coins,a.income,a.produced,
           a.health,a.thirst,a.happiness,a.age,a.bond,a.steady,a.generation,+a.enterprise,choices.indexOf(a.decision),
           first.indexOf(a.name.split(' ')[0]),a.history.slice(),
           a.kin.map(k=>first.indexOf(k.name.split(' ')[0])*400+roles.indexOf(k.role)*100+k.age+8400*(k.bond+101*k.skill)),packMind(a)
         ]),c.water]
     }),routes:routes.map(r=>[r.from,r.age,r.cargo,r.resource,r.trips])}
 }
 const saved=restore?.seed===geo.seed&&restore.cities?.length===cities.length&&restore.routes?.length===routes.length
 if(saved){
   tick=restore.tick;clock=restore.clock;delivered=restore.delivered;events.push(...restore.events)
   epoch=restore.epoch??(startTime?startTime-tick*step-clock:0)
 }
 for(const c of cities){
   if(saved){
     let [pop,coins,grain,fish,timber,wild,mood,project,festival,births,arrivals]=restore.cities[c.id]
     c.populationLimit??=c.pop*2
     Object.assign(c,{pop,coins,goods:{grain,fish,timber},wild,mood,project,festival,births,arrivals})
   }
   initCity(c);people(c)
   const data=saved&&restore.cities[c.id]
   if(data?.[13]!=null)c.water=data[13]
   if(data?.[11]){
     const [prey,predators,forage,kills,incoming,outgoing]=data[11]
     Object.assign(c.ecology,{prey,predators,forage,kills,incoming,outgoing})
   }
   c.households.forEach((a,i)=>{
     if(data?.[12]?.[i]){
       const [energy,food,coins,income,produced]=data[12][i]
       Object.assign(a,{energy,food,coins,income,produced})
       if(data[12][i].length>=17){
         const [health,thirst,happiness,age,bond,steady,generation,enterprise,decision,given,memory,kin]=data[12][i].slice(5)
         Object.assign(a,{health,thirst,happiness,age,bond,steady,generation,enterprise:!!enterprise,decision:choices[decision],
           name:first[given]+' '+a.surname,history:[],memories:[],kin:[],familySize:1})
         if(generation>1)a.trait=traits[(a.id+a.generation)%traits.length]
         for(let n=memory.length-1;n>=0;n--)remember(a,memory[n]%32,first[Math.floor(memory[n]/32)-1])
         for(const raw of kin){
           const code=raw%8400,extra=Math.floor(raw/8400)
           addKin(a,Math.floor(code/100)%4,code%100,first[Math.floor(code/400)]+' '+a.surname)
           if(extra){const k=a.kin.at(-1);k.skill=Math.floor(extra/101);k.bond=extra%101}
         }
       }
     }
     a.intentIndex=choices.indexOf(a.decision);personality(a,c.seed,data?.[12]?.[i]?.[17])
     routine(c,i,a)
   })
 }
 if(saved){
   routes.forEach((r,i)=>{
     let [from,age,cargo,resource,trips]=restore.routes[i]
     if(r.from!==from){r.to=r.from;r.from=from;r.waypoints.reverse()}
     Object.assign(r,{age,cargo,resource,trips})
   })
 }else for(let r of routes)dispatch(r)
 return {cities,routes,realms,events,nearby,update,snapshot,get season(){return seasons[seasonIndex()]},get tick(){return tick},get delivered(){return delivered}}
}
export function positionOnRoute(civ,r){
 const a=civ.cities[r.from],b=civ.cities[r.to],path=[a,...r.waypoints.map(([x,z])=>({x,z})),b]
 let u=r.age/r.duration*(path.length-1),j=Math.floor(u),p=path[j],q=path[j+1]
 return {x:wrap(p.x+wrap(q.x-p.x)*(u-j)),z:p.z+(q.z-p.z)*(u-j)}
}







