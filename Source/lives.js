import {clamp} from './world.mjs'
import {distance} from './geography.js'
const animalKinds=new Set('cow sheep Swift Stag Cat Dog Monkey Whale Shark Tuna Squirrel Deer Rabbit Swallow Fox'.split(' '))
export const animal=p=>animalKinds.has(p.kind)
// Growers remain present between tasks, even when their tool is inactive.
export const available=a=>a.kind==='Grower'||a.active!==false
const round=Math.round
const escape=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const hash=s=>Array.from(s).reduce((a,c)=>(Math.imul(a,31)+c.charCodeAt(0))>>>0,17)
const color=(n,d)=>Number.isFinite(n)?'#'+n.toString(16).padStart(6,'0'):d
function likeness(a){
 const p=a.portrait||a,h=hash(a.name),skin=color(p.skin,['#e29a61','#ffca83','#b86c48'][h%3]),hair=color(p.hair,'#432e33'),coat=color(p.coat,['#296b67','#b04c36','#304e68'][h%3])
 const shirt='<path fill="'+coat+'" d="M5 74L10 57 28 49H44L62 56 69 74Z"/><path fill="#ffdfa4" d="M21 52L35 61 49 52 45 49H26Z"/>'
 const face='<path fill="'+skin+'" d="M19 24H52V41L44 51H28L19 44Z"/><path fill="'+hair+'" d="M16 36V18L25 11H46L54 20V35H49L47 24 38 27 24 24 22 36Z"/><path stroke="#281e28" stroke-width="3.6" d="M29 32v5m14-5v5"/><path stroke="#863f2d" stroke-width="2" fill="none" d="M32 43q4 3 8 0"/>'
 const beard=p.beard?'<path fill="'+hair+'" d="M19 38L28 44 44 44 52 38 47 52 33 56 22 50Z"/>':''
 const hat=/Grower|Traveller|Fisher|Farmer/.test(a.kind)?'<path fill="#d88c32" d="M18 22L24 9H47L54 22H18"/><path stroke="#f8c558" stroke-width="6" d="M5 22H66"/>':''
 return '<svg aria-hidden="true" viewBox="0 0 72 72" class="cameo"><circle cx="36" cy="36" r="36" fill="#d69848"/><circle cx="49" cy="21" r="15" fill="#ffdf94"/><path fill="#577979" d="M0 44L15 32 36 48 57 34 72 42V72H0Z"/>'+(animal(a)?'<path fill="#ffedc6" d="M12 38Q28 30 41 39Q51 38 58 29L62 31Q46 51 36 47L20 55 23 47Z"/>':shirt+face+beard+hat)+'</svg>'
}
const equipment={Grower:'Hoe and seed pouch',Baker:'Bread peel',Courier:'Mail satchel',Fisher:'Fishing net',Climber:'Rope and boots',Farmer:'Field tools',Merchant:'Market ledger',Mason:'Mallet',Weaver:'Thread',Fiddler:'Fiddle',Sailor:'Compass',Carpenter:'Carving tools',Pilgrim:'Travel bundle',Traveller:'Bedroll and lantern'}
export function lives({state,button,label,node,page,observe,save,returnTo}){
 const profiles=state.profiles??={},pins=state.trackedPeople??=[]
 let rows=[],items=[],last='',current
 const id=a=>a.personId?state.globeSeed+'/'+a.personId:a.localKey||a.kind+'/'+a.name
 const pinned=a=>pins.find(p=>p.id===id(a))
 function ensure(a){
  let k=id(a),v=profiles[k]
  if(!v){
   let n=hash(k)
   v=profiles[k]={food:77+n%21,water:69+n%27,health:99,happiness:78,age:18+n%40,events:[]}
   if(Object.keys(profiles).length>340){
    const first=Object.keys(profiles).find(j=>j!==k&&!pins.some(p=>p.id===j))
    if(first)delete profiles[first]
   }
  }
  return v
 }
 function sample(a,time,elapsed,day,log){
  let v=ensure(a),act=a.activity||'Resting',dt=Math.min(12,elapsed)
  let moved=a._pos?distance(a.x,a.z,a._pos.x,a._pos.z):0
  if(elapsed>0){
   let speed=moved/elapsed
   a._speed=speed<22?speed:0
   a._pos={x:a.x,z:a.z}
   if(!a.family){
    const rest=/sleep|rest|home|camp/i.test(act)
    v.food=clamp(v.food+dt*(/meal|graz|eat|feed|lunch/i.test(act)?2.6:-(rest?.01:.021+a._speed*.005)),0,100)
    v.water=clamp(v.water+dt*(/drink|well/i.test(act)?3:-(rest?.013:.031+a._speed*.008)),0,100)
    if(!animal(a)&&(rest||/market|moored|home|lunch|break|tending stall|loading at/i.test(act))){v.water=Math.min(100,v.water+dt*.41);v.food=Math.min(100,v.food+dt*.26)}
    v.health=clamp(v.health+dt*(Math.min(v.food,v.water)<8?-.04:.008),0,100)
    v.happiness=round((v.food+v.water+v.health+(a.energy??70))/4)
   }
  }
  if(log&&v.events[0]?.[1]!==act){
   v.events.unshift([day,act]);v.events.length=Math.min(14,v.events.length)
  }
  if(pinned(a))Object.assign(pinned(a),{x:a.x,z:a.z,activity:act,name:a.name})
 }
 function metrics(a){
  let f=a.family,v=ensure(a)
  const bars=[['Energy',a.energy??f?.energy]]
  if(!animal(a))bars.push(['Health',f?.health??v.health],['Food',f?.food??v.food],['Water',f?.thirst!=null?100-f.thirst:v.water],['Mood',f?.happiness??v.happiness])
  if(a.mounted&&Number.isFinite(a.horseEnergy))bars.push(['Horse',a.horseEnergy])
  if(Number.isFinite(a.hunger))bars.push(['Hunger',a.hunger])
  if(Number.isFinite(a.fear))bars.push(['Fear',a.fear])
  if(Number.isFinite(a.stress))bars.push(['Stress',a.stress])
  return bars.filter(([,n])=>Number.isFinite(n)).map(([k,n])=>'<div class="vital"><span>'+k+'</span><meter min="0" max="100" low="24" high="60" optimum="'+(['Stress','Fear','Hunger'].includes(k)?0:100)+'" value="'+clamp(round(n),0,100)+'"></meter><b>'+round(n)+'</b></div>').join('')
 }
 function directory(actors,center,species){
  rows=actors.filter(a=>available(a)).sort((a,b)=>distance(center.x,center.z,a.x,a.z)-distance(center.x,center.z,b.x,b.z))
  const groups=[...new Set([...species,...rows.map(a=>a.kind)])].map(k=>[k,rows.filter(a=>a.kind===k)]).filter(([,a])=>a.length)
  page('Follow a life','<div id="roster"><section><input id="findLife" placeholder="Search names or roles" aria-label="Search names or roles" maxlength="48"><div id="lifeRows"></div></section><aside><small>By calling</small><div class="lifeGrid">'+groups.map(([k,r])=>button(label(k)+' <em>'+r.length+'</em>','who'+k)).join('')+'</div>'+button('Marine census','sea')+'</aside></div>','list',rows.length+' lives in reach · '+pins.length+' tracked')
  function draw(){
   let q=node('findLife').value.toLowerCase().trim()
   items=rows.filter(a=>[a.name,a.kind,label(a.kind),a.activity,a.homeTown].join(' ').toLowerCase().includes(q))
   node('lifeRows').innerHTML=(!q&&pins.length?'<small>Tracked</small>'+pins.map((p,i)=>button('★ '+escape(p.name),'lifePin'+i)).join('')+'<hr>':'')+(items.length?items.map((a,i)=>'<div class="lifeRow">'+button(likeness(a)+'<span><b>'+escape(a.name)+'</b> · '+label(a.kind)+'<i>'+escape(a.activity)+'</i></span>','lifeSee'+i)+button('POV','lifeEye'+i)+'</div>').join(''):'<p>No matching lives here.</p>')
  }
  node('findLife').oninput=draw;draw()
 }
 function inspect(a,mode,diving,sleep,day){
  const box=node('observing')
  if(!a){box.hidden=true;current=null;last='';return}
  if(a!==current){current=a;last='';sample(a,0,0,day,true)}
  if(a.family){
   let f=a.family
   a.stress=clamp((100-f.happiness)*.43+f.thirst*.24+(100-f.energy)*.2+(f.mind?.scarcity||0)*.13,0,100)
   a.emotion=f.sleeping?'At rest':a.stress>53?'Stressed':f.happiness>80?'Joyful':f.happiness<30?'Low spirits':f.working?'Focused':'Content'
  }
  const f=a.family,v=ensure(a),self=a.kind==='Traveller',marine=['Whale','Shark','Tuna'].includes(a.kind)
  const key=[id(a),a.name,f?.age,mode,!!pinned(a),!!sleep,diving,!!a.mounted,!!a.tubeReady,!!a.tubing,!!a.angling].join('|')
  box.hidden=false
  if(last!==key){
   last=key
   box.innerHTML='<header>'+likeness(a)+'<div><small>'+label(a.kind)+(animal(a)?'':' · '+(f?.age??a.kin?.age??v.age)+' yrs')+'</small><h3>'+escape(a.name)+'</h3></div>'+button('×','release','quitLife')+'</header><strong id="jobNow"></strong><div id="whyNow"></div><div id="bars"></div><nav>'+button(mode==='eyes'?'Third person':'POV','eyes','eyeBtn')+(marine?button(diving?'Surface':'Dive','dive'):'')+(self?button(sleep?'Wake up':'Sleep','camp'):button('Next','next'))+button('Journal','lifeBook')+'</nav>'+(self?(sleep?'':'<footer>'+(a.tubing?'':button(a.mounted?'Dismount':'Ride','ride'))+(!a.mounted?button(a.tubing?'Pack tube':a.tubeReady?'Cancel tube':'Tube','tube'):'')+(!a.mounted&&!a.tubing?button(a.angling?'Reel in':'Fish','fish'):'')+'</footer>'):'<footer>'+button(pinned(a)?'★ Tracked':'☆ Track','lifeTrack')+button('All lives','browseLives')+'</footer>')
   box.querySelector('.quitLife').setAttribute('aria-label','Leave')
  }
  node('jobNow').textContent=a.activity||'Resting'
  node('whyNow').textContent=[a.emotion,a.destination?a.destination:a.reason||f?.decision||a.homeTown,Number.isFinite(a._speed)?a._speed.toFixed(1)+' m/s':''].filter(Boolean).join(' · ')
  node('bars').innerHTML=metrics(a)
 }
 function journal(a){
  let v=ensure(a),f=a.family,home=a.homeTown||(Math.hypot(a.x,a.z)<190?'Aster':'Wilderness')
  const line=(title,detail)=>detail?'<div class="entry"><b>'+title+'</b> '+escape(detail)+'</div>':''
  const kin=f?.kin||[]
  page(escape(a.name),'<div id="lifePage"><section>'+likeness(a)+line('Now',a.activity)+line('Feeling',a.emotion)+(a.household?line('Family',a.household.name)+line('Bond',String(a.kin.bond))+button('Follow '+a.household.name,'lifeParent'):'')+line('Successful hunts',a.kind==='Fox'?String(a.kills||0):'')+line('Destination',a.destination)+line('Intent',f?.mind?.intent||f?.decision||a.drive||a.reason)+line('Focus',f?.mind?.focus)+line('Household ties',f?.mind?f.mind.attachment+' attachment · '+f.mind.trust+' trust':'')+line('Landed',a.kind==='Traveller'?(state.fishing?.landed||0)+' fish':'')+line('Equipment',equipment[a.kind])+line('In your pack',a.kind==='Traveller'?state.hold.map((n,i)=>n+' '+['fish','grain','cloth'][i]).join(' · '):'')+line('Finances',f?f.coins+' coins · '+f.income+' earned':a.kind==='Traveller'?state.purse+' coins':'')+line('Work',f?f.produced+' produced'+(f.enterprise?' · business owner':''):'')+line('Nature',f?.trait)+metrics(a)+'</section><section>'+(f?'<small>Family · generation '+(f.generation||1)+'</small><h4>'+escape(a.name)+'</h4>'+kin.map((k,i)=>line('└ '+escape(k.role),k.name+' · '+k.age+(k.bond!=null?' · '+k.bond+' bond':'')+(k.skill?' · '+k.skill+' skill':''))+(k.age>=6?button('Follow '+k.name,'lifeKin'+i):'')).join('')+line(f.bond<0?'Rival':'Friend',a.friendName? a.friendName+' · '+round(f.bond)+' bond':'')+(a.friendName?button('Visit '+escape(a.friendName),'lifeFriend'):'')+'<hr>':'')+'<small>Life history</small>'+(f?.memories||[]).map(e=>'<p>'+escape(e)+'</p>').join('')+v.events.map(([when,what])=>line(escape(when),what)).join('')+'</section></div>'+button('Return','close','prime'), 'journal',label(a.kind)+' · '+escape(home))
 }
 function action(k,selected,actors){
  if(k.startsWith('lifeEye')||k.startsWith('lifeSee')){let a=items[+k.slice(7)];if(a&&available(a))observe(a,k.startsWith('lifeEye'));return}
  if(k.startsWith('lifePin')){let p=pins[+k.slice(7)],a=actors.find(q=>id(q)===p?.id&&available(q));if(a)observe(a);else if(p)returnTo(p);return}
  if(!selected)return
  let a=selected
  if(k==='lifeParent'||k.startsWith('lifeKin')){
   let relative=actors.find(q=>q.active!==false&&(k==='lifeParent'?q.family===a.household:q.kin===a.family.kin[+k.slice(7)]))
   if(relative)observe(relative)
   else if(a.household)returnTo({seed:state.globeSeed,city:a.cityId,id:state.globeSeed+'/city:'+a.cityId+':'+a.household.id%12,name:a.household.name})
   else if(a.family?.kin?.[+k.slice(7)]){let c=a.cityId;returnTo({seed:state.globeSeed,city:c,id:state.globeSeed+'/kin:'+c+':'+a.family.id+':'+a.family.kin[+k.slice(7)].name,name:a.name})}
   return
  }
  if(k==='lifeFriend'){let friend=actors.find(b=>b.cityId===a.cityId&&b.name===a.friendName);if(friend)observe(friend)}
  if(k==='lifeBook')journal(a)
  if(k==='lifeTrack'){
   let p=pinned(a)
   if(p)pins.splice(pins.indexOf(p),1)
   else {pins.unshift({id:id(a),seed:state.globeSeed,name:a.name,x:a.x,z:a.z,city:a.cityId,activity:a.activity});pins.length=Math.min(12,pins.length)}
   save();last=''
  }
 }
 return {directory,inspect,action,id,sample,pinned}
}

