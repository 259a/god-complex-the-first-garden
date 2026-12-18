import {wayfinder} from './wayfinder.js'
import {hamlets} from './hamlets.js'
import {underworld} from './underworld.js'
import {watersheds} from './watersheds.js'
import {torrents} from './torrents.js'
import {entrances,landmarks,findLandmark} from './landmarks.js'
import {buildings} from './buildings.js'
import {visits} from './visits.js'
import {tracks} from './tracks.js'
import {strays} from './strays.js'
import {angling} from './angling.js'
import {groundcover} from './groundcover.js'
import {finishes} from './finishes.js'
import {bedNear} from './rooms.js'
import {lives,animal,available} from './lives.js'
import {traveller} from './traveller.js'
import {society} from './society.js'
import {atlasworld} from './atlasworld.js'
import {civilview} from './civilview.js'
import {council} from './council.js'
import {sight} from './sight.js'
import {biosphere} from './biosphere.js'
import {reef} from './diving.js'
import {geography,normalize,coords,distance as geodesic,LOOP,POLE,R,wrap} from './geography.js'
import {frontier,releaseGroup} from './frontier.js'
import {countryChart} from './chart.js'
import {DAY,localHour,skipTo,migrateClock} from './calendar.js'
import * as T from 'three'
import {continent,landscape} from './country.js'
import {heavens,planet} from './heavens.js'
import {ocean} from './ocean.js'
import {commerce} from './commerce.js'
import {pilgrimage} from './pilgrimage.js'
import {fauna} from './fauna.js'
import {harvest} from './harvest.js'
import {livestock} from './livestock.js'
import {ranch} from './ranch.js'
import {clamp} from './world.mjs'
import {people} from './people.js'
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const destinations=[
 ['Gullhaven',-57,27,29],['Copper Bay',54,27,32],['Southport',0,50,33],['Beacon Point',26,34,37],
 ['Home fields',-45,5,25],['Dairy farms',-24,16,29],['The great crossing',45,-10,46],['Canopy',-52,-10,32],
 ['Pilgrim road',-33,-34,45],['Summit',0,-47,65],['The shoals',0,73,58],['Inland sea',0,2,142]]
