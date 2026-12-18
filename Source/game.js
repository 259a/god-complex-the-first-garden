import {snowline} from './snowline.js'
import {lastThaw} from './lastThaw.js'
import {sundayHill} from './sundayHill.js'
import {globeGame} from './planet.js'
let globe=null
import {residents,stash,elevation} from './art.js'
import {init,note,record,census,places,events,eventId,apply} from './life.mjs'
import {sites} from './art.js'
import {wordmark,dial,chart} from './atlas.js'
import {medals,seasons} from './records.js'
import {hour,quota,season,climate} from './world.mjs'
import {burst} from './art.js'
import {create,step,cast,chapters,costs,radius,clamp,storm,dist} from './world.mjs'
import {gl,build,hit,screen,draw} from './art.js'
const $=id=>document.getElementById(id), icons=[
'M2 12Q12 -3 22 12Q12 27 2 12ZM16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12',
'M12 22V12M12 18Q2 18 2 8Q12 8 12 18M12 14Q12 3 22 3Q22 14 12 14',
'M9 8L4 11V14L9 16L14 20V4ZM17 8Q21 12 17 16M20 5Q26 12 20 19',
'M12 2L21 6V11Q21 18 12 22Q3 18 3 11V6ZM12 7V16M8 11H16',
'M6 2C6 12 18 12 18 22M18 2C18 12 6 12 6 22M7 5H17M7 19H17M9 9H15M9 15H15',
'M15 1L4 14H11L9 23L21 9H14Z',
'M3 6H21M3 12H21M3 18H21','M3 9H7L13 4V20L7 15H3ZM17 9Q20 12 17 15M20 6Q25 12 20 18','M3 9H7L13 4V20L7 15H3ZM17 9L23 15M17 15L23 9',
'M4 3H20V21H4ZM8 3V21M12 8H17M12 12H17',
'M2 8V2H8M16 2H22V8M22 16V22H16M8 22H2V16',
'M4 12H20M14 6L20 12L14 18',
'M12 0L14 9L23 12L14 14L12 24L10 14L1 12L10 9ZM5 5L19 19M5 19L19 5M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12']
icons.push('M8 11L5 7L2 6M5 7L6 2M8 11L9 4M16 11L19 7L22 6M19 7L18 2M16 11L15 4M8 11L3 10L8 15L10 21H14L16 15L21 10L16 11Z','M3 3L10 9H14L21 3L19 13L21 15L12 22L3 15L5 13ZM4 14L10 16L12 21L14 16L20 14')
const svg=(i,n=19)=>`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[i]}"/></svg>`
const btn=(text,action,cls='',title='')=>`<button data-do="${action}" class="${cls}" title="${title}" aria-label="${title||text.replace(/<[^>]+>/g,'')}">${text}</button>`
let hintTimer,s,H,home=true,speed=1,tool=2,selected,hover,drag,view,goal,elapsed=0,fx=0,ac,master,music=0,muted=false,timer,saveKey='gc.garden.1',keys={}
let data={slots:[],badges:{},unlocked:0,best:[],save:null}
try{Object.assign(data,JSON.parse(localStorage.getItem(saveKey)))}catch{}
function store(){try{localStorage.setItem(saveKey,JSON.stringify(data))}catch{toast('Storage unavailable · keep this window open')}}
function save(){if(globe){globe.save();return}if(!home&&!s.end){stash(s);data[s.level===6?'eden':'save']=structuredClone(s);store()}}
function tone(hz,d=1,amp=.08,delay=0,type='sine'){
if(!ac||muted)return
let o=ac.createOscillator(),g=ac.createGain(),now=ac.currentTime+delay
o.type=type;o.frequency.value=hz;g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(amp,now+.045);g.gain.exponentialRampToValueAtTime(.0001,now+d);o.connect(g);g.connect(master);o.start(now);o.stop(now+d)}
function audio(){if(!ac){ac=new AudioContext();master=ac.createGain();master.connect(ac.destination);master.gain.value=muted?0:1}if(ac.state==='suspended')ac.resume()}
function chord(notes){notes.forEach((n,i)=>tone(n,2,.08,.14*i))}
setInterval(()=>{if(!ac||document.hidden)return;let base=[146.83,116.54,174.61,130.81][Math.floor(music/8)%4];if(music%8===0){tone(base/2,9,.115);tone(base,8,.045);tone(base*1.5,7,.032)}
if(music%2===0)tone(base*[2,3,4,3,2,4.5,3,1.5][music/2%8],3,.028);music++},850)
const names=['Observe','Bloom','Call','Ward','Adapt','Smite'],tips=['Select an animal or a named landmark. J opens the chronicles.','Restore food and accelerate growth for 10 seconds.','Call 5 grazers to a stone. Keep them nearby for 14 seconds.','Shield a meadow and its herd from weather for 24 seconds.','Improve frost tolerance, speed and energy in the herd.','Remove grazers in a small area to reduce competition.']
function toast(m){$('hint').classList.add('fade');$('toast').hidden=false;$('toast').innerHTML=m;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,2700)}
function controls(){$('controls').innerHTML=btn(svg(muted?8:7),'sound','',muted?'Enable sound':'Mute')+btn(svg(10),'full','','Fullscreen')+(!home?btn(svg(9),'journal','','Island chronicles')+btn(svg(6),'pause','','Pause menu'):'')}
function setHome(on){home=on;document.body.classList.toggle('home',on);$('home').hidden=!on;$('play').hidden=on;$('book').hidden=true;$('toast').hidden=true;controls()}
function menu(){
save();setHome(true);s=create();H=build(s,false);selected=hover=null
if(!$('chart')){$('home').insertAdjacentHTML('afterbegin',chart());document.querySelector('h1').innerHTML=wordmark()}
$('menu').innerHTML=btn('Explore globe','planet','prime')+btn('Sunday Hill Ranch','sundayHill','ranchTitle')+btn('Snowline Dispatch','dispatch','frostTitle')+btn('Last Thaw','thaw','frostTitle')+(data.save?btn('Continue','load'):'')+btn('Campaign','campaign')+btn('Free creation','eden')+btn('Field guide','guide')+(data.slots.some(Boolean)?btn('Timelines','slots'):'')+btn('Achievements · '+Object.keys(data.badges).length+'/'+medals.length,'medals')}
function book(title,body,label='The first garden'){$('page').scrollTop=0;$('book').hidden=false;$('page').innerHTML=`<small>${label}</small><h2>${title}</h2>${body}`}
function choose(){
book('The archipelago',chapters.slice(0,6).map(([n,d],i)=>`<hr><small>Island 0${i+1} &nbsp; ${data.best[i]?'✦ '+data.best[i]+' pts':''}</small><h3>${n}</h3><p>${d}</p>${i<=data.unlocked?btn('Begin '+n,'new'+i,'prime'):'<small>Locked</small>'}`).join('')+'<hr>'+btn('Back','close')+(data.save?'<p>Starting a new island replaces your current autosave.</p>':''),'Campaign')}
function guide(){book('Field guide',(data.last?btn('Last voyage','last'):'')+`<p><b>1 &nbsp; Call.</b> Click the ground at a gold diamond with Call selected. Follow its counter. Five grazers (eight on island four) within the circle charge the stone in 14 seconds. Call again if they drift.</p>
<p><b>2 &nbsp; Feed.</b> Bloom restores the green food patches. Well-fed adults reproduce. Offspring inherit speed and frost tolerance with small mutations. Faster grazers burn more energy.</p>
<p><b>3 &nbsp; Protect.</b> Ward a feeding ground before drought or frost. Adapt boosts the traits of nearby grazers. Preserve ivory and ember herds in the final chapter.</p>
<p><b>4 &nbsp; Conserve.</b> Essence refills over time. Each awakened stone increases recovery. Food grows slower at night and in winter. A day lasts 45 seconds. Free creation has unlimited power and no deadline.</p>
<hr><p>Observe an animal to feed, follow or guide it. Select landmark names in Observe mode for gifts. J opens the island chronicles. M opens Places. Tab opens Travel. Visit both ranches to collect milk and wool, follow workers, birds and climbers, or trade supplies for shelter.</p><p>Drag to orbit · Wheel to zoom · WASD to move · R to recenter · 1–6 powers · Space freezes time · Esc menu · H hides the interface</p>`+btn('Return','return','prime'))}
function pause(){save();book('Time stands still',`<p>Day ${1+Math.floor(s.time/45)} · ${s.herd.length} living · ${s.births} born · ${s.deaths} lost</p><p>World seed ${s.seed} · Peak herd ${s.peak}</p>`+btn('Resume','close','prime')+btn('Field guide','guide')+btn('Achievements','medals')+btn('Timelines','slots')+btn('Places','map')+btn('Chronicles','journal')+btn(data.lite?'Rich graphics':'Light graphics','quality')+(s.level===6?btn(data.quiet?'Enable events':'Quiet garden','quiet')+'<hr><small>Weather override</small>'+['Auto','Clear','Drought','Frost'].map((n,i)=>btn(n,'weather'+i,(s.weather??-1)===i-1?'on':'')).join('')+btn('Restore herds','renew'):'')+'<hr>'+btn('Restart','new'+s.level)+btn('Save & exit','menu'),chapters[s.level][0])}
function reset(){goal={x:0,z:0,y:1.5,pitch:1.06,width:Math.max(41,30*innerWidth/innerHeight),angle:0}}
function start(i,existing){
keys={};drag=null;setHome(false);s=existing?structuredClone(existing):create(i,i===6?Math.floor(Math.random()*100000):741+77*i);init(s);record(s);s.milk??=0;s.wool??=0;s.deliveries??=0;H=build(s);bakeMap();markPlaces();sceneChoice=null;follow=route=false;fx=s.time;elapsed=0;reset();view={...goal,width:goal.width*1.22};hover=selected=null;speed=1
$('marks').innerHTML=s.stones.map((_,i)=>`<div id=m${i} class=mark></div>`).join('')
$('tools').innerHTML=names.map((n,j)=>btn(`<i>${j+1}</i>${svg(j,24)}${n} ${i===6||!j?'':'<b>'+costs[j]+'</b>'}`,'tool'+j,'',tips[j])).join('')
select(2);setSpeed(1);save();hud();chord([294,440,587])
if(i===6&&!existing){travel(5);toast('Tab · Travel to a ranch or follow a life')}
if(!existing&&i!==6)book(chapters[i][0],`<p>${chapters[i][1]} You have ${chapters[i][2]} seconds.</p><hr><p><b>Call</b> is selected. Click a gold stone to draw nearby grazers. Keep ${quota(s)} inside its ring for 14 seconds. Use <b>Bloom</b> to keep them fed.</p><p>${['Two charged stones open the next island. Select Observe to visit buildings or guide a single animal.','Use Ward before drought strikes at 28 seconds. Bloom revives dry ground.','Adapt both colours before frost. Ward the largest herds and keep them fed.','Bloom near each stone. Time your Calls carefully.','Guard both lineages. You need 15 of each when time runs out.','Frost comes first. Alternate Adapt and Ward, then replenish food with Bloom.'][i]}</p>`+btn('Enter the garden','close','prime'),'Island 0'+(i+1))
}
function select(i){if(i!==0){if(follow)reset();follow=route=false;selected=null;$('inspect').hidden=true}tool=i;clearTimeout(hintTimer);$('hint').classList.remove('fade');hintTimer=setTimeout(()=>$('hint').classList.add('fade'),5500);$('hint').innerHTML=tips[i].replace('Call 5','Call '+quota(s));[...$('tools').children].forEach((b,j)=>b.classList.toggle('on',i===j))}
function setSpeed(n){speed=n;$('speed').innerHTML=[0,1,2,5].map(j=>btn(j?j+'×':'Ⅱ','speed'+j,j===n?'on':'',j?j+' times speed':'Freeze time')).join('')}
function finish(){
note(s,s.end+'. '+census(s));data.last={title:chapters[s.level][0],history:s.history};
let win=s.end==='Ascension',score=Math.floor((chapters[s.level][2]-s.time)*10+s.herd.length*12+s.power*2+s.stones.filter(b=>b.p>=1).length*500)
if(win){data.unlocked=Math.max(data.unlocked,s.level+1);data.best[s.level]=Math.max(score,data.best[s.level]||0)}
let earned=awards();data.save=null;store();chord(win?[294,370,440,587,880]:[294,220,147])
book(win&&s.level===5?'A world endures':s.end,`<p>${win?'The stones remember your work. <b>'+score+' points</b>':s.end==='Nightfall'?'Time ran out. Check the mission targets and protect your feeding grounds.':'A required lineage vanished. Protect the herd with Ward and restore its food with Bloom.'}</p><hr><p>${s.births} births · ${s.deaths} deaths · ${s.peak} peak herd</p>${earned.length?`<p>✦ ${earned.join(' · ')}</p>`:''}`+(win?btn(s.level===5?'Free creation':'Next island','new'+(s.level+1),'prime'):'')+btn('Retry','new'+s.level)+btn('Menu','menu'),chapters[s.level][0])}
function awards(){
let earned=[]
medals.forEach(([name,,check],i)=>{if(!data.badges[i]&&check(s,data)){data.badges[i]=true;earned.push(name)}})
if(earned.length){store();toast('✦ '+earned.join(' · '));chord([523,659,784])}return earned}
function timelines(){
book('Timelines','<p>Preserve an island at this moment. Returning to a memory keeps the original branch here.</p>'+[0,1,2].map(i=>{
let v=data.slots[i];return `<hr><small>Memory ${i+1}</small>${v?'<h3>'+chapters[v.level][0]+'</h3><p>'+Math.floor(v.time)+'s · '+v.herd.length+' living · Seed '+v.seed+'</p>'+btn('Return here','restore'+i):'<p>Empty</p>'}${home?'':btn(v?'Replace':'Remember','slot'+i)}`}).join('')+'<hr>'+btn('Back','return','prime'))
}
function quality(){
gl.shadowMap.enabled=!data.lite
gl.setPixelRatio(data.lite?Math.min(1,devicePixelRatio,Math.sqrt(1200000/(innerWidth*innerHeight))):Math.min(1.6,devicePixelRatio,Math.sqrt(2800000/(innerWidth*innerHeight))))
}
window.addEventListener('resize',quality);quality()
let follow=false,route=false,sceneChoice=null,spoken=false
const placeNames=['Mill','Lantern','Orchard','Dye house','Gate','Ferry']
function markPlaces(){
 $('places').innerHTML=sites.map((v,i)=>v?btn('✧ '+placeNames[i],'visit'+i,'landmark',places[i][0]):'').join('')
}
function locate(){
 $('places').hidden=tool!==0||follow||route||!!selected||view.width>59||Math.abs(view.x)>17
 if($('places').hidden)return
 let zoom=Number(getComputedStyle($('play')).zoom)||1
 for(let el of $('places').children){
 let i=+el.dataset.do.at(-1),p=sites[i],[x,y]=screen(p.x,p.y+[3.7,2.2,2.2,2.2,2.9,2.6][i],p.z)
 el.style.left=x/zoom+'px';el.style.top=y/zoom+'px'
 el.classList.toggle('spent',s.used[i]>s.time)
 }}
