import {county} from './ranchCounty.js'
import {ledger} from './ranchLedger.js'
import {hayTrail} from './hayTrail.js'
import * as T from 'three'
import {traveller} from './traveller.js'
import {valley} from './rangeValley.js'
import {fields} from './homesteadFields.js'
import {rodeo} from './rodeo.js'
import {sunDraw} from './sunDraw.js'
import {crest} from './ranchCrest.js'
import {releaseGroup} from './frontier.js'
const KEY='gc.sundayHillRanch.1',PI=Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const btn=(id,name)=>'<button data-sh="'+id+'">'+name+'</button>'
export function sundayHill(gl,exit,tone){
 const state={coins:25,harvests:0,catches:0,best:0,cooldown:0,clock:0,walker:{},ribbons:[],yaw:PI}
 try{Object.assign(state,JSON.parse(localStorage.getItem(KEY)))}catch{}
 const world=new T.Scene(),camera=new T.PerspectiveCamera(53,1,.047,450),style=world.userData.cowboy={}
 const range=valley(world),farm=fields(world,state),herd=rodeo(world,state,range.solid)
 state.perks??={}
 const estate=county(world,state,farm,range,herd)
 let driving=null,vehicle=null
 const book=ledger(state,farm,estate.income),trail=hayTrail(world,state,range.solid,tone)
 const away=book.settle(Date.now())
 let streak='',balance=state.coins
 const hero=traveller(world,()=>0,state.walker,(_,x,y,z)=>range.solid(x,z)),p=hero.p
 // Reuse the vector badge as the painted barn sign.
 const badge=new T.TextureLoader().load('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(crest().replace('viewBox=', 'width="708" height="560" viewBox=')))
 badge.colorSpace=T.SRGBColorSpace
 const sign=new T.Mesh(new T.PlaneGeometry(3.68,2.91),new T.MeshBasicMaterial({map:badge,transparent:true,alphaTest:.35}))
 sign.position.set(-25.84,2.45,-11.46);sign.rotation.y=Math.PI/2;world.add(sign)
 const canvas=gl.domElement,ui=document.createElement('div')
 document.body.classList.add('universe');ui.id='sundayHill';document.body.append(ui)
 const $=id=>ui.querySelector('#'+id)
 let yaw=state.yaw,pitch=.31,zoom=6.75,keys={},panel='',active=true,drag=null,held=false,msg='',ttl=0,slow=1,autoSave=0,uiTimer=0
 let justArrived=true
 hero.start(state.walker.x??-18,state.walker.z??.89,yaw)
 ui.innerHTML='<canvas id="goldRush" hidden></canvas><header>'+btn('pause',crest())+'<div><strong id="shMoney"></strong><small id="shFarm"></small></div>'+btn('book','Ranch journal')+'</header><div id="shQuest"></div><div id="shNotice"></div><div id="shPrompt"></div><footer>'+[['e','Work'],['b','Upgrades'],['n','Land & crew'],['f','Drive'],['r','Ride'],['lmb','Lasso'],['q','Quick draw'],['g','Travel'],['tab','Cursor']].map(([key,n])=>btn(key,'<kbd>'+key.toUpperCase()+'</kbd> '+n)).join('')+'</footer><div id="shOverlay" hidden><section id="shPaper"></section></div>'
 ui.insertAdjacentHTML('beforeend','<i id="shAim" hidden></i>')
 ui.insertAdjacentHTML('beforeend','<div id="shTrail"></div><div id="shCash"></div>')
 const show=(m,d=3)=>{msg=m;ttl=d;uiTimer=0}
 const draw=sunDraw($('goldRush'),state,tone,show)
 const goals=[
  ['First sale',()=>state.harvests>=1,'Harvest a ripe field with E',10],
  ['Iron in the furrows',()=>state.farm.machines>=1,'Buy your first auto harvester with B',20],
  ['West gate',()=>state.catches>=1,'Lead one cow into the corral',25],
  ['Golden eye',()=>state.best>=4,'Hit four coins in one quick draw',35],
  ['Acre by acre',()=>state.farm.count===4,'Open all four crop lots',75],
  ['Sunday finest',()=>state.farm.machines===4&&state.farm.speed&&state.farm.irrigation,'Fully automate Sunday Hill',150]
 ]
 function save(){
  if(!active)return
  state.closedAt=Date.now();state.yaw=yaw
  Object.assign(state.walker,{x:p.x,z:p.z,angle:p.angle})
  try{localStorage.setItem(KEY,JSON.stringify(state))}catch{show('Browser storage unavailable')}
 }
 function leave(){
  if(driving)toggleDrive()
  save();active=false;unlock();events.abort();ui.remove();document.body.classList.remove('universe')
  badge.dispose();world.traverse(o=>o.shadow?.dispose());releaseGroup(world);exit()
 }
 const events=new AbortController(),opts={signal:events.signal}
 const locked=()=>document.pointerLockElement===canvas
 let wanted=false,pending=false,dragMode=false,source='',crossX=0,crossY=0
 function blur(){keys={};drag=null;held=false;source=''}
 function unlock(){
  wanted=false
  if(locked())document.exitPointerLock()
 }
 function fallback(){
  pending=false
  if(!active||!wanted||panel||locked())return
  wanted=false;dragMode=true;show('Drag to look · Hold L for the lasso')
 }
 function lock(){
  if(!active||panel||pending)return
  wanted=true;dragMode=false
  if(locked())return
  if(!canvas.requestPointerLock)return fallback()
  pending=true
  try{canvas.requestPointerLock()?.catch(fallback)}catch{fallback()}
 }
 function aim(){
  const marker=$('shAim')
  marker.hidden=!!panel||!locked()||!draw.active
  marker.style.left=crossX+'px';marker.style.top=crossY+'px'
 }
 function look(dx,dy){
  if(!Number.isFinite(dx+dy)||Math.abs(dx)>innerWidth||Math.abs(dy)>innerHeight)return
  if(draw.active){
   crossX=clamp(crossX+dx,0,innerWidth);crossY=clamp(crossY+dy,0,innerHeight)
   aim();return
  }
  const sensitivity=held?.00235:.0034
  yaw-=dx*sensitivity
  pitch=clamp(pitch+dy*sensitivity,.045,1.13)
 }
 document.addEventListener('mousemove',e=>{
  if(locked()&&wanted&&!panel)look(e.movementX,e.movementY)
 },opts)
 document.addEventListener('pointerlockchange',()=>{
  pending=false
  if(locked()){
   if(!wanted||panel)unlock()
  }else if(wanted&&!panel){
   wanted=false;blur();open('pause')
  }
  aim();uiTimer=0
 },opts)
 document.addEventListener('pointerlockerror',fallback,opts)
 // A second mouse button while winding the rope doesn't emit pointerdown.
 canvas.addEventListener('mousedown',e=>{
  if(e.button===2&&held){held=false;source='';uiTimer=0}
 },opts)
 canvas.addEventListener('pointercancel',blur,opts)
 canvas.addEventListener('contextmenu',e=>e.preventDefault(),opts)
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if(!panel)open('pause');save()}
 },opts)
 window.addEventListener('pagehide',save,opts)
 function freeCursor(){
  blur()
  if(locked()||pending){unlock();show('Cursor free · Click the landscape to look around')}
  else lock()
 }
 function open(id='',notice=''){
  const paper=$('shPaper'),pos=panel==='shop'&&id==='shop'?paper.scrollTop:0
  paper.classList.toggle('supply',id==='shop')
  blur();panel=id;ui.classList.toggle('reading',!!id);$('shOverlay').hidden=!id
  if(!id){justArrived=true;lock();return}
  unlock();aim()
  let title='',body=''
  if(id==='pause'||id==='first'){
   title=crest()
   body='<p>Press E to tend your wheat. Follow the road around the fields to collect hay. Spend your earnings with B to build a self-running ranch.</p>'+btn('resume',id==='first'?'Start ranching':'Back to the range')+btn('book','Ranch journal')+btn('leave','Save & exit')
  }
  if(id==='book'){
   title='Ranch journal'
   body='<p>V parks or hitches hay tools. G takes you to the equipment yard. N opens the county office. Farmhands tend a single property. Cowboys earn half the cattle rate. Press F in an equipped field to drive, W/S for throttle, A/D to turn, Space to brake. Cut 80% of a ripe plot for double pay. F hands back the wheel.</p><p><b>Order #'+(state.orders+1)+' · '+book.ticket().text+'</b><br>Orders pay automatically. Finish a round to unlock larger orders.</p><p>Collect golden bales along the farm roads. Keep less than 2.5 seconds between bales to earn up to 4×. The trail refills in 32 seconds. Buy all five upgrade lines to build Sunday Mill. Combines earn 25% of their normal rate while the ranch is closed, up to 30 minutes.</p><p>WASD to move, Shift to run, Space to jump. Move the mouse to look and scroll to zoom. Tab frees the cursor. Esc pauses. E works the nearest field. Water to speed growth. Harvest to sell, then sow again.</p><p>G takes you to the herd. Hold left click or L and face a cow. Release on the gold ring, then walk through the west gate. Cast again to drop the rope. R calls Juniper.</p><p>Press Q and click the flying stars before they fall. Time slows during a draw and while swinging the rope.</p><hr>'+goals.map(([n,done,tip,c],i)=>'<p><b>'+(state.ribbons.includes(i)?'★ ':'☆ ')+n+' · $'+c+'</b><br>'+tip+'</p>').join('')+btn('leave','Save & exit')
  }
  if(id==='shop'){
   body=book.map(notice)+btn('n','N · Buy land & hire crew')
  }
  if(id==='county'){
   title='County office'
   const roster=estate.districts.filter(d=>d.f)
   body='<p><b>$'+state.coins+' · '+roster.reduce((a,d)=>a+d.f.info.count,0)+' / 16 fields</b><br>'+Object.keys(state.hands).length+' farmhands · '+state.riders+' cowboys · '+(state.roundups||0)+' cattle sold</p><p>'+(notice||'One-time fees. Pick a deed to open four fields.')+'</p>'+estate.options().map(([key,cost,name,desc])=>btn('hire-'+key,'<span>'+name+'<small>'+desc+'</small></span><strong>$'+cost+'</strong>')).join('')+btn('b','B · Ranch upgrades')
  }
  if(id==='travel'){
   title='Trail signs'
   body='<p>Pick a destination. You can also ride between them.</p>'+farm.lots.slice(0,state.farm.count).map((l,i)=>btn('to-'+i,l.label+' · '+l.action)).join('')+btn('to-4','West gate · cattle & sheep')+btn('to-5','Supply house')+btn('to-6','Windmill overlook')+btn('to-7','Equipment yard')+estate.districts.slice(1).map(d=>btn('visit-'+d.id,d.name+(d.f?' · Farm':' · For sale'))).join('')
  }
  $('shPaper').innerHTML=(id==='first'||id==='pause'||id==='shop'?title:'<h2>'+title+'</h2>')+body+(!['first','pause'].includes(id)?btn('resume','Back to the range'):'')
  paper.scrollTop=pos
 }
 function toggleDrive(){
  if(driving){
   const d=driving
   vehicle.release();driving=vehicle=null
   hero.start(d.x+Math.cos(d.a)*1.65,d.z-Math.sin(d.a)*1.65,d.a)
   hero.root.visible=true;zoom=6.75;justArrived=true;blur();save();show('Autopilot resumed')
   return
  }
  if(held||herd.busy)return show('Finish with the rope first')
  const l=estate.nearby(p)
  if(!l||l.i>=l.d.f.info.machines)return show('Stand in a field with a combine · G to travel')
  if(hero.mounted)hero.ride()
  vehicle=l.d.f;driving=vehicle.board(l.i)
  if(!driving)return
  driving.percent=0;zoom=7.5;pitch=.42;yaw=driving.a;justArrived=true;blur()
  show('W/S throttle · A/D steer · Space brake · F exit')
 }
 function drive(dt){
  const d=driving
  const target=keys[' ']?0:keys.w?(keys.shift?11:6):keys.s?-4:0
  d.v+=(target-d.v)*(1-Math.exp(-dt*(keys[' ']?18:4)))
  const turn=((keys.a?1:0)-(keys.d?1:0))*dt*1.88*(d.v<-.3?-1:1)
  d.a+=turn;yaw+=turn
  const step=Math.min(1,dt*3),diff=d.a-yaw
  if(target)yaw+=Math.atan2(Math.sin(diff),Math.cos(diff))*step
  const x=d.x+Math.sin(d.a)*d.v*dt,z=d.z+Math.cos(d.a)*d.v*dt
  let blocked=false
  for(const a of [-1,0,1])for(const b of [-1,0,1])if(range.solid(x+a,z+b))blocked=true
  if(!blocked){d.x=x;d.z=z;d.spin+=d.v*dt*3}else d.v=0
  Object.assign(p,{x:d.x,z:d.z,y:0,angle:d.a});hero.root.visible=false
 }
 const stall=()=>Math.hypot(p.x+10,p.z-5)<3.9
 function cast(){
  if(!held)return
  held=false;source='';herd.cast(p,yaw);tone(210,.22,.04);ttl=0
 }
 function act(k){
  if(k==='leave')return leave()
  if(k==='resume')return open()
  if(k==='pause')return open('pause')
  if(k==='book')return open('book')
  if(k==='n')return open('county')
  if(k==='b')return open('shop')
  if(k.startsWith('hire-')){
   const before=state.coins,notice=estate.buy(k.slice(5))
   if(state.coins<before){balance=state.coins;tone(550,.31);save()}
   return open('county',notice)
  }
  if(k.startsWith('visit-')){
   const d=estate.districts[+k.slice(6)]
   yaw=PI;hero.start(d.x-(d.f?18:0),d.z+.9,PI);open();save()
   return show(d.name+(d.f?' · E to work':' · N to buy'))
  }
  if(k.startsWith('buy-')){
   if((k==='buy-market'&&Math.abs(p.x-32)<6&&Math.abs(p.z+10)<4)||(k==='buy-fair'&&Math.abs(p.x-17)<6&&Math.abs(p.z-25)<3))return open('shop','Move clear of the construction site first')
   if(k==='buy-mill'&&Math.abs(p.x+18)<3.6&&Math.abs(p.z+26)<3.6)return open('shop','Move away from the mill site first')
   const before=state.coins,notice=book.buy(k.slice(4))
   if(before>state.coins){if(['buy-rake','buy-sweep','buy-press'].includes(k))state.park=false;balance=state.coins;tone(440,.2);tone(660,.38,.05,.13);save()}
   return open('shop',notice)
  }
  if(k.startsWith('to-')){
   const i=+k.slice(3),l=farm.lots[i]
   const [x,z,a]=l?[l.x,.9,PI]:i===4?[9.5,16,-PI/2]:i===5?[-10,3,0]:i===7?[-18,12,PI]:[5,-19,0]
   if(i===7)state.park=true
   yaw=a;hero.start(x,z,a);pitch=.31;zoom=hero.mounted?8:6.75;open();save()
   show(i===4?'Hold left click · Aim · Release on gold':l?l.label:'Sunday Hill',3)
   return
  }
  if(panel||draw.active)return
  if(k==='f')return toggleDrive()
  if(k==='v'&&!driving&&state.perks.rake){
   state.park=!state.park;save()
   return show(state.park?'Tools parked beside the supply house':'Hay equipment hitched')
  }
  if(driving&&k!=='tab')return show('F · Leave the combine first')
  if(k==='r'){show(hero.ride());zoom=hero.mounted?8:6.75;save()}

  if(k==='g'){if(herd.busy)return show('Finish the catch or release your rope');open('travel')}
  if(k==='q'){
   if(held||herd.busy)return show('Finish with the rope first')
   if(state.cooldown>0)return show('Quick draw ready in '+Math.ceil(state.cooldown)+'s')
   blur();crossX=innerWidth/2;crossY=innerHeight/2;draw.start();aim();ttl=0
  }
  if(k==='e'){
   const l=estate.nearby(p)
   if(estate.closest(p)&&!l)return open('county')
   if(stall()||l&&l.i>=l.d.f.info.count)return open('shop')
   if(!l)return show('Move closer to a field or use G to travel')
   const before=state.harvests
   show(l.d.f.use(l.i));tone(before===state.harvests?294:554,.25);save()
  }
  if(k==='lmb'){if(held||herd.tethered){held=true;cast()}else{held=true;source='button'}}
  if(k==='tab')freeCursor()
  uiTimer=0
 }
 ui.onclick=e=>{
  e.stopPropagation()
  const b=e.target.closest('[data-sh]')
  if(b){b.blur();act(b.dataset.sh)}
  else if(e.target===$('shOverlay'))open()
 }
 function input(e){
  const k=e.key.toLowerCase()
  if(k===' '||k==='tab'&&!panel)e.preventDefault()
  if(e.type==='keyup'){keys[k]=false;if(k==='l'&&!panel&&source==='key')cast();return}
  if(e.repeat)return
  if(k==='escape'){
   if(panel)open()
   else open('pause')
   return
  }
  if(panel){if(k==='enter'||k==='b'&&panel==='shop'||k==='g'&&panel==='travel'||k==='n'&&panel==='county')open();return}
  if(draw.active)return
  keys[k]=true
  if(driving&&!['f','tab','b','n'].includes(k))return
  if(k==='l'&&!held){held=true;source='key';ttl=0}
  else if(k==='j')open('book')
  else if(k==='x'||k===' ')hero.jump()
  else act(k)
 }
 function pointer(e){
  if(panel)return
  if(draw.active){
   if(e.type==='pointerdown'&&e.button===0)draw.hit(locked()?crossX:e.clientX,locked()?crossY:e.clientY)
   return
  }
  if(e.type==='wheel'){zoom=clamp(zoom*Math.exp(e.deltaY*.0011),2.9,20);return}
  if(driving&&locked())return
  if(e.type==='pointerdown'){
   if(e.button===2){held=false;source='';return}
   if(e.button!==0)return
   if(locked()){
    if(herd.tethered){held=true;cast();return}
    if(!herd.busy){held=true;source='mouse';ttl=0}
   }else if(!dragMode&&e.pointerType==='mouse')lock()
   else{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]}
  }else if(e.type==='pointerup'){
   if(source==='mouse'&&e.button===0)cast()
   if(drag&&!drag.moved&&source==='button')cast()
   drag=null
  }else if(drag&&!locked()){
   look(e.clientX-drag[0],e.clientY-drag[1])
   drag=[e.clientX,e.clientY];drag.moved=true
  }
 }
 function hud(){
  $('shMoney').textContent='$'+state.coins
  $('shFarm').textContent=estate.districts.reduce((n,d)=>n+(d.f?.info.machines||0),0)+' auto · $'+estate.income().toFixed(2)+'/s'
  $('shTrail').textContent=streak||(!state.bales?'Ride over golden hay on the road':book.next())
  if(state.coins>balance&&!panel){
   const tip=document.createElement('span')
   tip.textContent='+$'+(state.coins-balance);$('shCash').append(tip)
   tip.onanimationend=()=>tip.remove()
  }
  balance=state.coins
  const next=goals.findIndex((g,i)=>!state.ribbons.includes(i))
  $('shQuest').textContent=next<0?'★  Sunday Hill champion':'☆  '+goals[next][2]
  $('shQuest').innerHTML+='<br>Order '+(state.orders+1)+' · '+book.ticket().text
  $('shNotice').textContent=draw.active?'Quick draw  ·  Click the stars  ·  '+draw.hits+'/5':ttl>0?msg:herd.message||''
  const field=estate.nearby(p)
  $('shPrompt').textContent=draw.active?'':held||herd.busy?herd.hint():stall()?'E  ·  Supply house':field?'E  ·  '+field.label+'   /   '+field.action:herd.aimed?'Hold left click or L  ·  Rope '+herd.aimed.name:'WASD · Move    Shift · Run    Space · Jump'
  if(!draw.active&&!herd.busy&&!held){
   if(driving){
    const l=vehicle.lots[driving.index],plot=vehicle.info.plots[driving.index]
    $('shPrompt').textContent='F · Exit   /   '+Math.round(Math.abs(driving.v)*3.6)+' km/h   /   '+l.label+' · '+(plot.stage==='ripe'?'Cut '+Math.min(100,Math.floor((plot.cut?.length||0)*100/134))+'%':l.action)
   }else if(field&&field.i<field.d.f.info.machines)$('shPrompt').textContent+='   /   F · Drive'
   else if(!field&&estate.closest(p))$('shPrompt').textContent='N · Buy '+estate.closest(p).name
  }
  aim()
  ui.querySelector('[data-sh=f]').lastChild.textContent=driving?' Exit':' Drive'
  ui.querySelector('[data-sh=tab]').lastChild.textContent=locked()?' Cursor':' Look'
  ui.classList.toggle('focus',draw.active||held);ui.classList.toggle('drawing',draw.active)
  ui.querySelector('[data-sh=r]').lastChild.textContent=hero.mounted?' Dismount':' Ride'
  ui.querySelector('[data-sh=q]').lastChild.textContent=state.cooldown>0?' '+Math.ceil(state.cooldown)+'s':' Quick draw'
 }
 function render(delta){
  const real=panel?0:Math.min(delta,.14)
  if(real){
   slow+=((held||draw.active?.24:1)-slow)*(1-Math.exp(-real*12))
   ttl-=real;state.cooldown=Math.max(0,state.cooldown-real);draw.update(real)
  }
  const dt=real*slow,t=state.clock+=dt
  style.loop=held;style.throwing=herd.busy;style.draw=draw.active;style.kick=draw.flash*5
  if(held||draw.active)p.angle=yaw
  if(driving)drive(dt);else hero.update(t,dt,keys,yaw,false,null)
  if(held||draw.active)p.angle=hero.root.rotation.y=yaw
  range.update(t,state);herd.update(dt,t,p,yaw,held)
  const sale=estate.update(t,dt,p,driving)
  if(sale){show(sale);tone(720,.45);save()}
  streak=trail.update(p,t,real>0&&!draw.active)
  if(real){
   for(const [i,[name,done,,reward]] of goals.entries())if(!state.ribbons.includes(i)&&done()){
    state.ribbons.push(i);state.coins+=reward;show('★ '+name+' · +$'+reward)
    tone(440,.45);tone(660,.55,.06,.19);save()
   }
   const paid=book.deliver()
   if(paid){show('Order delivered · +$'+paid);tone(784,.4);save()}
   if((autoSave+=real)>5){save();autoSave=0}
  }
  const cinematic=1-slow,angle=panel==='first'?PI-.41+.16*Math.sin(performance.now()*.00025):yaw
  const towing=!driving&&!state.park&&state.perks.sweep
  const distance=panel==='first'?16:(zoom+(towing?3.2:0))*(1-.25*cinematic)
  const tilt=panel==='first'?.39:Math.max(towing?.46:0,pitch+(held?.09:0))
  let reach=distance*Math.cos(tilt),sx=Math.sin(angle),sz=Math.cos(angle)
  for(let d=.6;d<=reach;d+=.23)if(range.solid(p.x-d*sx,p.z-d*sz)&&d*Math.tan(tilt)<3.3){reach=Math.max(.65,d-.32);break}
  const eye=p.y+(driving?1.75:hero.mounted?1.65:.92)
  const dest=new T.Vector3(p.x-reach*sx,eye+reach*Math.tan(tilt)+.42,p.z-reach*sz)
  const shoulder=held||herd.busy?1.13:draw.active?.8:0
  if(shoulder&&!range.solid(dest.x-sz*shoulder,dest.z+sx*shoulder)){
   dest.x-=sz*shoulder;dest.z+=sx*shoulder
  }
  camera.position.lerp(dest,justArrived||panel?1:1-Math.exp(-real*17));justArrived=false
  camera.lookAt(p.x+sx*1.1-sz*shoulder,eye+.2,p.z+sz*1.1+sx*shoulder)
  camera.aspect=innerWidth/innerHeight;camera.fov=54-cinematic*7+draw.flash*11;camera.updateProjectionMatrix()
  if((uiTimer-=real)<=0||draw.active){hud();uiTimer=.11}
  gl.render(world,camera)
 }
 if(away){show('Welcome back · Combines earned $'+away,6);save()}
 hud();if(!state.started){state.started=true;open('first')}else lock()
 return {render,input,pointer,save,blur}
}