const species=['Sailor','Fisher','Merchant','Villager','Grower','Farmer','Herd keeper','Climber','Pilgrim','cow','sheep','Swift','Stag','Cat','Dog','Monkey','Whale','Shark','Tuna']
const label=k=>({cow:'Cow',sheep:'Sheep',Swift:'Bird',Stag:'Migrating deer',Grower:'Crop farmer',Fisher:'Fisherman',Sailor:'Ship captain'})[k]||k
const button=(name,key,cls='')=>`<button class="${cls}" data-key="${key}">${name}</button>`
const goods=['fish','grain','cloth'],key='gc.planet.3'
const number=x=>Math.round(x).toString().padStart(2,'0')
export function globeGame(gl,exit,tone){
 let state={time:0,purse:60,hold:[0,0,0],seen:[],feeds:0},active=true
 try{Object.assign(state,JSON.parse(localStorage.getItem(key)))}catch{}
 const offset=migrateClock(state)
 const seed=741,{h:homeHeight,n}=continent(seed)
 state.globeSeed??=741;state.bookmarks??=[];state.range??=0
 if(!state.largeGlobe){
 for(let p of [...state.bookmarks,state.landing])if(p&&Math.max(Math.abs(p.x),Math.abs(p.z))>3450){p.x*=18;p.z*=18}
 state.largeGlobe=true}
 let terrain=geography(state.globeSeed,homeHeight),civil=society(terrain,state.civil,state.time+offset),villages=hamlets(watersheds(terrain)),space=planet(terrain,civil),stream=null,depths,rivers
 entrances(terrain)
 let atlas=atlasworld(space,terrain,civil),districts,wildlife,habitat,baseActors=[],assembly,partner
 const obstruct=sight(),archives=new Map()
 let meadow,inside,stray,prints
 const textures=finishes()
 function neighborhoods(){
 depths?.dispose();rivers?.dispose()
 depths=underworld(world,terrain,state);rivers=torrents(world,terrain)
 world.userData.flow=terrain.flow
 meadow?.dispose();meadow=groundcover(world,terrain)
 districts?.dispose()
 if(habitat)releaseGroup(habitat)
 habitat=new T.Group();world.add(habitat)
 wildlife=biosphere(habitat,h,state.globeSeed,(x,z)=>terrain.flow(x,z)||terrain.threshold(x,z)||terrain.hamlet(x,z)?{d:0}:terrain.zone(x,z),obstruct)
 districts=civilview(world,terrain,civil)
 stray?.dispose();stray=strays(world,terrain,civil,obstruct)
 }
 function councils(){
 assembly=council(civil,atlas,{button,page,node,relocate,save})
 partner=assembly.nearest(0,0)
 partner=civil.cities[partner.id-partner.rank]
 }
 function marketLink(){
 if(!ports)return
 for(let i=0;i<2;i++){
 let m=ports.markets[i],g=goods[i],delta=m.stock[g]-partner.goods[g]
 let amount=Math.min(6,Math.floor(Math.abs(delta)/3),Math.floor((delta>0?partner.coins:m.coins)/2))
 if(amount<=0)continue
 let n=Math.sign(delta)*amount
 m.stock[g]-=n;partner.goods[g]+=n;m.coins+=2*n;partner.coins-=2*n;m.shipments++
 }}

 const h=(x,z)=>terrain.height(x,z)
 let lastPosition=state.landing,diving=false,reefView
 const aquatic=p=>p&&['Shark','Whale','Tuna'].includes(p.kind)
 function setDive(enabled){
 diving=enabled;sea?.submerged(enabled)
 if(enabled){if(!reefView)reefView=reef(world);b=.045;a=(selected?.angle||0)+1.8;zoom=selected?.kind==='Whale'?14:8}
 if(!enabled)b=.4
 }
 function relocate(x,z,title){
 showOrbit(false)
 ;[x,z]=normalize(x,z)
 selected=null;mode='free';zoom=96;a=.45;b=.66
 goal.set(x,Math.max(0,h(x,z))+3,z);center.copy(goal)
 lastPosition={x,z};state.landing=lastPosition
 note(title||terrain.name(x,z));updateHUD()
 }
 function landAt(x,y){
 let loc=space.pick(x,y)
 if(loc)relocate(...loc)
 }
 function regenerate(next){
 if(next===state.globeSeed)return
 archives.set(state.globeSeed,civil.snapshot())
 if(archives.size>4)archives.delete(archives.keys().next().value)
 state.globeSeed=next;goal.set(0,1,0);terrain=geography(next,homeHeight)
 stream?.dispose();stream=null
 villages.dispose();civil=society(terrain,archives.get(next),t+offset);villages=hamlets(watersheds(terrain));entrances(terrain)
 if(sceneReady){stream=frontier(world,terrain,world.getObjectByName('homeSea'));neighborhoods()}
 atlas.dispose?.();releaseGroup(space.scene);space=planet(terrain,civil);atlas=atlasworld(space,terrain,civil);councils()
 selected=null;mode='free'
 state.landing=lastPosition=null
 yaw=0;tilt=0;distance=3.45
 showOrbit(true);save();updateHUD()
 }
 function discovery(){
 let r=crypto.getRandomValues(new Uint32Array(2))
 let x=0,z=0
 for(let i=0;i<1800;i++){
 x=wrap(r[0]+i*11591);z=(r[1]+i*24977)%(POLE*1.76)-POLE*.88
 let y=h(x,z)
 if(y>1.9&&y<17&&Math.abs(x)+Math.abs(z)>5000)break
 }
 relocate(x,z)
 }
 function passage(){
 let x=goal.x,z=goal.z
 let entries=state.bookmarks.map((p,i)=>button(p.name+' · '+p.seed,'bookmark'+i)).join('')
 page('Far shores','<p>'+coords(x,z)+' · '+(geodesic(x,z)/1000).toFixed(2)+' km from Aster</p><p>Travel with WASD. Hold Shift to cross long distances. The eastern and western horizons meet. Click any spot from orbit to land.</p>'+(state.landing?button('Last landing','resumeLand'):'')+button('Expeditions','expeditions','prime')+button('Find new land','discover')+button('Mark here','mark')+button('Home port','land')+'<hr><small>World '+state.globeSeed+'</small>'+button('New globe','generate')+button('Original globe','origin')+'<hr><small>Saved landings · latest twelve</small>'+entries,'far','Field atlas · '+(state.range/1000).toFixed(2)+' km explored')
 }
 function stocks(){
 let d=sea.diagnostics()
 page('The living sea','<p>'+d.shoals+' schools · '+d.alive+' of '+d.capacity+' tuna active · '+d.patches+' feeding grounds</p><p>Tuna feed on plankton. Whales filter krill. Sharks hunt tuna. Fishing boats draw from those same schools, and depleted schools need time to recover.</p><hr><p>'+d.hunts+' hunts · '+d.landed+' caught by fishing boats · '+d.recruits+' recruits</p><p>'+Math.round(d.planktonEaten)+' plankton and '+Math.round(d.krillEaten)+' krill consumed.</p>'+button('Follow whale','whoWhale','prime')+button('Shark','whoShark')+button('Tuna','whoTuna'),'sea','Aster · Marine census')
 }
 let hero,fishing,sleep=null,bed=null
 state.walker??={}
 const walking=()=>!!hero&&selected===hero.p
 let oceanSurface,world,camera,sky,sun,hemi,ground,wind,sea,ports,herds,crew,farms,settlers,nature,trail,actors=[],sceneReady=false
 function build(){
 if(sceneReady)return
 world=new T.Scene();inside=buildings(world);prints=tracks(world);camera=new T.PerspectiveCamera(52,1,.06,2300)
 world.fog=new T.FogExp2(0x96c3d7,.006)
 sky=heavens(world)
 sun=new T.DirectionalLight(0xffe6b0,2.6);hemi=new T.HemisphereLight(0xfff6eb,0x999dc3,1.45)
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00021;sun.shadow.normalBias=.045
 Object.assign(sun.shadow.camera,{near:1,far:310,left:-68,right:68,top:68,bottom:-68});sun.shadow.camera.updateProjectionMatrix()
 world.add(sun,sun.target,hemi)
 ;({ground,wind}=landscape(world,homeHeight,n,seed))
 sea=ocean(world,homeHeight,seed);sea.loadState(state.sea);oceanSurface=world.getObjectByName("homeSea");stream=frontier(world,terrain,world.getObjectByName('homeSea'))
 ports=commerce(world,h,seed);ports.loadState(state.trade)
 trail=pilgrimage(world,h,seed);nature=fauna(world,h,seed,obstruct)
 farms=harvest(world,h,seed);if(state.crops)farms.loadState(state.crops)
 // Reuse the two alpine farms on wider plateaus, keeping their local coordinates.
 let village=new T.Group();village.position.z=10;village.position.y=1.25;village.scale.setScalar(1);world.add(village)
 let base=(x,z)=>h(x,z+10)-1.25
 settlers=ranch(village,base,seed);herds=livestock(village,base,seed,settlers.pens)
 if(state.stock)herds.loadState(state.stock)
 crew=people(village,base,seed,settlers.spots,true)
 let farmActors=[...herds.actors,...crew.actors.filter(a=>a.kind!=='Mountaineer')].map(a=>new Proxy(a,{get(o,k){return k==='z'?o.z+10:k==='y'?o.y+1.25:o[k]}}))
 actors=[...ports.actors,...farms.actors,...trail.actors,...nature.actors,...sea.actors,...farmActors]
 hero=traveller(world,h,state.walker,Object.assign(obstruct.solid,{blocked:obstruct.blocked}))
 fishing=angling(world,h,sea,state,note,tone)
 baseActors=actors
 actors.forEach((p,i)=>p.localKey='aster/'+i)
 neighborhoods()
 obstruct.refresh(world);sceneReady=true;simulate(0)
 }
 let lastDrag=-5,orbit=true,yaw=.085,tilt=-.04,distance=3.45,t=state.time,clock=0,paused=false,drag=null,hidden=false,selected=null,mode='free',a=0,b=.69,zoom=34,center=V(),goal=V(),face=0,pitch=0,keys={},book='',tradeIndex=0,msgUntil=0,last=0,tracked=false
 let ui=document.createElement('div');ui.id='universe';document.body.append(ui)
 document.body.classList.add('universe')
 const node=id=>ui.querySelector('#'+id)
 ui.innerHTML=`<div id="planetTop">${button('‹ &nbsp; Garden','exit')}<span id="almanac"></span>${button('Ⅱ &nbsp; Pause','stop')}${button('Guide','help')}</div>
 <div id="orbitTitle"><small>The second atlas</small><h2>Two<br>Moons</h2><p><span id="worldNo">Aster</span></p>${button('Enter the world →','land','sunbtn')}<p class="aside">Drag to turn · Click anywhere to land</p><div id="orbitChoices">${button(state.walker.seed===state.globeSeed?'Resume walk':'Walk as Rowan','walk')}${button('Civilizations','civil')}${button('Expeditions','expeditions')}${button('New globe','generate')}${button('Logbook','far')}</div></div>
 <div id="earthUI" hidden><button id="interact" data-key="interact" hidden></button><div id="observing"></div>${wayfinder()}<div id="compass"></div></div>
 <div id="sightTag" hidden></div><div id="planetNote" hidden></div><section id="planetBook" hidden><article id="folio"></article></section>`
 councils()
 let watch=null,blinkAt=9,lastFoot=0,lastSample=0,focusTarget=null
 const life=lives({state,button,label,node,page,observe,save,returnTo(pin){
 if(pin.seed!==state.globeSeed)regenerate(pin.seed)
 let c=civil.cities[pin.city]
 relocate(c?.x??pin.x??selected?.villageCenter?.x??goal.x,c?.z??pin.z??selected?.villageCenter?.z??goal.z,pin.name);focusTarget=pin
 }})
 function localDay(){return Math.max(1,Math.floor((t+offset+zoneTime())/DAY+9.25/24)+1)}
 function stamp(){let hr=local();return 'Day '+localDay()+' · '+number(Math.floor(hr))+':'+number(Math.floor(hr%1*60))}
 let wall=performance.now(),ledgerTime=-1
 const canvas=gl.domElement
 const note=m=>{node('planetNote').textContent=m;node('planetNote').hidden=false;msgUntil=performance.now()+3400}
 const hour=()=>localHour(t+offset)
 const zoneTime=()=>orbit?0:goal.x*DAY/LOOP
 const local=()=>localHour(t+offset+zoneTime()+DAY)
 const weather=()=> state.weather??(Math.sin(t*.009)>.85?-1:Math.sin(t*.009)<-.86?1:0)
 function save(){
 if(!active)return
 state.time=t;state.civil=civil.snapshot();if(!orbit&&(mode==='free'||walking()))state.landing={x:goal.x,z:goal.z}
 if(sceneReady){state.trade=ports.getState();state.sea=sea.getState();state.crops=farms.getState();state.stock=herds.getState()}
 try{localStorage.setItem(key,JSON.stringify(state))}catch{note('Storage full · keep this window open')}}
 function simulate(dt){
 let hr=hour(),w=weather()
 sea.update(t,dt,hr);ports.update(t,dt,hr,w,sea);farms.update(t,dt,hr,w,ports.markets)
 nature.update(t,dt,hr,w,offset,walking()&&!orbit?hero.p:null);trail.update(t,dt,hr,w)
 settlers.update(t,dt,hr,w);herds.update(t,dt,hr,w,obstruct,walking()&&!orbit?hero.p:null);crew.update(t,dt,hr,w);wind.value=t}
 function showOrbit(on){
 fishing?.stop()
 sleep=null
 if(diving)setDive(false)
 node('sightTag').hidden=true;orbit=on;node('planetNote').hidden=true;node('orbitTitle').hidden=!on;node('earthUI').hidden=on;close()
 if(on)node('orbitChoices').querySelector('[data-key=walk]').textContent=state.walker.seed===state.globeSeed?'Resume walk':'Walk as Rowan'
 if(!on)build();else if(Math.hypot(goal.x,goal.z)>160){yaw=-goal.x/R;tilt=-goal.z/R;distance=3.45}
 }
 function travel(i){
 showOrbit(false);let [name,x,z,d]=destinations[i]
 selected=null;mode='free';zoom=d;a=i===3?-.42:0;b=i===9?.43:.67
 goal.set(x,Math.max(0,h(x,z))+(i===9?-14:1),z)
 center.copy(goal);note(name);updateHUD()
 }
 function walk(resume=false){
 let q=state.walker,can=resume&&q.seed===state.globeSeed&&Number.isFinite(q.x)
 if(orbit){if(can)relocate(q.x,q.z);else travel(0)}
 close()
 if(diving)setDive(false)
 let x=can?q.x:goal.x,z=can?q.z:goal.z,dir=can?q.angle:a+Math.PI
 q.seed=state.globeSeed
 if(!can&&terrain.zone(x,z)?.d<2){x+=4.6;z-=3.8;dir=Math.PI}
 else if(!can&&Math.hypot(x+57,z-27)<1){x=-56;z=23}
 stream.update(x,z,6,t,local());depths.update(x,z,t);districts.update(t,local(),x,z);villages.update(world,t,local(),x,z)
 inside.refresh(x,z,0);hero.start(x,z,dir)
 observe(hero.p);a=dir-Math.PI;b=.32;zoom=5.8
 note('WASD to move · R to ride · F to fish · C to rest')
 }
 function camp(){
 if(!walking())return
 if(depths.sample(hero.p.x,hero.p.y,hero.p.z))return note('Find an open campsite outside')
 bed=bedNear(world,hero.p)
 if(!bed&&!hero.canRest()){note('Find flat, dry ground to sleep.');return}
 page(bed?'Sleep in bed':'Make camp',(bed?'<p>Take a rest here. You will wake beside the bed.</p>':'<p>Roll out your bedding and light a lantern. Households, wildlife and cargo keep moving while you sleep.</p>')+button('Until dawn','rest0','prime')+button('Two hours','rest2')+button('Eight hours','rest8')+button('Stay awake','close'),'camp',bed?'Indoors':'Under the open sky')
 }
 function wake(){
 sleep=null;b=.34;zoom=5.8;a=hero.p.angle-Math.PI;updateHUD();save();note('Awake · '+number(Math.floor(local()))+':'+number(Math.floor(local()%1*60)))
 }
 function observe(actor,first=false){
 sleep=null
 if(!actor)return
 node('planetNote').hidden=true
 node('sightTag').hidden=true
 if(diving&&!aquatic(actor))setDive(false)
 close();lastDrag=-5;selected=actor;mode=first?'eyes':'follow';face=actor.angle||0;pitch=0;a=face+Math.PI;b=.4;zoom=['Sailor','Whale'].includes(actor.kind)?19:actor.kind==='Swift'?7:9
 if(['Cat','Dog','Monkey'].includes(actor.kind)){zoom=actor.kind==='Monkey'?4.8:4;b=.34;a=actor.angle+1.3}
 if(actor.cityId!=null){
 const c=civil.cities[actor.cityId]||actor.villageCenter||actor
 a=Math.atan2(c.x-actor.x,c.z-actor.z)+.24;b=.28;zoom=4.45}
 if(actor.kind==='Climber'){b=.22;zoom=6}
 if(actor.kind==='Sailor')face+=.78
 if(aquatic(actor)){a=face+1.94;b=.24;zoom=actor.kind==='Whale'?16:actor.kind==='Shark'?10:6}
 if(diving)b=.045
 if(!state.seen.includes(actor.kind))state.seen.push(actor.kind)
 center.set(actor.x,actor.y+.6,actor.z);goal.copy(center);updateHUD()
 }
 function close(){book='';node('planetBook').hidden=true;keys={}}
 function page(title,content,type,sub='Field notes'){
 node('sightTag').hidden=true;book=type;node('planetBook').hidden=false
 node('folio').innerHTML=button('×','close','cross')+'<small>'+sub+'</small><h2>'+title+'</h2>'+content;node('folio').scrollTop=0}
 function list(){
 life.directory(actors,center,species)}
 function map(){
 let pins=destinations.map(([name,x,z],i)=>'<button class="portPin" data-key="to'+i+'" style="left:'+((440+x*5)/8.8)+'%;top:'+((354+z*5)/7.52)+'%">'+name+'</button>').join('')
 page('Aster',button('Far shores','far')+button('Marine census','sea')+'<div id="countryMap"><img src="'+countryChart(h,actors,seed)+'" alt="Trading routes of Aster">'+pins+'</div><p>Pick a destination. Gold dots mark travelers. Drag to orbit, use WASD to move and scroll to zoom.</p>','map','Coastal & mountain routes')}
 function skyBook(){
 page('Sky & sea','<p>A full day takes one real hour at 1× (24:1). Choose a time to change the light. The clock resumes at normal speed.</p>'+[6,10,18,23].map((v,i)=>button(['Dawn','Day','Dusk','Midnight'][i],'hour'+v)).join('')+'<hr><small>Climate</small>'+['Seasonal','Clear','Dry wind','Frost'].map((v,i)=>button(v,'air'+i,(state.weather??null)===[null,0,-1,1][i]?'prime':'')).join('')+'<hr><p>The beacon overlooks the southern channel. High seas reduce the catch. Sharks chase tuna in open water.</p>'+button('Watch a rogue wave','rogue','prime')+button('Look up','stars'),'sky','Aurelia & Neri · Twin moons')}
 const price=(i,j)=>Math.max(1,[5,4,7][j]+(i===j?-2:i===(j+1)%3?2:0)+Math.floor((20-ports.markets[i].stock[goods[j]])/30))
 function exchange(message=''){
 let i=tradeIndex,m=ports.markets[i]
 page('Trade ledger','<p>Overseas partner · '+partner.name+' · grain and fish</p>'+ports.markets.map((a,j)=>button(a.name,'port'+j,i===j?'prime':'')).join('')+`<p>${m.caught} fish landed · ${m.shipments} shipments · ${m.coins} coins in the till</p><small>Your purse · ${state.purse} coins</small>`+goods.map((g,j)=>`<hr><b>${g} · ${m.stock[g]} available · ${state.hold[j]} held</b><br>${button('Buy '+price(i,j),'buy'+j)}${button('Sell '+Math.max(1,price(i,j)-1),'sell'+j)}`).join('')+'<p>'+message+'</p>'+button('Visit port','to'+i)+button('Follow ship','ship'+i),'goods','Harbor exchange · stock changes with deliveries')
 }
 function deal(j,buy){
 let m=ports.markets[tradeIndex],g=goods[j],cost=Math.max(1,price(tradeIndex,j)-(buy?0:1))
 if(buy&&(!m.stock[g]||state.purse<cost))return exchange('Insufficient stock or coins.')
 if(!buy&&(!state.hold[j]||m.coins<cost))return exchange('Check your hold and the market till.')
 let k=buy?1:-1;state.hold[j]+=k;m.stock[g]-=k;state.purse-=k*cost;m.coins+=k*cost
 exchange((buy?'Bought ':'Sold ')+g+' for '+cost+' coins.');save()}
 const visit=visits({state,life,page,button,close,save,note,observe,obstruct})
 function excursions(){
 const stock=Object.entries(state.minerals||{}).filter(([,n])=>n>0)
 page('Expeditions','<p>Follow a trail to a new place on this globe. Walk straight into a cave or mine. Follow a spring downstream to the sea.</p>'+landmarks.map((name,i)=>button(name,'trek'+i,i<2?'prime':'')).join('')+'<hr><small>Mineral pouch · '+state.purse+' coins</small><p>'+(stock.map(([name,n])=>name+' × '+n).join(' · ')||'Look for crystals in the rock and gather them with E.')+'</p>'+(stock.length?button('Sell all for '+stock.reduce((s,[,n])=>s+4*n,0)+' coins','sellMinerals'):'')+button('Find new land','discover'),'trails','World '+state.globeSeed)
 }
 function updateHUD(){
 const sub=walking()&&!orbit?depths.status(hero.p,mode==='eyes'?face:a+Math.PI):null
 const hint=walking()&&!orbit&&!sleep&&!book?(sub?sub.hint:visit.hint(hero.p,actors,inside)):''
 node('interact').hidden=!hint
 node('interact').textContent='E  ·  '+hint
 let hr=local(),s=selected
 node('worldNo').textContent='World '+state.globeSeed+' · 7,078 km around'
 if(selected&&!available(selected)){let alt=actors.find(q=>q.kind===selected.kind&&available(q));if(alt)observe(alt,mode==='eyes');else release();return}
 node('almanac').textContent='Day '+localDay()+'  ·  '+number(Math.floor(hr))+':'+number(Math.floor((hr%1)*60))+'  ·  '+['Spring','Summer','Autumn','Winter'][Math.floor((t+offset)/DAY)%4]+'  ·  '+(paused?'Paused':'1×')
 node('compass').textContent=mode==='eyes'?'Drag to look · V to leave POV':mode==='stars'?'Drag to stargaze · Esc to return':weather()===1?'Frost':weather()===-1?'Dry wind':'Wind '+(6+Math.sin(t*.1)*3).toFixed(1)+' kn'
 if(mode==='free'&&!orbit){
 const [x,z]=normalize(goal.x,goal.z),d=geodesic(x,z)
 node('compass').textContent=(d<182?'Aster':terrain.zone(x,z)?.c.name||terrain.name(x,z))+' · '+coords(x,z)+' · '+(d<1000?Math.round(d)+' m':(d/1000).toFixed(1)+' km')+' from home'
 }
 node('walkBtn').hidden=walking()
 if(walking())node('compass').textContent=sleep?'C · Wake up':hero.p.tubing?'WASD · Paddle    Shift · Faster    T · Pack tube    V · POV':hero.p.tubeReady?'Tube ready · Enter deep water · T to cancel':hero.p.activity==='Swimming'?'T · Inflate tube    WASD · Swim    V · POV':fishing?.ready?'F · Reel in now!':fishing?.active?'Wait for a bite · Move to cancel':hero.mounted?'R · Dismount    Shift · Gallop    Space · Jump':bedNear(world,hero.p)?'C · Sleep in bed':'WASD · Shift to run · R ride · F fish · C rest · V POV'
 if(sub)node('compass').textContent=sub.label
 else if(walking()&&stream.entrance(hero.p))node('compass').textContent=stream.entrance(hero.p).name+' · Walk in on foot'
 if(s?.family){let c=civil.cities[s.cityId];s.friendName=c?.households[s.family.friend]?.name}
 life.inspect(s,mode,diving,sleep,stamp())
 }
 function release(){
 fishing?.stop()
 sleep=null
 if(diving)setDive(false)
 if(selected)goal.set(selected.x,Math.max(.5,selected.y,h(selected.x,selected.z)+.5),selected.z)
 selected=null;mode='free';b=.62;zoom=27;updateHUD()
 }
 function act(k){
 if(k==='expeditions')return excursions()
 if(k==='sellMinerals'){
 for(const n of Object.values(state.minerals||{}))state.purse+=4*n
 state.minerals={};save();return excursions()
 }
 if(k.startsWith('trek')){
 const index=Number(k.slice(4)),spot=findLandmark(terrain,villages,index,goal.x,goal.z,1)
 if(!spot){note('No clear route here · try another landing');return}
 relocate(spot.x,spot.z,spot.name);a=spot.a-Math.PI
 state.walker.mounted=false;walk();act('eyes')
 if(index===4)pitch=.56
 if(index===3||index===5||index===7||index===8||index===9)pitch=-.16
 if(index===6)pitch=.22
 if(index<2)pitch=-.18
 note(spot.name);save();return
 }
 if(k==='interact'&&walking()&&!orbit&&!sleep){
 const q=depths.status(hero.p,face,true)
 if(q){if(typeof q==='string'){tone(824,.21,.075);note('Gathered '+q);save();updateHUD()}return}
 }
 tone(392,.18,.025)
 if(k==='interact'||k==='latch'||k.startsWith('greet')||k.endsWith('Guest')){
 if(walking()&&!orbit&&!sleep){keys={};visit.act(k,hero.p,actors,inside,t);updateHUD()}
 return}
 if(k.startsWith('life')){life.action(k,selected,actors);updateHUD();return}
 if(k.startsWith('citizen')){
 let [,i,j]=k.split('-'),c=civil.cities[i]
 relocate(c.x,c.z,c.name);focusTarget={id:state.globeSeed+'/city:'+i+':'+j};return}
 if(k==='exit'){save();depths?.dispose();rivers?.dispose();villages.dispose();meadow?.dispose();textures.dispose();atlas.dispose?.();active=false;stream?.dispose();
 for(let scene of [space.scene,world])scene?.traverse(o=>{o.geometry?.dispose();o.material?.dispose();o.shadow?.dispose();if(o.isInstancedMesh)o.dispose()})
 ui.remove();document.body.classList.remove('universe');exit();return}
 if(k==='civil'&&book!=='civil'){
 if(!orbit)assembly.nearest(goal.x,goal.z)
 assembly.open();atlas.update(t,assembly.id);return}
 if(book==='civil'&&k==='houseVisit'){
 const c=civil.cities[assembly.id]
 relocate(c.x,c.z,c.name)
 districts.update(t,local(),c.x,c.z)
 let town
 world.traverseVisible(o=>{if(o.userData.houses&&Math.hypot(o.position.x-c.x,o.position.z-c.z)<1)town=o.userData})
 if(!town)return
 const homes=town.houses.slice(0,c.households.length)
 const home=homes.find((h,i)=>h.floors>1&&c.households[i].kin.some(member=>member.age>=6))||homes.find(h=>h.floors>1)||homes[0]
 const door=town.doors[home.doorIndex]
 goal.x=c.x+door.x-Math.sin(home.a)*1.18;goal.z=c.z+door.z-Math.cos(home.a)*1.18
 a=home.a-Math.PI;walk();act('eyes')
 note(c.households[homes.indexOf(home)].name+' · '+home.floors+' floor'+(home.floors>1?'s':'')+' · E to interact')
 return}
 if(book==='civil'&&k!=='close'&&k!=='exit'){assembly.act(k);atlas.update(t,assembly.id);return}
 if(k==='walk'){walk(orbit);return}
 if(k==='tube'&&walking()&&!sleep&&!orbit){
  if(paused)return note('Resume time first')
  fishing.stop();note(hero.tube())
  if(hero.p.tubing){zoom=4.25;b=.31}
  updateHUD();return
 }
 if((k==='ride'||k==='fish')&&walking()&&!sleep&&!orbit){
 if(paused){note('Resume time first');return}
 if(k==='ride'){
 fishing.stop();note(hero.ride());zoom=hero.mounted?7.8:5.8
 }else{
 const dir=fishing.use(hero.p,t,mode==='eyes'?face:a+Math.PI)
 if(dir!=null){face=dir;a=dir-Math.PI;b=.37;pitch=-.25}
 }
 updateHUD();return}
 if(k==='camp'){fishing.stop();sleep?wake():camp();return}
 if(k.startsWith('rest')&&walking()&&book==='camp'){
 close();let n=+k.slice(4),seconds=n?DAY*n/24:skipTo(t+offset+zoneTime()+DAY,6)
 if(seconds<1)seconds+=DAY
 if(paused)act('stop')
 mode='follow';b=.95;zoom=4.1;a=hero.p.angle-.95;node('planetNote').hidden=true;sleep={elapsed:0,left:seconds,bed};if(bed){a=bed.angle+1.15;b=.52;zoom=2.22}
 updateHUD()}
 if(k==='land')travel(0)
 if(k==='discover')discovery()
 if(k==='far')passage()
 if(k==='sea')stocks()
 if(k==='generate')regenerate(crypto.getRandomValues(new Uint32Array(1))[0])
 if(k==='origin'){regenerate(741);travel(0)}
 if(k==='mark'){
 let x=goal.x,z=goal.z
 state.bookmarks.unshift({seed:state.globeSeed,x,z,name:geodesic(x,z)<182?'Aster':terrain.name(x,z)})
 state.bookmarks.length=Math.min(12,state.bookmarks.length);save();passage()}
 if(k.startsWith('bookmark')){let p=state.bookmarks[+k.slice(8)];regenerate(p.seed);relocate(p.x,p.z,p.name)}
 if(k==='resumeLand'&&state.landing)relocate(state.landing.x,state.landing.z)
 if(k==='orbit'){save();showOrbit(true)}
 if(k==='stop'){wall=performance.now();paused=!paused;node('planetTop').querySelector('[data-key=stop]').textContent=paused?'▷ Resume':'Ⅱ Pause';updateHUD()}
 if(k==='close')close()
 if(k==='map')map()
 if(k==='list'||k==='browseLives')list()
 if(k==='sky')skyBook()
 if(k==='help')page('The observer','<p>Click any part of the globe to land. Walk here or G lets you play as Rowan. T readies or packs your inflatable tube. Walk into deep water to launch and use WASD to paddle. E opens doors or lets you meet nearby townsfolk and strays. Hold Shift to run, Space to jump and C to sleep outdoors. R mounts or dismounts your horse. Stand by water and press F, then F again on a bite. Fish go into the market hold. Press V for first person and G to return to the free camera. Click a person to follow. Shift-click for POV. J opens the journal and T tracks a life. Civilizations tracks households, ships and town councils. Explore opens the logbook and world generator. The atlas takes you back to Aster. Follow a sea animal and press U to dive. Use V for their view, N to cycle and Esc to release.</p><p>Drag to look around. WASD moves the camera. Scroll to zoom. Space pauses the clock. H hides the interface.</p><p>Buy surplus goods and sell in another port. Fishing, deliveries and harvests affect supply. Use Sky & sea to watch the moons or summon a wave.</p>'+button('Return','close','prime'),'help')
 if(k==='goods')exchange()
 if(k.startsWith('port')){tradeIndex=+k[4];exchange()}
 if(k.startsWith('buy')||k.startsWith('sell'))deal(+k.at(-1),k.startsWith('buy'))
 if(k.startsWith('ship'))observe(actors.filter(a=>a.kind==='Sailor')[+k[4]])
 if(/^to\d/.test(k))travel(Number(k.slice(2)))
 if(k.startsWith('who'))observe(actors.find(a=>a.kind===k.slice(3)&&available(a)))
 if(k==='next'&&selected&&!walking()){let group=actors.filter(a=>a.kind===selected.kind&&available(a));observe(group[(group.indexOf(selected)+1)%group.length],mode==='eyes')}
 if(k==='dive'&&aquatic(selected)){setDive(!diving);updateHUD()}
 if(k==='eyes'&&selected&&!sleep){
 if(walking()){if(mode==='eyes'){mode='follow';a=face-Math.PI}else{mode='eyes';face=a+Math.PI;pitch=0}updateHUD()}
 else observe(selected,mode!=='eyes')}
 if(k==='release')release()
 if(k.startsWith('hour')){let x=+k.slice(4);let elapsed=skipTo(t+offset+zoneTime()+DAY,x);civil.update(elapsed);t+=elapsed;close();simulate(0);save();note('Local time · '+number(x)+':00')}
 if(k.startsWith('air')){state.weather=[null,0,-1,1][+k[3]];skyBook()}
 if(k==='rogue'){travel(10);sea.summon();goal.set(0,2,66);center.copy(goal);zoom=66;b=.29;a=.84;note('Rogue wave approaching the fleet')}
 if(k==='stars'){sleep=null;if(diving)setDive(false);close();selected=null;center.set(-16,5,62);mode='stars';face=Math.PI;pitch=.58;updateHUD()}
 }
 ui.onclick=e=>{e.stopPropagation();let k=e.target.closest('button')?.dataset.key;if(k)act(k)}
 function input(e){
 let k=e.key.toLowerCase()
 if(e.target?.id==='findLife'&&k!=='escape')return
 if(e.type==='keyup'){keys[k]=false;return}
 if(e.repeat)return
 if(k==='h'&&!book){hidden=!hidden;ui.hidden=hidden;return}
 if(k==='escape'){ui.hidden=hidden=false;if(book)close();else if(sleep)wake();else if(orbit)act('exit');else if(selected||mode==='stars')release();else showOrbit(true);return}
 if(book)return
 keys[k]=true
 if(k===' '){e.preventDefault();if(!orbit&&walking()&&!paused&&!sleep)hero.jump();else act('stop')}
 if(k==='g')walking()&&!orbit?release():walk(orbit)
 if((k==='r'||k==='f')&&!orbit&&walking())act(k==='r'?'ride':'fish')
 if(k==='e'&&!orbit&&walking())act('interact')
 if(k==='t'&&!orbit&&walking())act('tube')
 if(k==='c'&&!orbit&&walking())act('camp')
 if(!orbit){
 if(k==='v')act('eyes')
 if(k==='j'&&selected)act('lifeBook')
 if(k==='t'&&selected&&!walking())act('lifeTrack')
 if(k==='u')act('dive')
 if(k==='n')act('next')
 if(k==='m'){ui.hidden=hidden=false;act('map')}
 if(k==='tab'){ui.hidden=hidden=false;e.preventDefault();act('list')}}
 }
 function targetAt(e){
 let pick,best=Infinity
 for(let q of actors){
 if(!available(q))continue
 let p=V(q.x,q.y+(q.eyeHeight||.8)*.69,q.z),range=p.distanceTo(camera.position)
 if(range>380)continue
 p.project(camera)
 let x=(p.x+1)*innerWidth/2,y=(1-p.y)*innerHeight/2
 let r=clamp(visibleHeight(q)*innerHeight/Math.max(1,range),10,82)
 let d=Math.hypot((x-e.clientX)*1.2,(y-e.clientY)*.66)
 if(p.z<1&&p.z>0&&d<r&&d+.014*range<best){best=d+.014*range;pick={q,x,y}}
 }
 return pick
 }
 const visibleHeight=q=>Math.max(.26,(q.eyeHeight||.9)*.54)
 function pointer(e){
 let tag=node('sightTag');tag.hidden=true
 if(!drag&&e.type==='pointermove'&&!orbit&&!book&&mode!=='eyes'&&mode!=='stars'&&!diving&&!walking()){
 let hit=targetAt(e)
 if(hit){
 tag.hidden=false;tag.textContent=hit.q.name+' · '+hit.q.activity
 tag.style.left=clamp(hit.x,140,innerWidth-140)+'px';tag.style.top=Math.max(45,hit.y-20)+'px'
 }
 return
 }
 if(e.type==='pointerdown'){canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];return}
 if(e.type==='wheel'){if(orbit){distance=clamp(distance*Math.exp(e.deltaY*.001),1.43,5.4);if(distance<1.5)landAt(innerWidth/2,innerHeight/2)}
 else zoom=clamp(zoom*Math.exp(e.deltaY*.0013),2.6,193);return}
 if(!drag)return
 let dx=e.clientX-drag[0],dy=e.clientY-drag[1]
 if(e.type==='pointermove'){
 if(Math.abs(dx)+Math.abs(dy)>0)drag.moved=(drag.moved||0)+Math.abs(dx)+Math.abs(dy)
 drag[0]=e.clientX;drag[1]=e.clientY
 if(orbit){yaw+=dx*.005;tilt=clamp(tilt+dy*.005,-1.45,1.45)}
 else if(mode==='eyes'||mode==='stars'){lastDrag=clock;face+=dx*.005;pitch=clamp(pitch-dy*.005,-1.41,1.46)}
 else{a-=dx*.006;b=clamp(b+dy*.005,.07,1.52)}
 }else if(e.type==='pointerup'){
 let move=drag.moved;drag=null;if(move>4)return
 if(orbit){landAt(e.clientX,e.clientY);return}
 if(mode==='eyes'||mode==='stars'||diving||walking())return
 let hit=targetAt(e)
 if(hit)observe(hit.q,e.shiftKey)
 }}
 function render(dt){
 clock+=dt
 const pov=!orbit&&mode==='eyes'?selected:null
 if(watch!==pov){if(watch)watch.inPOV=false;watch=pov;if(watch)watch.inPOV=true;blinkAt=clock+6}
 if(watch&&!animal(watch)&&clock>=blinkAt&&!paused&&!book&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
 blinkAt=clock+5+3*Math.sin(clock*.37)**2
 ui.classList.add('blink');setTimeout(()=>ui.classList.remove('blink'),190)}
 let now=performance.now(),step=paused?0:Math.min(86400,(now-wall)/1000);wall=now
 let skip=0
 if(sleep&&walking()&&!orbit&&step>0){
 let f=Math.min(1,step/Math.max(.001,5-sleep.elapsed))
 sleep.elapsed+=step;skip=sleep.left*f;sleep.left-=skip
 hero.p.energy=Math.min(100,hero.p.energy+skip*.09)
 if(sleep.left<.01)sleep.done=true
 }
 t+=step+skip
 const before=civil.tick
 civil.update(step+skip)
 if(sleep?.done)wake()
 for(let n=Math.floor(before/4);n<Math.floor(civil.tick/4);n++)marketLink()
 atlas.update(t,assembly.id)
 if(book==='civil'&&now-ledgerTime>1000){assembly.refresh();ledgerTime=now}
 if(sceneReady&&step>0)simulate(Math.min(step,.35))
 if(clock-last>.23){updateHUD();last=clock}
 if(performance.now()>msgUntil)node('planetNote').hidden=true

 if(orbit){space.render(gl,t,hour(),yaw,tilt,distance);return}
 let hr=local(),p=selected,eye=mode==='eyes',alpha=1-Math.exp(-dt*7)
 hero.root.visible=false
 let underground=null
 if(walking()){
 hero.update(t,Math.min(step,.16),keys,eye?face:a+Math.PI,eye,sleep)
 underground=depths.sample(p.x,p.y,p.z)
 if(Math.hypot(center.x-p.x,center.z-p.z)>500)center.set(p.x,p.y+.8,p.z)
 }
 fishing.update(p,t,walking()&&!sleep)
 if(mode==='free'){
 let stride=dt*(keys.shift?Math.max(zoom*5,360):zoom*.49),dx=(+!!keys.d-!!keys.a)*stride,dz=(+!!keys.s-!!keys.w)*stride
 let X=goal.x+dx*Math.cos(a)+dz*Math.sin(a),Z=goal.z-dx*Math.sin(a)+dz*Math.cos(a)
 let [xx,zz]=normalize(X,Z)
 if(Math.abs(Z)>POLE){a+=Math.PI;center.set(xx,Math.max(0,h(xx,zz))+1,zz)}
 else center.x+=xx-X
 state.range+=geodesic(goal.x,goal.z,xx,zz);goal.x=xx;goal.z=zz
 if(dx||dz)goal.y=Math.max(0,h(goal.x,goal.z))+1}
 if(sleep?.bed)goal.set(sleep.bed.x,sleep.bed.y+.16,sleep.bed.z)
 else if(p)goal.set(p.x,p.y+(sleep?.28:(p.eyeHeight||.8)*.72),p.z)
 center.lerp(goal,alpha)
 if(eye||mode==='stars'){
 if(eye){
 let heading=p.angle||0
 let bearing=heading+(p.kind==='Sailor'?.78:0)
 if(!walking()&&!drag&&clock-lastDrag>3)face+=Math.atan2(Math.sin(bearing-face),Math.cos(bearing-face))*dt*1.4
 const stride=Math.min(1,(p._speed||0)*.55),human=!animal(p)
 let sway=human?.017*Math.sin(t*2.2)+.034*stride*Math.sin(t*11):0
 if(human&&!p.tubing&&stride>.32&&t-lastFoot>.37&&!paused&&!book&&!/sail|ship|row|swim|rest|sleep/i.test(p.activity||'')){
 tone(78+12*Math.sin(t*5),.065,.011);lastFoot=t}
 let ahead=walking()||p.cityId!=null||['Fisher','Merchant','Sailor','Villager','Grower'].includes(p.kind)?0:p.kind==='Whale'?4.93:p.kind==='Shark'?2.35:p.kind==='Tuna'?1.04:p.kind==='Swift'?.32:p.product?.81:.46
 camera.position.set(p.x+Math.sin(heading)*ahead,p.y+(p.eyeHeight||.85)+(p.cityId!=null?.012:.09)+sway,p.z+Math.cos(heading)*ahead)}
 else camera.position.set(center.x,Math.max(3,center.y+3),center.z)
 if(p?.rockEye&&eye&&clock-lastDrag>3){
 let o=p.rockEye;camera.position.set(o.x,o.y,o.z);camera.lookAt(o.x+o.look.x,o.y+o.look.y,o.z+o.look.z)
 }else camera.lookAt(camera.position.clone().add(V(Math.sin(face)*Math.cos(pitch),Math.sin(pitch),Math.cos(face)*Math.cos(pitch))))
 }else{
 let x=center.x+zoom*Math.cos(b)*Math.sin(a),z=center.z+zoom*Math.cos(b)*Math.cos(a)
 camera.position.set(x,Math.max(h(x,z)+.75,center.y+zoom*Math.sin(b)),z);camera.lookAt(center)}
 if(diving&&p){
 let y=clamp(p.y-2.75,-6.4,-1.9)
 if(eye){camera.position.y=y+.09;camera.lookAt(camera.position.clone().add(V(Math.sin(face)*Math.cos(pitch),Math.sin(pitch),Math.cos(face)*Math.cos(pitch))))}
 else{let radius=clamp(zoom,3,24);camera.position.set(p.x+radius*Math.sin(a),clamp(y+radius*Math.sin(b)-1.35,-7.5,-1.5),p.z+radius*Math.cos(a));camera.lookAt(p.x,y,p.z)}
 }
 if(!diving&&!eye&&mode!=='stars'&&!aquatic(p)){
 obstruct(world,camera,center,dt,!!p)
 if(underground){
 const back=V(Math.sin(a),0,Math.cos(a))
 let d=.1
 for(;d<1.94;d+=.1){
  const X=p.x+back.x*d,Z=p.z+back.z*d,q=depths.sample(X,p.y,Z)
  if(q?.solid||q&&Math.abs(q.floor-p.y)>.85||!q&&h(X,Z)>p.y+1)break
 }
 camera.position.copy(back).multiplyScalar(d-.1).add(V(p.x,p.y+1.46,p.z))
 camera.lookAt(p.x,p.y+.89,p.z)
 }else if(p&&inside.interior(p)){
 camera.position.sub(center).clampLength(0,1.62).add(center)
 camera.position.y=Math.min(camera.position.y,center.y+.69)
 camera.lookAt(center)
 }else if(p&&camera.position.distanceTo(center)<1.55){
 camera.position.y=Math.max(center.y+1.78,camera.position.y)
 camera.lookAt(center)
 }
 }
 camera.near=eye?(p?.rockEye ? .34 : .035):Math.min(.24,Math.max(.033,zoom*.002))
 camera.aspect=innerWidth/innerHeight;camera.fov=eye?78:mode==='stars'?82:49;camera.updateProjectionMatrix()
 let dir=sky(camera,t,hr),day=clamp(.42+dir.y*1.52)
 sun.position.copy(dir).multiplyScalar(132);sun.position.y=Math.max(26,Math.abs(sun.position.y))
 sun.intensity=.42+day*2;sun.color.set(0xffe8b6).lerp(new T.Color(0x88acff),1-day)
 hemi.intensity=.71+day*.96;hemi.color.set(0xfff7e7).lerp(new T.Color(0x7195ff),1-day)
 world.fog.density=.00172*clamp(110/zoom,.74,1.08);world.fog.color.set(0xc1dfec).lerp(new T.Color(0x121f42),1-day)
 oceanSurface.material.uniforms.day.value=day
 stream.update(center.x,center.z,zoom,t,hr);depths.update(center.x,center.z,t);rivers.update(center.x,center.z,t,day)
 districts.update(t,hr,center.x,center.z);villages.update(world,t,hr,center.x,center.z)
 inside.refresh(center.x,center.z,Math.min(step,.16))
 obstruct.refresh(world)
 stray.update(t,Math.min(step,.16),hr,center.x,center.z,walking()?hero.p:null)
 prints(walking()&&!underground&&!inside.interior(hero.p)?hero.p:null,t,hero.mounted)
 wildlife.update(t,Math.min(step,.16),hr,center.x,center.z,terrain.climate(center.x,center.z),walking()?hero.p:null)
 meadow.update(center.x,center.z,t,hr,walking()?hero.p:null)
 textures.update(world)
 actors=[...villages.actors,...stray.actors,...districts.actors,...wildlife.actors,...baseActors]
 if(focusTarget){
 let pin=focusTarget;focusTarget=null
 let actor=actors.find(q=>life.id(q)===pin.id&&available(q))
 if(actor)observe(actor);else note('Returned to the last known location')
 }
 if(t-lastSample>=.45){
 const elapsed=t-lastSample;lastSample=t
 let when=stamp()
 for(let q of actors)if(available(q)&&(q===selected||life.pinned(q)||!animal(q)))life.sample(q,t,elapsed,when,q===selected||!!life.pinned(q))
 if(walking())life.sample(hero.p,t,elapsed,when,true)
 }
 if(selected&&!walking()&&!actors.includes(selected))release()
 if(reefView)reefView(diving,camera,t,day)
 if(diving){world.fog.color.set(0x135666);world.fog.density=.062}
 ground.visible=!diving
 sun.target.position.copy(center);sun.position.add(center)
 if(diving){
 let surface=world.children.filter(obj=>obj.visible&&!obj.userData.marine&&!obj.isLight)
 surface.forEach(o=>o.visible=false);gl.render(world,camera);surface.forEach(o=>o.visible=true)
 }else gl.render(world,camera)
 }
 return {render,input,pointer,save,blur(){keys={};drag=null}}
}