function report(){
 let list=s.samples,plot=[['i','#356d67'],['e','#bd511f']].map(([key,c])=>'<polyline fill="none" stroke="'+c+'" stroke-width="2.5" points="'+list.map((a,i)=>[4+i*390/Math.max(1,list.length-1),89-a[key]*.45].join(',')).join(' ')+'"/>').join('')
 book('Island chronicles','<p>'+census(s)+'</p><svg viewBox="0 0 400 94" style="width:100%"><path d="M3 3V90H397M3 45H397" stroke="#78533c55" fill="none"/>'+plot+'</svg><small style="color:#356d67">Ivory &nbsp; <b>Ember</b> · Last '+Math.round(s.time-(list[0]?.t||0))+'s</small><hr>'+btn('Return','close','prime')+btn('Read aloud','narrate')+btn('Places','map')+'<hr>'+s.history.slice().reverse().map(o=>'<p><b>'+Math.floor(o.time)+'s</b> &nbsp; '+o.line+'</p>').join(''),'Day '+(Math.floor(s.time/45)+1)+' · '+s.births+' births · '+s.deaths+' deaths')
}
function narrate(){
 let speech=window.speechSynthesis,v=speech?.getVoices().find(x=>x.localService&&x.lang.startsWith('en'))
 if(!v){$('page').insertAdjacentHTML('afterbegin','<small>No local English voice available.</small>');return}
 speech.cancel();let u=new SpeechSynthesisUtterance(s.history.slice(-4).map(a=>a.line).join(' ')+'. '+census(s));u.voice=v;u.rate=.94;speech.speak(u);spoken=true
}
function mapBook(){
 book('Island paths','<p>Visit a landmark to ask for help. Each place needs 45 seconds to recover. Use Observe to find it on the island.</p>'+sites.map((p,i)=>p?'<hr>'+btn(places[i][0],'visit'+i)+(s.used[i]>s.time?' · '+Math.ceil(s.used[i]-s.time)+'s':' · ready'):'').join('')+'<hr>'+btn('Return','close','prime'),'The first garden')
}
function encounter(i=-1){
 const place=i>=0,ev=place?places[i]:events[eventId(s)]
 sceneChoice={i,ev}
 let wait=Math.ceil(s.used[i]-s.time),options=ev.slice(2).map(([name,desc,id],j)=>btn(name,'decide'+j,j?'':'prime')+'<p>'+desc+(id==='power'?' Current essence '+Math.floor(s.power)+'/100.':'')+'</p>').join('')
 book(ev[0],'<p>'+ev[1]+'</p><hr>'+(wait>0?'<p>Ready again in '+wait+' seconds.</p>':options)+'<hr>'+btn(place?'Leave':'Let it pass',place?'close':'pass'),place?'Island paths · '+placeNames[i]:'A turning point · Time paused')
}
function resolve(j){
 if(!sceneChoice)return
 let {i,ev}=sceneChoice;sceneChoice=null
 let choice=ev[2+j],id=choice?.[2]
 if(j!==-1)apply(s,id)
 if(i<0){s.next=s.time+36;s.decisions++}
 else{s.used[i]=s.time+45;let p=sites[i];burst(p.x,p.z,1)}
 let text=ev[0]+' — '+(j===-1?'The moment passed.':choice[0]+'.')
 note(s,text);if(j!==-1){s.gifts=(s.gifts||0)+1;chord([330,494,659])}
 $('book').hidden=true;toast(text);hud();save()
}
function tickStory(was){
 record(s)
 if(storm(s)!==was)note(s,storm(s)?(climate(s)===1?'Drought reached the island.':'Frost covered the meadows.'):'The skies cleared.')
 if(s.time%45===0)note(s,seasons[season(s)]+' began with '+s.herd.length+' grazers.')
 if(s.time>=s.next&&!s.end&&!$('ui').hidden){
 if(s.level===6&&data.quiet){s.next=s.time+36;return false}
 chord([392,523,659]);encounter();return true}
 return false
}
function creaturePanel(a){
 let box=$('inspect')
 if(!a||tool!==0){box.hidden=true;return}
 if(box.dataset.id!==String(a.id)||box.hidden){
 box.dataset.id=a.id;box.hidden=false
 box.innerHTML='<small id="who"></small><h3 id="act"></h3><p id="traits"></p>'+btn('Follow','follow')+btn('Guide','guideTo')+'<br>'+btn('Feed · 5','feed')+btn('Release','dismiss')
 }
 $('who').textContent=(a.k?'Ember':'Ivory')+' #'+a.id+' · Gen. '+a.g
 $('act').textContent=route?'Pick a meadow':a.activity||'Resting'
 $('traits').innerHTML='Age '+(a.age|0)+' · Energy '+Math.max(0,a.e|0)+'%<br>Speed '+a.speed.toFixed(2)+' · Frost '+(a.cold*100|0)+'%<br>'+(a.parent?'Parent #'+a.parent:'Founder')+' · '+s.herd.filter(b=>b.parent===a.id).length+' living young'
 let f=box.querySelector('[data-do=follow]');f.textContent=follow?'Unfollow':'Follow';f.setAttribute('aria-label',f.textContent)
}
let atlasImage=''
const stops=[['West ranch',-24,5.6,26],['First garden',0,2,42],['East ranch',24,5.6,26],['Summit',0,-6,17],['Bird isle',0,-20,16],['Whole map',0,-3,88]]
function travel(i){
 let [,x,z,w]=stops[i]
 follow=route=false;selected=null;$('inspect').hidden=true
 Object.assign(goal,{x,z,y:i===3?6:1.5,width:Math.max(w,w*innerWidth/innerHeight*.53),pitch:i===3?.82:1.05,angle:0})
 select(i===1?2:0);if(i!==1)$('hint').classList.add('fade');$('book').hidden=true
}
function bakeMap(){
 let c=document.createElement('canvas');c.width=460;c.height=282
 let g=c.getContext('2d')
 for(let i=0;i<460;i+=2)for(let j=0;j<282;j+=2){
 let y=elevation((i-230)/6,(j-166)/6)
 g.fillStyle=y<-.95?'#14485a':y<.08?'#33827d':y<.5?'#ebc07d':y<1.5?'#a7ab54':y<2.6?'#557e45':y<4.8?'#836b4e':'#fff3ce';g.fillRect(i,j,2,2)}
 g.strokeStyle='#ffe9af';g.setLineDash([4,4]);g.beginPath();g.moveTo(86,202);g.lineTo(230,182);g.lineTo(374,202);g.moveTo(230,182);g.lineTo(230,46);g.stroke()
 atlasImage=c.toDataURL()
}
function atlasBook(){
 let focus=['cow','sheep','Farmer','Mountaineer','bird']
 let pins=stops.slice(0,5).map(([name,x,z],i)=>'<button class="pin" style="left:'+((230+6*x)/4.6)+'%;top:'+((166+6*z)/2.82)+'%" data-do="go'+i+'">'+name+'</button>').join('')
 book('The living coast','<div id="landchart"><img alt="Map of the archipelago" src="'+atlasImage+'">'+pins+'</div>'+btn('Whole map','go5')+btn('Places','map')+btn('Return','close')+'<hr><small>Follow a life</small>'+focus.map((name,i)=>btn(['Cow','Sheep','Farmer','Climber','Bird'][i],'track'+name)).join('')+'<hr><small>Stores · '+s.milk+' milk · '+s.wool+' wool</small><p>Collect milk and wool in Observe. A delivery of two each shelters both wild herds for 22 seconds.</p>'+btn('Make delivery','deliver','prime')+btn('Collect ready goods','gather'),'Travel · Tab')
}
function delivery(){
 if(s.milk<2||s.wool<2){$('page').querySelector('p').textContent='Need two milk and two wool. Try collecting ready goods or wait for the animals to produce more.';return}
 s.milk-=2;s.wool-=2;s.deliveries++;apply(s,'ivory');apply(s,'ember')
 $('book').hidden=true;note(s,'The ranches supplied milk and wool to shelter both wild herds.');toast('Both herds fed and sheltered · 22s');chord([330,494,660]);save()
}
function gather(list){
 let m=0,w=0
 for(let a of list)if(a.ready){if(a.product==='milk')m+=a.collect();else w+=a.collect()}
 if(m+w){s.milk+=m;s.wool+=w;note(s,'The ranches yielded '+m+' milk and '+w+' wool.');tone(660);save()}
 return m+w
}
function residentPanel(b){
 let el=$('inspect'),id='resident'+selected
 if(el.hidden||el.dataset.id!==id){
 el.hidden=false;el.dataset.id=id
 el.innerHTML='<small>'+b.kind+' · '+b.name+'</small><h3 id="act"></h3><p id="traits"></p>'+btn('Follow','follow')+btn('Offer food','offer')+'<br>'+(b.product?btn('Collect '+b.product,'collect')+' ':'')+btn('Release','dismiss')}
 $('act').textContent=b.activity
 $('traits').innerHTML='Energy '+Math.round(b.energy)+'%'+(b.product?'<br>'+b.product+' · '+(b.ready?'Ready':Math.floor(b.progress*100)+'%'):'')+(b.fedUntil>fx?'<br>Fed · '+Math.ceil(b.fedUntil-fx)+'s':'')
 let f=el.querySelector('[data-do=follow]');f.textContent=follow?'Unfollow':'Follow';f.setAttribute('aria-label',f.textContent)
}
function chooseResident(i,track){
 if(i<0)return
 $('book').hidden=true;select(0);selected=-1-i;route=false;follow=track;s.inspected=true
 if(track){$('hint').classList.add('fade');goal.width=10;goal.pitch=.76;goal.angle=0}
 residentPanel(residents[i])
}
function residentAction(a){
 if(a==='atlas')atlasBook()
 if(/^go[0-5]$/.test(a))travel(+a[2])
 if(a.startsWith('track')){
 let choices=residents.map((v,i)=>v.kind===a.slice(5)?i:-1).filter(v=>v>=0)
 if(choices.length)chooseResident(choices[(choices.indexOf(-selected-1)+1)%choices.length],true)
 }
 if(a==='deliver')delivery()
 if(a==='gather'){let n=gather(residents);atlasBook();$('page').querySelector('p').textContent=n?'Collected '+n+' goods. Trade two milk and two wool to protect both herds.':'Nothing ready yet. Feed livestock to speed production.'}
 const b=residents[-selected-1]
 if(!b)return
 if(a==='collect'){let n=gather([b]);toast(n?'Stores · '+s.milk+' milk · '+s.wool+' wool':'Still producing '+b.product)}
 if(a==='offer'){
 if(s.level!==6&&s.power<5)return toast('Need 5 essence')
 if(s.level!==6)s.power-=5
 b.energy=Math.min(100,b.energy+30);b.fedUntil=fx+20;toast(b.name+' received food · 20s');tone(560);s.fed=true}
}
function point(x,y){
 if(!tool&&!route){
 let best=24,index=-1
 residents.forEach((a,i)=>{
 let [u,v]=screen(a.x,(a.y??elevation(a.x,a.z))+(a.kind==='bird'?0:.42),a.z)
 let d=Math.hypot(x-u,y-v)
 if(d<best){best=d;index=i}})
 if(index!==-1)return chooseResident(index,false)}
 use(target(x,y))
}


