import {cockpitAudio} from './cabAudio.js'
import {setup,operate,gear,rpm} from './gearbox.mjs'
import {beginMotion,progress} from './snowMotion.js'
import {prepare,objective,task,walk,rear} from './porter.mjs'
import {landscape} from './thawView.js'
import {dispatch,drive,handle,stop,atDock,price,freight,item,ice,obstacles} from './dispatch.mjs'
import {dist,clamp} from './world.mjs'
import {map} from './whiteout.mjs'
const KEY='gc.snowline.1'
const btn=(k,t)=>'<button data-run="'+k+'">'+t+'</button>'
export function snowline(gl,exit,tone,ac,master){
 let s=dispatch()
 try{const old=JSON.parse(localStorage.getItem(KEY));if(old?.delivery)s=old}catch{}
 prepare(s);setup(s)
 const view=landscape(gl,s),ui=document.createElement('div')
 document.body.classList.add('universe');ui.id='snowline';document.body.append(ui)
 ui.innerHTML='<header></header><aside></aside><footer></footer><section></section>'
 const [header,aside,footer,panel]=ui.children
 const target=document.createElement('div');target.id='cabTarget';target.hidden=true;ui.append(target)
 let pointed=null,mx=0,my=0
 function inCab(){return !mode&&s.ride&&s.camera===0&&!motion&&!back}
 function focus(){
  if(!inCab()){target.hidden=true;pointed=null;return}
  const x=locked()?0:mx,y=locked()?0:my
  pointed=view.controls.point(x,y)
  target.hidden=!locked()&&!pointed
  target.classList.toggle('hot',!!pointed)
  target.style.left=(x+1)*50+'%';target.style.top=(1-y)*50+'%'
  target.textContent=pointed?pointed.label+'  ·  '+pointed.key.toUpperCase():''
 }
 function useCab(right=false){
  if(!pointed)return
  command(pointed.key===']'&&right?'[':pointed.key)
 }
 function touch(k){
  view.controls.reach(k)
  noises.play(k,s)
 }
 let mode='',keys={},active=true,drag=null,angle=-2.29,pitch=.47,radius=8,zoom=8,msg='',ttl=0,refresh=0,last=0
 let orbit=0,tilt=.33,delay=0,back=false,hood=false
 const noises=cockpitAudio(ac,master)
 const rumble=ac.createOscillator(),volume=ac.createGain(),filter=ac.createBiquadFilter()
 rumble.type='sawtooth';filter.frequency.value=145;volume.gain.value=0
 rumble.connect(filter);filter.connect(volume);volume.connect(master);rumble.start()
 const radar=document.createElement('canvas')
 radar.width=radar.height=290;ui.append(radar)
 const ctx=radar.getContext('2d')
 function mini(v,b){
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,290,290)
  ctx.translate(145,145);ctx.scale(3.6,3.6);ctx.rotate(v.a-Math.PI);ctx.translate(-v.x,-v.z)
  ctx.fillStyle='#526975'
  for(const a of map.blocks)ctx.fillRect(a.x-a.w/2,a.z-a.d/2,a.w,a.d)
  ctx.fillStyle='#73a4bb'
  for(const [x,z,w,d] of ice)ctx.fillRect(x-w/2,z-d/2,w,d)
  ctx.fillStyle='#eb8046'
  for(const [x,z,w,d] of obstacles)ctx.fillRect(x-w/2,z-d/2,w,d)
  for(const a of map.cars)ctx.fillRect(a.x-(a.a?2:1),a.z-(a.a?1:2),a.a?4:2,a.a?2:4)
  ctx.strokeStyle='#ffbf61';ctx.lineWidth=.7;ctx.beginPath();ctx.arc(b.x,b.z,5,0,Math.PI*2);ctx.stroke()
  const r=Math.min(1,34/Math.max(1,dist(v,b)))
  ctx.fillStyle='#ffb249';ctx.beginPath();ctx.arc(v.x+(b.x-v.x)*r,v.z+(b.z-v.z)*r,1.85,0,Math.PI*2);ctx.fill()
  ctx.setTransform(1,0,0,1,145,145)
  ctx.fillStyle='#dbfff4';ctx.beginPath();ctx.moveTo(0,-16);ctx.lineTo(10,12);ctx.lineTo(0,8);ctx.lineTo(-10,12);ctx.fill()
 }
 const canvas=gl.domElement,events=new AbortController(),opt={signal:events.signal}
 let motion=null,head=0,nod=0,want=false,pending=false,free=false
 const first=()=>!mode&&(!s.ride||s.camera===0)
 const locked=()=>document.pointerLockElement===canvas
 function release(){
  want=false
  if(locked())document.exitPointerLock()
 }
 function denied(){
  pending=false
  if(want&&!locked()&&active){want=false;notify('Click to capture · drag to look')}
 }
 function capture(){
  if(!active||!first()||free)return release()
  want=true
  if(locked()||pending)return
  if(!canvas.requestPointerLock)return denied()
  pending=true
  try{canvas.requestPointerLock()?.catch(denied)}catch{denied()}
 }
 function look(dx,dy){
  if(!first()||motion||!Number.isFinite(dx+dy)||Math.abs(dx)>innerWidth||Math.abs(dy)>innerHeight)return
  if(s.ride){head=clamp(head-dx*.0034,-2.28,2.28);nod=clamp(nod+dy*.003,-.78,1.39)}
  else{s.p.a-=dx*.0034;s.pitch=clamp(s.pitch+dy*.003,-1.29,1.43)}
 }
 document.addEventListener('mousemove',e=>{if(locked()&&want)look(e.movementX,e.movementY)},opt)
 document.addEventListener('pointerlockchange',()=>{
  pending=false;drag=null
  if(locked()){if(!want||!first())release()}
  else if(want&&first()){want=false;open('pause')}
 },opt)
 document.addEventListener('pointerlockerror',denied,opt)
 function startMotion(k){
  const m=beginMotion(s,k)
  if(!m.next)return notify(m.text)
  if(m.seat&&!s.ride&&s.camera!==0)release()
  if(m.seat&&!s.ride){head=nod=0}
  m.before=s.done;motion=m;drag=null;keys={};back=false
  ui.classList.add('acting')
  tone(m.seat?136:224,.12,.038)
 }
 function animate(dt){
  const m=motion
  if(!progress(m,dt))return
  const {sites,car,p,...rest}=m.next
  Object.assign(s,rest);Object.assign(s.car,car);Object.assign(s.p,p)
  motion=null;keys={};orbit=0
  ui.classList.remove('acting')
  tone(s.done>m.before?740:m.seat?87:165,.18,.058)
  notify(m.text);save()
  if(m.seat){head=nod=0;capture()}
 }
 function save(){if(active)try{localStorage.setItem(KEY,JSON.stringify(s))}catch{msg='Storage unavailable';ttl=4}}
 function notify(text){msg=text;ttl=2.5;refresh=0}
 function hint(){
  if(!s.ride)return task(s)
  if(s.handed||!s.loaded&&s.bed)return 'F · Finish moving the second crate'
  if(s.parking)return 'H · Release handbrake'
  if(!s.ignition)return 'I · Start engine'
  if(s.health<=0)return 'Truck disabled · X for roadside service'
  if(s.gate&&s.loaded&&s.secured&&!atDock(s))return 'G · Close tailgate to drive'
  if(s.gate&&s.loaded&&!s.secured&&!atDock(s))return 'T · Secure load　 G · Close gate'
  if(atDock(s)){
   if(s.car.v>.5)return 'Space · Brake in the circle'
   if(!s.gate)return 'G · Lower tailgate'
   if(s.secured)return 'T · Release straps'
   return 'F · Step out to '+(s.loaded?'unload':'load')+' crates'
  }
  if(s.gate)return 'G · Close gate'
  if(s.manual)return 'Manual '+(s.gear<0?'R':s.gear||'N')+'　 [ / ] Shift　 W Throttle　 U Auto'
  if(s.car.reverse)return 'Reverse　·　A/D steer　 Space brake'
  return s.car.ice?'ICE　·　Ease off the throttle':s.loaded&&!s.secured?'Unsecured · Stop and press T':'W Gas　 A/D Steer　 S or R Reverse　 Space Brake'
 }
 function hud(){
  const v=s.ride?s.car:s.p,b=objective(s),d=dist(b,v)
  ui.classList.toggle('inCab',s.ride&&s.camera===0&&!back)
  ui.classList.toggle('porter',!s.ride)
  const a=v.a+(back?Math.PI:s.ride&&s.camera===0?head:0)+orbit-Math.atan2(b.x-v.x,b.z-v.z)
  mini(v,b)
  header.innerHTML='<small>SNOWLINE　 /　 RUN '+String(s.done+1).padStart(2,'0')+'</small><b>'+freight[item(s)]+'　 $'+price(s)+'</b><span>'+s.sites[s.from].name+' → '+s.sites[s.to].who+' at '+s.sites[s.to].name+'</span>'
  aside.innerHTML=!s.ride?'<small>ON FOOT　 /　 '+s.bed+' IN BED</small><b>'+(s.carry?'Carrying crate':'Hands free')+'</b><span>'+(s.carry?'E · Place at marker':'F · Enter truck')+'</span>':'<small>$'+s.cash+'　 ·　 TRUCK '+s.health+'%</small><b><em>'+(s.parking?'P':gear(s)<0?'R':s.manual?gear(s)||'N':'D'+gear(s))+'</em> '+Math.round(v.v*3.6)+' km/h</b><span>'+(!s.loaded?'Empty bed':Math.ceil(s.integrity)+'% cargo · '+(s.secured?'strapped':'loose'))+'</span>'
  footer.innerHTML='<div><i style="transform:rotate('+a+'rad)">↑</i> '+(s.ride?(s.loaded?'Deliver':'Collect')+' · '+b.name:'On foot')+'　'+Math.round(d)+' m</div><b>'+hint()+'</b><span>'+(ttl>0?msg:!s.ride?'WASD Walk　 Mouse Look　 E Handle　 F Enter':'Look down & click　 H Brake　 Z Center　 F Exit')+'</span>'
 }
 function chart(){
  const rect=({x,z,w,d})=>'<rect x="'+(x-w/2)+'" y="'+(z-d/2)+'" width="'+w+'" height="'+d+'"/>'
  return '<svg viewBox="-97 -90 194 180"><g fill="#4a6370">'+map.blocks.map(rect).join('')+'</g><g fill="#81c9da">'+ice.map(([x,z,w,d])=>rect({x,z,w,d})).join('')+'</g><g fill="#d16c3b">'+obstacles.map(([x,z,w,d])=>rect({x,z,w,d})).join('')+map.cars.map(a=>rect({...a,w:a.a?4:2,d:a.a?2:4})).join('')+'</g>'+s.sites.map(a=>'<circle cx="'+a.x+'" cy="'+a.z+'" r="3" fill="'+(a===stop(s)?'#ffb146':'#a1bbc4')+'"/><text x="'+a.x+'" y="'+(a.z-5)+'">'+a.name+'</text>').join('')+'<circle r="2" fill="#4fffcb" cx="'+s.car.x+'" cy="'+s.car.z+'"/></svg>'
 }
 function open(id='',note=''){
  target.hidden=true;pointed=null;mode=id;keys={};drag=null;refresh=0;radar.hidden=!!id;orbit=delay=0
  ui.className=id;ui.classList.toggle('acting',!!motion&&!id);panel.hidden=!id
  for(const a of [header,aside,footer])a.hidden=!!id
  if(!id){free=false;capture();return}
  release()
  const back=btn('play','Back to the road')
  if(id==='c'){
   panel.innerHTML='<small>FIELD INSPECTION　 /　 DRAG TO ORBIT　 ·　 WHEEL TO ZOOM</small><div>'+btn('g',s.gate?'G · Shut gate':'G · Lower gate')+btn('t',s.secured?'T · Unstrap':'T · Tie down')+btn('l',s.lights?'L · Lights off':'L · Lights on')+back+'</div><span>'+(note||hint())+'</span>'
   return
  }
  let page=''
  if(id==='m')page='<h2>County routes</h2>'+chart()+'<p>Green truck · gold stop · blue ice · orange obstacles</p>'+back
  else if(id==='b')page='<h2>Service bay · $'+s.cash+'</h2><p>'+(note||'Fit upgrades at a stop. Repairs are available anywhere.')+'</p>'+btn('tires','Studded tires · '+(s.tires?'Fitted':'$90'))+btn('shocks','Heavy duty dampers · '+(s.shocks?'Fitted':'$140'))+btn('rescue','Tow to sender & repair · up to $15')+back
  else page='<small>LAST THAW　 /　 RELIEF FLEET</small><h1>SNOWLINE<br>DISPATCH</h1><p>'+s.sites[s.from].name+' needs a driver. Bring '+freight[item(s)].toLowerCase()+' to '+s.sites[s.to].who+' at '+s.sites[s.to].name+'. Deliver within 45 seconds for $15 extra.</p><p>Park in the circle. G lowers the tailgate. F steps out. Follow the green marker and use E to carry each crate. Return with F, strap with T and close with G. Move the mouse to look. Z faces forward, Tab frees the cursor and V switches views.</p>'+btn('play',s.done||s.loaded?'Continue route':'Take the wheel')+btn('c','Inspect truck')+btn('m','Route map')+btn('quit','Save & exit')
  panel.innerHTML='<div class="waybill">'+page+'</div>'
 }
 function command(k){
  if(k==='quit'){release();events.abort();noises.dispose();rumble.stop();volume.disconnect();save();active=false;view.dispose();ui.remove();document.body.classList.remove('universe');exit();return}
  if(k==='tab'&&first()){
   free=locked()||pending;keys={};drag=null;capture();return
  }
  if(k==='z'&&!mode){head=nod=0;return}
  if(motion&&!mode&&k!=='escape')return
  if(!mode&&s.ride&&['h','i','j','n','y','u','[',']'].includes(k)){
   const result=operate(s,k)
   if(!/^(Stop|Slow)/.test(result))touch(k)
   notify(result);save();return
  }
  if(k==='t'&&s.handed){notify('Finish unloading first');return}
  if(k==='v'&&!mode&&s.ride){s.camera=(s.camera+1)%3;orbit=head=nod=0;free=false;capture();notify(['Cab','Chase','Hood'][s.camera]+' view');return}
  if(k==='p'&&!mode&&s.ride){s.wipers=(s.wipers+1)%3;touch(k);notify(['Wipers off','Wipers low','Wipers high'][s.wipers]);return}
  if((k==='f'||k==='e')&&!mode)return startMotion(k)
  if(k==='play')return open()
  if(k==='escape')return open(mode?'':'pause')
  if(['c','m','b'].includes(k)){
   if(k==='c'&&!s.ride)return notify('Enter the cab first')
   if(k==='c'&&s.car.v>.5&&!mode)return notify('Brake before inspecting')
   return open(mode===k?'':k)
  }
  if(k==='tires'||k==='shocks'){
   if(s[k])return
   if(!atDock(s)||s.car.v>.5)return open('b','Park at the marked stop to fit upgrades')
   const cost=k==='tires'?90:140
   if(s.cash<cost)return open('b','Need $'+(cost-s.cash)+' more')
   s.cash-=cost;s[k]=true;save();return open('b','Upgrade installed')
  }
  if(mode&&mode!=='c'&&k!=='rescue')return
  if(!['g','t','l','rescue','x'].includes(k))return
  if(k==='x'&&s.health>0)return open('b')
  if(k==='g'&&s.gate&&(s.handed||!s.loaded&&s.bed)){notify('Finish both crates first');return}
  if(!s.ride&&s.carry&&s.loaded&&k==='g'){notify('Deliver the crate before closing');return}
  if(!s.ride&&['g','t'].includes(k)&&dist(s.p,rear(s))>2.5)return notify('Move closer to the tailgate')
  if(k==='rescue'||k==='x'){
   if(s.carry||s.handed||s.bed===1){if(mode)open('b','Finish this transfer first');else notify('Finish this transfer first');return}
   s.ride=true
  }
  const old=s.done,result=handle(s,k==='x'?'rescue':k)
  if(!result)return
  if(s.ride&&['l','g','t'].includes(k)&&!/^(Brake|Load)/.test(result))touch(k)
  tone(s.done>old?740:240,.18,.03);notify(result);save()
  if(mode==='c')open('c',result)
  else if(k==='rescue')open()
 }
 ui.onclick=e=>{e.stopPropagation();const b=e.target.closest('[data-run]');if(b)command(b.dataset.run)}
 function input(e){
  const k=e.key.toLowerCase()
  if(k===' '||k==='tab'&&!mode||k.startsWith('arrow'))e.preventDefault()
  if(e.type==='keyup'){delete keys[k];return}
  if(e.repeat)return
  if(k==='e'&&inCab()&&pointed){useCab();return}
  keys[k]=true;command(k)
 }
 canvas.addEventListener('contextmenu',e=>e.preventDefault(),opt)
 function pointer(e){
  if(inCab()){
   if(!locked()){mx=e.clientX/innerWidth*2-1;my=1-e.clientY/innerHeight*2}
   if(e.type==='pointerdown'){
    focus()
    if(pointed){useCab(e.button===2);return}
   }
  }
  if(first()&&e.type==='pointerdown'&&!locked()){free=false;capture()}
  if(locked()||motion)return
  if(e.type==='wheel'){
   if(mode==='c')radius=clamp(radius*Math.exp(e.deltaY*.001),5,13)
   else zoom=clamp(zoom*Math.exp(e.deltaY*.001),5.1,13)
  }
  if(mode&&mode!=='c')return
  if(e.type==='pointerdown'){drag=[e.clientX,e.clientY];gl.domElement.setPointerCapture(e.pointerId)}
  else if(e.type==='pointermove'&&drag){
   const dx=e.clientX-drag[0],dy=e.clientY-drag[1]
   if(mode==='c'){angle-=dx*.01;pitch=clamp(pitch+dy*.008,.08,1.4)}
   else if(first())look(dx,dy)
   else{orbit-=dx*.008;tilt=clamp(tilt+dy*.004,.14,.8);delay=1.6}
   drag=[e.clientX,e.clientY]
  }else if(e.type==='pointerup')drag=null
 }
 function render(dt){
  volume.gain.setTargetAtTime(mode||!s.ride||!s.ignition?0:.018+.002*s.car.v,ac.currentTime,.08)
  rumble.frequency.setTargetAtTime(25+rpm(s)*.015,ac.currentTime,.09)
  if(mode==='c'){view.inspect(s,angle,pitch,radius,dt);return}
  if(!mode){
   if(motion)animate(dt)
   else if(!s.ride){for(let t=dt;t>0;t-=.02)walk(s,keys,Math.min(.02,t))}
   else for(let t=dt;t>0;t-=1/100)drive(s,Math.min(.01,t),keys,text=>{notify(text);tone(68,.25)})
   if((last+=dt)>4){last=0;save()}
   back=s.ride&&(!!keys.q||s.camera!==0&&!!s.car.reverse&&s.car.signed<-.32)
   if(!drag&&(delay-=dt)<0)orbit*=Math.exp(-dt*5)
   ttl-=dt
   if((refresh-=dt)<=0){refresh=.08;hud()}
  }
  const title=mode==='title'
  view.draw(mode?0:dt,{keys,motion:mode==='title'?null:motion,head,nod,night:s.t%150<78,storm:s.t%150>125,cab:s.camera===0,walking:keys.w||keys.s||keys.a||keys.d,hood:!title&&s.camera===2,back:!title&&back,orbit:title?-.7:orbit,pitch:title?.25:tilt,drag,title},title?6.3:zoom,keys)
  focus()
 }
 open('title')
 return {render,pointer,input,save,blur(){keys={};drag=null;if(!mode)open('pause')}}
}
