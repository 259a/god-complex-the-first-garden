import {distance,coords} from './geography.js'
const fmt=n=>Math.round(n).toLocaleString('en-US')
export function council(civ,atlas,{button,page,node,relocate,save}){
 const {cities,routes,realms}=civ
 let id=0,tab=0
 function nearest(x,z){let best=Infinity
 for(let c of cities){let d=distance(c.x,c.z,x,z);if(d<best){best=d;id=c.id}}return cities[id]}
 function refresh(){
 const c=cities[id],r=realms[c.region]
 const total=k=>fmt(cities.reduce((a,b)=>a+b[k],0))
 node('sums').textContent=realms.length+' lands  ·  '+cities.length+' settlements  ·  '+total('pop')+' people  ·  '+total('wild')+' animals  ·  '+fmt(civ.delivered)+' goods delivered'
 node('counts').textContent=fmt(c.pop)+' people   ·   '+fmt(c.mood)+'% happy   ·   '+fmt(c.coins)+' coins   ·   '+fmt(c.wild)+' animals'
 node('stores').textContent=Object.entries(c.goods).map(([k,v])=>fmt(v)+' '+k).join('   ·   ')
 const ledger=node('ledger')
 if(tab===0)ledger.innerHTML=c.links.map(i=>{let l=routes[i],a=cities[l.from],b=cities[l.to],to=a===c?b:a
 return '<div>'+button(to.name,'city'+to.id)+' <span>'+l.type+' '+(a===c?'→':'←')+' '+(l.cargo?l.cargo+' '+l.resource:'empty')+' · '+Math.ceil(l.duration-l.age)+'s</span></div>'}).join('')+'<p>'+c.births+' births · '+c.arrivals+' arrivals · '+r.towns.length+' settlements in '+r.name+'</p>'
 if(tab===1)ledger.innerHTML=c.households.map((f,i)=>'<div>'+button(f.name,'citizen-'+c.id+'-'+i)+' '+f.job+' · '+f.activity+' · '+fmt(f.energy)+'% energy</div>').join('')
 if(tab===2)ledger.innerHTML='<p>'+civ.season+' · '+fmt(c.ecology.prey)+' grazers and small animals · '+fmt(c.ecology.predators)+' predators · '+fmt(c.ecology.incoming)+' migrated in</p>'+civ.events.map(e=>'<div>'+e.msg+'</div>').join('')
 }
 function open(i=id,message=''){
 id=i;let c=cities[id],realm=realms[c.region]
 page(c.name,'<div id="sums"></div><div class="council"><div><div id="plates"></div><div class="navLands">'+button('‹ Previous','realmPrev')+button('Visit '+c.name+' →','visit','prime')+button('Next land ›','realmNext')+'</div>'+button('Visit a home','houseVisit')+'<p>Pick a port on the map. Gold marks ships on passage. Follow a road to reach the smaller towns.</p></div><div><b>'+['Port city','Market town','Village'][c.rank]+' · '+c.biome+' · '+coords(c.x,c.z)+'</b><p id="counts"></p><p id="stores"></p><div>'+['Routes','Households','World news'].map((s,n)=>button(s,'ledger'+n,tab===n?'prime':'')).join('')+'</div><div id="ledger"></div><b>Town council · '+['No project','Orchard planted','Habitat protected'][c.project]+'</b><div>'+button('Orchard · 80','fund1')+button('Reserve · 80','fund2')+button('Festival · 35','fund3')+'</div><small>'+(message||'Spend local coins to grow food, shelter wildlife or lift spirits.')+'</small></div></div>','civil',realm.name+'   /   '+(realm.id+1)+' of '+realms.length)
 node('plates').append(atlas.canvas)
 atlas.canvas.onclick=e=>{let i=atlas.pick(e);if(cities[i]){tab=0;open(i)}}
 refresh()
 }
 function act(k){
 if(k==='visit'){let c=cities[id];relocate(c.x,c.z,c.name)}
 if(k==='realmNext'||k==='realmPrev'){tab=0;open(realms[(cities[id].region+(k==='realmNext'?1:-1)+realms.length)%realms.length].ports[0])}
 if(k.startsWith('city'))open(+k.slice(4))
 if(k.startsWith('ledger')){tab=+k.slice(6);open()}
 if(k.startsWith('fund')){
 let c=cities[id],p=+k[4],cost=p===3?35:80
 if(c.coins<cost)return open(id,'The treasury needs more coins.')
 if(p===c.project||p===3&&c.festival>civ.tick)return open(id,'Already underway.')
 c.coins-=cost
 if(p===3)c.festival=civ.tick+10;else c.project=p
 save();open(id,p===3?'The festival lasts five minutes.':'The council approved the project.')}
 }
 return {nearest,open,act,refresh,get id(){return id}}
}