function interact(a){
residentAction(a)
 if(spoken&&a!=='narrate'){speechSynthesis.cancel();spoken=false}
 if(a==='journal')report()
if(a==='last')book(data.last.title,data.last.history.slice().reverse().map(o=>'<p><b>'+Math.floor(o.time)+'s</b> '+o.line+'</p>').join('')+btn('Back','guide','prime'),'Last voyage')
 if(a==='narrate')narrate()
 if(a==='map')mapBook()
 if(a.startsWith('visit'))encounter(+a.at(-1))
 if(a.startsWith('decide'))resolve(+a.at(-1))
 if(a==='pass')resolve(-1)
 if(a==='quiet'){data.quiet=!data.quiet;store();pause()}
 if(a==='follow'){follow=!follow;if(follow){goal.width=12;goal.pitch=.58}else if(selected>0)reset()}
 if(a==='guideTo'){route=true;follow=false;toast('Click a meadow to guide this grazer')}
 if(a==='dismiss'){if(follow&&selected>0)reset();follow=route=false;selected=null;$('inspect').hidden=true}
 if(a==='feed'){
 let b=s.herd.find(v=>v.id===selected)
 if(!b)return
 if(s.power<5&&s.level!==6)return toast('Need 5 essence')
 if(s.level!==6)s.power-=5
 b.e=100;burst(b.x,b.z,1);s.fed=true;toast('Fed grazer #'+b.id)}
}


