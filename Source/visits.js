import {available} from './lives.js'
export function visits({state,life,page,button,close,save,note,observe,obstruct}){
 let contacts=[],target
 function nearby(p,actors,inside){
  const door=inside.nearby(p)
  const distance=q=>Math.hypot(q.x-p.x,q.z-p.z)
  function reachable(q){
   for(let u=.12;u<.94;u+=.09){
    const x=p.x+(q.x-p.x)*u,z=p.z+(q.z-p.z)*u,y=p.y+(q.y-p.y)*u+.85
    if(inside.doorBlocked(x,y,z)||obstruct.blocked(x,y,z,.04,.18))return false
   }
   return true
  }
  const people=actors.filter(q=>q!==p&&(q.pet||q.cityId!=null)&&available(q)&&Math.abs(q.y-p.y)<1.52&&distance(q)<2.85&&reachable(q))
   .sort((a,b)=>distance(a)-distance(b)).slice(0,6)
  return {people,door}
 }
 const latch=d=>d.open?'Close door':'Open door'
 function hint(p,actors,inside){
  let {people,door}=nearby(p,actors,inside)
  return door?latch(door)+(people.length?' · Visit':''):people.length?'Meet '+people[0].name:''
 }
 function act(k,p,actors,inside,t){
  const {people,door}=nearby(p,actors,inside)
  if(k==='interact'){
   contacts=people
   if(!people.length)k='latch'
   else if(people.length===1&&!door)k='greet0'
   else return page('At your side',(door?button(latch(door),'latch','prime'):'')+people.map((q,i)=>button(q.name+' · '+q.kind,'greet'+i)).join(''),'meet','In reach')
  }
  if(k==='latch'){
   close()
   if(!door)return note('Step closer to the door')
   door.set(!door.open);return note(door.open?'Door opened':'Door closed')
  }
  if(k.startsWith('greet'))target=contacts[+k.slice(5)]
  const q=target
  if(!people.includes(q)){close();return note('Move a little closer')}
  if(k==='watchGuest'){close();return observe(q,true)}
  const f=q.family||q.household,id=life.id(q),b=state.bonds??={}
  const pet=!!q.pet,food=state.hold[0]?0:state.hold[1]?1:-1
  let reply=q.activity||q.kind
  if(k==='chatGuest'){
   if(pet)reply=q.pet()
   else{
    q.chatUntil=t+5;q.chatAngle=Math.atan2(p.x-q.x,p.z-q.z)
    reply=/sleep/i.test(reply)?'“Let’s talk in the morning.”':/cook/i.test(reply)?'“Can you smell the stew? Stay and eat with us.”':/eat/i.test(reply)?'“Pull up a chair. We’re just sitting down.”':f&&f.food<30?'“We’re running short of food. Have you any grain?”':(b[id]?'“Welcome back, Rowan. ':'“Hello, Rowan. ')+(f?'There are '+(1+f.kin.length)+' of us at home. ':'')+'I’m '+reply.toLowerCase()+ '.”'
   }
   b[id]=Math.max(b[id]||0,1);save()
  }
  if(k==='shareGuest'){
   if(food<0)reply='Catch a fish or buy grain at a market first.'
   else{
    state.hold[food]--
    if(f){f.food=Math.min(100,f.food+15);f.happiness=Math.min(100,f.happiness+6)}
    reply=pet?q.feed():'“Thank you, Rowan. I’ll share this with everyone.”'
    b[id]=Math.min(100,(b[id]||0)+8);save()
   }
  }
  page(q.name,'<p>'+reply+'</p><small>'+(pet?'Trust '+Math.round(q.trust):'Friendship '+(b[id]||0))+'</small><hr>'+button(pet?'Pet':'Talk','chatGuest','prime')+button((pet?'Feed':'Share')+(food===0?' fish':food===1?' grain':' food'),'shareGuest')+button('See through their eyes','watchGuest')+button('Leave','close'),'meet',q.kind+' · '+(q.homeTown||'Town stray'))
 }
 return {hint,act}
}
