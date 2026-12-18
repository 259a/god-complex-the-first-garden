import {map,fresh,clock,interaction,act,build,works,jobs,step,home} from './whiteout.mjs'
import {landscape} from './thawView.js'
import {dist,clamp} from './world.mjs'
const KEY='gc.lastThaw.1'
const button=(id,text)=>'<button data-frost="'+id+'">'+text+'</button>'
const supply=s=>'Food '+s.food+'　Wood '+s.wood+'　Fuel '+Math.ceil(s.fuel)+'　Meds '+s.med+'　Ammo '+s.ammo
export function lastThaw(gl,exit,tone){
 let s=fresh(),existing=false
 try{const prev=JSON.parse(localStorage.getItem(KEY));if(prev?.p){s=prev;existing=true}}catch{}
 let view=landscape(gl,s),keys={},panel='',zoom=11,until=0,msg='',timer=0,alive=true,auto=0
 const ui=document.createElement('div');ui.id='lastThaw';document.body.classList.add('universe');document.body.append(ui)
 ui.innerHTML='<div id="ltHud"></div><div id="ltVeil"><section id="ltPanel"></section></div>'
 const hud=ui.firstChild,veil=ui.lastChild,paper=veil.firstChild
 function notify(text){msg=text;until=s.t+3;timer=0}
 const save=()=>{if(alive&&s.started)try{localStorage.setItem(KEY,JSON.stringify(s))}catch{notify('Save unavailable')}}
 function camp(text=''){
  const near=dist(s.p,home)<10
  return '<label>EMBER LODGE　/　'+Math.ceil(s.base)+'% intact</label><h2>Night watch</h2><p>'+supply(s)+'</p><p>'+(text||(near?'Build at the lodge. Select a job to cycle roles.':'Return within 10 m of the fire to build.'))+'</p>'+
   works.map(([n,c,d],i)=>button('build'+i,'<b>'+n+' · '+(i?s[n.toLowerCase()]?'Built':c+' wood':s.wall+'/90 · '+c+' wood')+'</b><small>'+d+'</small>')).join('')+
   '<label>CREW　/　'+s.crew.length+'</label>'+(s.crew.map((u,i)=>button('job'+i,u.name+'　→　'+jobs[u.job]+'　↻')).join('')||'<p>Search a town cache, then press E again to share food and recruit.</p>')+
   '<p>Guards shoot. Builders repair and gather wood. Medics heal you. Growers supply food. Scouts recover ammo and fuel.</p>'
 }
 function chart(){
  const rect=({x,z,w,d})=>'<rect x="'+(x-w/2)+'" y="'+(z-d/2)+'" width="'+w+'" height="'+d+'"/>'
  const targets=[...s.sites,s.car,{x:-18,z:28}]
  const b=targets[s.dest]
  let point=s.p,route=point.x+','+point.z
  for(let i=0;i<55&&dist(point,b)>.7;i++){
   const q=map.route(point,b)
   if(dist(point,q)<.1)break
   point=q;route+=' '+q.x+','+q.z
  }
  return '<svg id="ltPlan" viewBox="-96 -91 192 182" aria-label="County map"><g fill="#466270">'+map.blocks.map(rect).join('')+'</g><g fill="#81949b">'+map.cars.map(a=>rect({...a,w:a.a?4:2,d:a.a?2:4})).join('')+'</g><polyline fill="none" stroke="#ffd283" stroke-width="1.1" stroke-dasharray="2 1" points="'+route+'"/>'+s.dead.map(a=>'<circle fill="#ff5455" r="1.4" cx="'+a.x+'" cy="'+a.z+'"/>').join('')+targets.map((a,i)=>'<g data-frost="route'+i+'" transform="translate('+a.x+' '+a.z+')"><circle r="3.1" fill="'+(i===s.dest?'#ffad59':'#bfdfdc')+'"/><text y="'+(i===6?9:-5)+'" text-anchor="middle">'+(a.name|| (i===6?'Pickup':'Wheat'))+'</text></g>').join('')+'<circle r="2" stroke="#0e212c" stroke-width=".6" fill="#4bffbb" cx="'+s.p.x+'" cy="'+s.p.z+'"/></svg>'
 }
 function open(id='',text=''){
  keys={};panel=id;timer=0;veil.hidden=!id;hud.hidden=!!id
  if(!id)return
  ui.classList.toggle('mapping',id==='map')
  let body='',tail=button('go','Return　 /　Esc')
  if(id==='title'||id==='pause'||id==='end'||id==='reset'){
   const first=id==='title',end=id==='end',reset=id==='reset'
   body='<label>THE FIRST GARDEN　 /　 03</label><h1>LAST<br>THAW<span>✳</span></h1><p>'+(reset?'Erase this expedition and start three days before the storm?':end?s.end+' · '+s.kills+' infected stopped.':first?'You remember dying here. The clock has rolled back three days. You have 90 seconds before the first whiteout.':'The valley is on hold.')+'</p>'+
    '<p>Find two survivors, retrieve the coil from Relay 9 and build a radio. Hold Ember Lodge through five nights. Clear the dead and return home.</p>'
   tail=reset?button('restart','Start over')+button('cancel','Keep expedition'):
    (end?'':button('go',first&&!existing?'Wake up　 /　72 hours earlier':'Continue'))+button('guide','Field notes')+button('models','3D model collection')+(s.started?button('reset','Rewind expedition'):'')+button('quit','Save & exit')
  }else if(id==='models'){
   body='<label>WINTER ARCHIVE</label><h2 id="ltModel"></h2><div class="pair">'+button('prev','← Previous')+button('next','Next →')+'</div>'
   tail=button('back','Back')
  }else if(id==='guide'){
   body='<label>FIELD NOTES</label><h2>Before the snow</h2><p>WASD move · Shift sprint · wheel zoom. E searches nearby gold markers. E again recruits for one ration. Enter marked buildings through the south door for extra supplies. F enters or parks the pickup. Steer with WASD and brake with Space. M sets a route.</p><p>Hold Space or left mouse to target the nearest infected. Close range uses melee. H spends a med kit. Fuel powers heat and travel. Rations are consumed at dawn when caches refill.</p><p>B opens the shelter roster. Build near the fire. Harvest wheat with E south of the lodge after building the glasshouse. Unspent fuel warms you near camp. If stranded, walk home.</p><p>Night lasts 36 seconds. Cold accelerates in a blizzard. Protect both your health and the lodge.</p>'
   tail=button('back','Back')
  }else if(id==='base')body=camp(text)
  else if(id==='map'){
   body=chart()+'<label>COUNTY DISPATCH　 /　 M</label><h2>Choose a route</h2><p>Green marks you. Red marks infected. The dotted line shows your walking route.</p>'+[...s.sites,{...s.car,name:'Pickup'},{x:-18,z:28,name:'Wheat plot'}].map((b,i)=>button('route'+i,b.name+' · '+Math.round(dist(s.p,b))+' m<small>'+bearing(b)+'　'+(b.kind?(b.stock?b.item:'searched')+(!b.joined&&i?' · '+b.who:''):i===6?'vehicle':'glasshouse')+'</small>')).join('')
  }
  paper.innerHTML=body+tail;paper.scrollTop=0;ui.classList.toggle('archive',id==='models')
 }
 function bearing(b){return ['↓ S','↘ SE','→ E','↗ NE','↑ N','↖ NW','← W','↙ SW'][(Math.round(Math.atan2(b.x-s.p.x,b.z-s.p.z)*4/Math.PI)+8)%8]}
 function work(){
  const f=view.farm,prior=s.garden.harvests
  const result=f.use(0)
  if(prior<s.garden.harvests){s.food+=6;f.use(0);return 'Wheat harvest · +6 food'}
  return result
 }
 function command(k){
  if(k==='quit'){save();alive=false;view.dispose();ui.remove();document.body.classList.remove('universe');exit();return}
  if(k==='back'||k==='cancel')return open(s.end?'end':s.started?'pause':'title')
  if(k==='prev'||k==='next'){view.cycle(k==='next'?1:-1);return}
  if(['models','guide','reset'].includes(k))return open(k)
  if(k==='restart'){view.dispose();s=fresh();view=landscape(gl,s);until=0;zoom=11;k='go'}
  if(k==='go'){s.started=true;open();save();return}
  if(k.startsWith('job')){
   const u=s.crew[+k.slice(3)];u.job=(u.job+1)%jobs.length;save();return open('base',u.name+' · '+jobs[u.job])
  }
  if(k.startsWith('build')){
   const result=dist(s.p,home)<10?build(s,+k.slice(5)):'Return to the lodge first'
   save();return open('base',result)
  }
  if(k.startsWith('route')){s.dest=+k.slice(5);open();save();return}
  if(panel)return
  if(k==='b'||k==='m')return open(k==='b'?'base':'map')
  if(k==='e'){
   const op=interaction(s)[0]
   if(op==='camp')return open('base')
   if(op==='crop'){notify(work());save();return}
  }
  const result=act(s,k)
  if(result){if(k==='e'&&s.dest===0&&!s.sites[0].stock&&s.crew.length===0)s.dest=1;notify(result);tone(420,.13,.03);save()}
 }
 ui.onclick=e=>{e.stopPropagation();const b=e.target.closest('[data-frost]');if(b)command(b.dataset.frost)}
 function blur(){keys={};if(!panel)open('pause')}
 function input(e){
  const k=e.key.toLowerCase()
  if(k===' ')e.preventDefault()
  if(e.type==='keyup'){delete keys[k];return}
  if(e.repeat)return
  if(k==='escape'){
   if(!panel)blur()
   else if(['models','guide','reset'].includes(panel))command('back')
   else if(!['title','end'].includes(panel))open()
   return
  }
  if(panel){if(k==='b'&&panel==='base'||k==='m'&&panel==='map')open();return}
  keys[k]=true
  if(['b','m','e','f','h'].includes(k))command(k)
 }
 function pointer(e){
  if(panel)return
  if(e.type==='wheel')zoom=clamp(zoom*Math.exp(e.deltaY*.001),5,25)
  if(e.type==='pointerdown'&&e.button===0){gl.domElement.setPointerCapture(e.pointerId);keys.fire=true}
  if(e.type==='pointerup')keys.fire=false
 }
 function render(delta){
  if(panel==='models'){paper.querySelector('#ltModel').textContent=view.preview(delta);return}
  const dt=panel?0:Math.min(delta,.18)
  if(dt){
   for(let left=dt;left>0&&!s.end;left-=.035)step(s,Math.min(left,.035),keys,notify,(a,b,gun)=>{view.fx(a,b,gun);tone(gun?110:70,.085,.042)},work)
   if(s.end){save();open('end')}
   if((auto+=dt)>5){auto=0;save()}
  }
  const c=clock(s)
  view.draw(dt,c,zoom,keys)
  if(panel||(timer-=dt)>0)return
  timer=.1
  const dest=s.sites[s.dest]||(s.dest===6?s.car:{x:-18,z:28})
  const way=s.ride?dest:map.route(s.p,dest)
  const name=dest.name||(s.dest===6?'Pickup':'Wheat')
  const hint=interaction(s),near=dist(s.car,s.p)<4
  const action=s.dead.length&&dist(s.p,home)<10?'Hold Space · '+s.dead.length+' infected left':hint[0]?'E　'+hint[1]:hint[1]
  hud.innerHTML='<header><label>'+(c.day<0?'D '+c.day:c.night?'NIGHT '+c.day:'DAY '+c.day)+'</label><b>'+(c.night?'Dawn':c.storm?'Whiteout':'Nightfall')+' in '+c.left+'s</b><small>'+supply(s)+'</small></header>'+
   '<aside>'+button('m',bearing(way)+'　'+name+'　'+Math.round(dist(s.p,dest))+' m')+'<small>Rescued '+Math.min(2,s.crew.length)+'/2　·　'+(s.radio?'On air':s.coil?'Build radio':'Find coil')+'　·　'+c.dawns+'/5 nights</small></aside>'+
   '<footer><label>HP '+Math.ceil(s.hp)+'　 HEAT '+Math.ceil(s.heat)+'　 LODGE '+Math.ceil(s.base)+'　 WALL '+s.wall+'</label><b>'+((until>s.t?msg:action)+(near?'　 F '+(s.ride?'Park':'Drive'):''))+'</b><small>WASD Move　 Shift Run　 Space '+(s.ride?'Brake':'Attack')+'　 H Heal　 B Build & crew　 M Routes　 Esc Pause</small></footer>'
  ui.classList.toggle('hurt',s.hit>0)
 }
 open(s.end?'end':'title')
 return {save,render,pointer,input,blur}
}