function action(a){
if(a==='dispatch'){audio();globe=snowline(gl,()=>{globe=null;keys={};controls()},tone,ac,master);return}
if(a==='thaw'){audio();globe=lastThaw(gl,()=>{globe=null;keys={};controls()},tone);return}
if(a==='sundayHill'){audio();globe=sundayHill(gl,()=>{globe=null;keys={};controls()},tone);return}
if(a==='planet'){audio();globe=globeGame(gl,()=>{globe=null;keys={};controls()},tone);return}
interact(a)
if(a==='quality'){data.lite=!data.lite;quality();store();pause()}
if(a==='slots')timelines()
if(/^slot[012]$/.test(a)){let i=+a[4];if(data.slots[i])book('Replace memory?','<p>The previous branch in this slot will be lost.</p>'+btn('Replace','write'+i,'prime')+btn('Cancel','slots'));else a='write'+i}
if(a.startsWith('write')){stash(s);data.slots[+a[5]]=structuredClone(s);store();timelines()}
if(a.startsWith('restore')){let v=data.slots[+a[7]];start(v.level,v);setSpeed(0);toast('Timeline restored · press Space to resume')}
if(a==='eden')book('Free creation','<p>Unlimited essence, unhurried time. Open Travel to explore two ranches, a summit and a bird colony. Change the weather or restore both herds in the pause menu. Your campaign stays saved separately.</p>'+(data.eden?btn('Continue garden','garden','prime')+'<p>A new seed replaces the garden autosave.</p>':'')+btn('New seed','new6',data.eden?'':'prime')+btn('Back','close'))
if(a==='garden')start(6,data.eden)

if(a==='medals')book('Achievements',medals.map(([name,desc],i)=>`<p style="opacity:${data.badges[i]?1:.63}"><b>${data.badges[i]?'✦':'◇'} ${name}</b><br>${desc}</p>`).join('')+btn('Return','return','prime'),Object.keys(data.badges).length+' of '+medals.length+' earned')
if(a.startsWith('weather')){s.weather=+a[7]?+a[7]-1:null;note(s,'Weather changed to '+['seasonal','clear','drought','frost'][+a[7]]+'.');$('book').hidden=true}
if(a==='renew'){note(s,'Both herds were restored.');follow=route=false;selected=null;reset();let fresh=create(6,s.seed);s.herd=fresh.herd.map(b=>({...b,id:++s.id}));s.food=fresh.food;$('book').hidden=true}

audio();tone(523,.27,.032)
if(a==='sound'){muted=!muted;master.gain.value=muted?0:1;controls()}
if(a==='full')document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
if(a==='campaign')choose()
if(a==='guide')guide()
if(a==='return')home?$('book').hidden=true:pause()
if(a==='pause')pause()
if(a==='close'){$('book').hidden=true;if(!home)select(tool)}
if(a==='menu')menu()
if(a==='load')start(data.save.level,data.save)
if(a.startsWith('new'))start(+a[3])
if(a.startsWith('tool'))select(+a[4])
if(a.startsWith('speed'))setSpeed(+a[5])
}
document.onclick=e=>{let b=e.target.closest('button');if(b)action(b.dataset.do)}
function target(x,y){
if(tool>0)for(let b of s.stones){
let [u,v]=screen(b.x,H(b.x,b.z)+1.7,b.z)
if((Math.abs(x-u)<38&&y<v+22&&y>v-85)||(()=>{let box=$('m'+s.stones.indexOf(b)).getBoundingClientRect();return x>=box.left&&x<=box.right&&y>=box.top&&y<=box.bottom})())return {x:b.x,z:b.z}}
return hit(x,y)}
function use(p){
if(!p)return toast('Choose dry land')
if(Math.abs(p.x)>17||p.z< -13){if(tool===0)return toast('Click a resident or open Travel');return toast('Use Observe here · R returns to the garden')}
if(!tool&&route){let animal=s.herd.find(a=>a.id===selected);if(animal){if(H(p.x,p.z)>2.8)return toast('Choose a lower meadow');animal.order={...p,until:s.time+18};burst(p.x,p.z,2);route=false;toast('Grazer #'+selected+' is on the move');return}}
if(!tool){let a=s.herd.reduce((q,b)=>!q||dist(b,p)<dist(q,p)?b:q,null);selected=a?.id;s.inspected=!!a;hud();return}
if(H(p.x,p.z)>2.95)return toast('Choose a lower meadow')
if(!cast(s,tool,p))return toast('Let your essence recover')
burst(p.x,p.z,tool);chord([220,330,440+tool*55]);if(tool===2)toast(s.stones.some(b=>dist(p,b)<3.2)?'Stone called · keep five grazers nearby':'Herd called · target a gold stone to activate it')}
const canvas=gl.domElement
canvas.onpointerdown=e=>{if(globe)return globe.pointer(e);if(home)return;audio();canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,a:goal.angle,p:goal.pitch}}
canvas.onpointermove=e=>{if(globe)return globe.pointer(e);if(home)return
if(drag){let x=e.clientX-drag.x,y=e.clientY-drag.y;if(Math.hypot(x,y)>4)drag.moved=true;goal.angle=drag.a-x*.006;goal.pitch=clamp(drag.p+y*.006,.35,2.7);hover=null}
else hover=target(e.clientX,e.clientY)}
canvas.onpointerup=e=>{if(globe)return globe.pointer(e);if(drag&&!drag.moved&&!home&&$('book').hidden)point(e.clientX,e.clientY);drag=null}
canvas.onpointercancel=()=>drag=null
canvas.onwheel=e=>{if(globe)return globe.pointer(e);if(!home)goal.width=clamp(goal.width*Math.exp(e.deltaY*.001),7,90)}
window.onkeydown=e=>{if(globe)return globe.input(e);
let k=e.key.toLowerCase();if(e.repeat)return
if(k==='escape'){if(s.end)return;if(spoken){speechSynthesis.cancel();spoken=false}if(sceneChoice?.i===-1&&!$('book').hidden){resolve(-1);return}if((route||follow)&&$('book').hidden){route=follow=false;reset();return}if(!$('book').hidden)$('book').hidden=true;else if(!home){$('ui').hidden=false;pause()}return}
if(home)return
if(!$('book').hidden){if(k==='tab'&&$('landchart')){e.preventDefault();$('book').hidden=true}return}
keys[k]=true
if(k==='tab'){e.preventDefault();$('ui').hidden=false;atlasBook()}
if(k==='h')$('ui').hidden=!$('ui').hidden
if(k==='r'){follow=route=false;selected=null;reset();select(2)}
if(k==='j'){$('ui').hidden=false;report()}
if(k==='m'){$('ui').hidden=false;mapBook()}
if(k===' '){e.preventDefault();setSpeed(speed?0:1)}
if(+k>=1&&+k<=6)select(+k-1)}
window.onkeyup=e=>globe?globe.input(e):delete keys[e.key.toLowerCase()]
window.onblur=()=>{if(globe)return globe.blur();keys={};drag=null;if(!home&&!s.end&&$('book').hidden){setSpeed(0);toast('Time paused · Space to resume')}}
window.onpagehide=save;setInterval(save,8000)
function hud(){
let level=s.level,[name,,limit,needed]=chapters[level],left=Math.max(0,Math.ceil(limit-s.time)),hot=storm(s),count=s.stones.filter(b=>b.p>=1).length,ember=s.herd.filter(a=>a.k).length
$('mission').innerHTML=`<small>${level===6?'Sanctuary':'Island 0'+(level+1)+' • '+count+' / '+needed+' stones'}</small><h3>${name}</h3><p>${level===6?'Free creation · seed '+s.seed:chapters[level][1]}</p><small style="margin-top:7px">${seasons[season(s)]} · Day ${1+Math.floor(s.time/45)} · ${String(Math.floor(hour(s))).padStart(2,'0')}:${String(Math.floor(hour(s)%1*60)).padStart(2,'0')}</small>`+(climate(s)?`<b>${climate(s)===1?'Drought':'Frost'} ${s.weather!=null?'':(hot?'ends':'in')+' '+Math.ceil((hot?45:28)-s.time%45)+'s'}</b>`:'')
let time=level===6?Math.floor(s.time)+'s':Math.floor(left/60)+':'+String(left%60).padStart(2,'0')
$('watch').innerHTML=dial(hour(s),time)
let stat=(label,num,col,icon)=>`<span style="color:${col}">${svg(icon,18)}${num}<small>${label}</small></span>`
$('stats').innerHTML='<div>'+stat('Essence',level===6?'∞':Math.floor(s.power),'#ffcd66',12)+stat('Gen.',Math.max(0,...s.herd.map(a=>a.g)),'#f5e9cd',4)+'</div><div>'+stat('Ivory',s.herd.length-ember,'#fff3da',13)+stat('Ember',ember,'#ffa762',14)+'</div>'
let a=s.herd.find(a=>a.id===selected);if(selected<0&&residents[-selected-1])residentPanel(residents[-selected-1]);else creaturePanel(a)
if(tool!==0)selected=null
}
let then=performance.now(),tick=0
function frame(now){
let dt=Math.min(.16,(now-then)/1000);then=now;tick++;if(globe){globe.render(dt);requestAnimationFrame(frame);return}
if(home){fx+=dt;let a=.1*Math.sin(fx*.12)-.13,w=Math.max(49,27*innerWidth/innerHeight);view={x:-w*.164*Math.cos(a),z:w*.164*Math.sin(a),pitch:.74,width:w,angle:a}}
else{
let run=$('book').hidden&&!s.end
if(run){
let dx=(+!!keys.d-!!keys.a)*dt*goal.width*.37,dz=(+!!keys.s-!!keys.w)*dt*goal.width*.37,a=goal.angle
goal.x=clamp(goal.x+dx*Math.cos(a)+dz*Math.sin(a),-36,36);goal.z=clamp(goal.z-dx*Math.sin(a)+dz*Math.cos(a),-25,18)
elapsed+=dt*speed;fx+=dt*speed
while(elapsed>=.1&&!s.end){
let was=storm(s),n=s.stones.filter(b=>b.p>=1).length;step(s,H);elapsed-=.1
if(n<s.stones.filter(b=>b.p>=1).length){note(s,'A stone awakened. '+(n+1)+' now shine.');toast('Stone awakened · essence recovery increased');chord([440,587,880])}
if(tickStory(was))break
if(selected>0&&!s.herd.some(a=>a.id===selected)){note(s,'Grazer #'+selected+' died.');toast('Grazer #'+selected+' died');if(follow)reset();route=follow=false;selected=null}
if(s.end){$('ui').hidden=false;finish()}}
}
if(follow){let animal=selected<0?residents[-selected-1]:s.herd.find(a=>a.id===selected);if(animal){goal.x=animal.x;goal.z=animal.z;goal.y=(animal.y??elevation(animal.x,animal.z))+.35}}
for(let k in goal)view[k]+=(goal[k]-view[k])*(1-Math.exp(-dt*8))
if(tick%6===0){hud();if(!s.end)awards()}}
draw(s,fx,view,hover,radius[tool],storm(s)?climate(s)===1?-1:1:0,!home,selected)
if(!home){locate();$('marks').hidden=follow||view.width>59||Math.abs(view.x)>17||view.z< -13}
if(!home)s.stones.forEach((b,i)=>{
let el=$('m'+i),[x,y]=screen(b.x,H(b.x,b.z)+2.8,b.z),zoom=Number(getComputedStyle($('play')).zoom)||1
el.style.left=x/zoom+'px';el.style.top=y/zoom+'px'
el.classList.toggle('lit',b.p>=1);let label=b.p>=1?'✦ Awake':(b.called?(b.p*100|0)+'%':'◇ Call')+' · '+(b.n||0)+'/'+quota(s);if(el.textContent!==label)el.textContent=label})
requestAnimationFrame(frame)}
menu();requestAnimationFrame(frame)
