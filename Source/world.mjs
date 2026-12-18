import {mind,offspring} from './life.mjs'
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const chapters=[
['First light','Awaken two stones before the last sunset.',150,2,0],
['The long thirst','Awaken three stones and survive two droughts.',90,3,1],
['White silence','Awaken three stones and keep both lineages alive until winter ends.',180,3,2],
['The narrow gate','Hard. Awaken all three stones in 55 seconds. Each needs eight grazers.',55,3,0],
['The ark','Hard. Charge two stones. Finish with at least 15 of each lineage after three droughts.',135,2,1],
['Eternal return','Expert. Survive alternating storms. Finish with all stones, both lineages and 80 grazers.',180,3,3],
['Eden','An untimed sanctuary. Experiment freely.',Infinity,3,0]]
export function random(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
export function terrain(seed){
let r=random(seed),v=Float32Array.from({length:65536},()=>r()*2-1)
function noise(x,z){let i=Math.floor(x),j=Math.floor(z),a=x-i,b=z-j,k=(i+256*j)&65535;a*=a*(3-2*a);b*=b*(3-2*b);return (1-b)*(v[k]*(1-a)+v[k+1&65535]*a)+b*(v[k+256&65535]*(1-a)+v[k+257&65535]*a)}
let shift=r()*4-2,peaks=[[-7,-4,5.3],[0,-6,8.1],[5,-5,5.4],[11,0,3.9],[-12,1,3.3]]
function h(x,z){
let d=Math.hypot(x/17,z/13), n=noise(x*.16,z*.16)+.47*noise(x*.39,z*.39)+.17*noise(x,z)
let land=Math.min(1.4+.53*n,(1-d)*10+1.65*n)
let m=-20;for(let i=0;i<5;i++){let p=peaks[i],dx=x-p[0]-shift,dz=z-p[1];m=Math.max(m,p[2]-1.33*Math.sqrt(dx*dx+dz*dz))}
return land+Math.max(0,m+1.3*n)+.12*noise(2*x,2*z)
}
return {h,noise}}
export const costs=[0,16,24,30,36,20],radius=[0,4,6,4,4,3]
export function create(level=0,seed=741){
let {h}=terrain(seed),r=random(seed+1)
let s={seed,level,time:0,power:90,rng:seed,id:0,herd:[],food:[],zones:[],stones:[[-8,2],[7,1],[0,7]].map(([x,z])=>({x,z,p:0})),births:0,deaths:0,peak:0}
for(let i=0;i<480;i++){let x=r()*34-17,z=r()*26-13,y=h(x,z);if(y>.28&&y<2.65)s.food.push({x,z,f:.4+r()*.6})}
for(let i=0;i<32;i++){let k=i%2;s.herd.push({id:++s.id,x:(k?3:-3)+r()*4-2,z:r()*4-1,k,g:1,e:55+40*r(),age:r()*15,speed:.7+r()*.5,cold:k?.66:.34,a:r()*6})}
for(let a of s.herd)if(camp(a.x,a.z))a.z=.68
s.food=s.food.filter(b=>!camp(b.x,b.z))
return s}
function camp(x,z){return Math.abs(Math.abs(x)-1.48)<.96&&Math.abs(z-1.83)<.9||Math.hypot(x,z-2.55)<.5}
export function cast(s,t,b){
let c=s.level===6?0:costs[t]
if(s.power<c)return false
s.power-=c;s.casts=(s.casts||0)+1
if(t===1){for(let f of s.food)if(dist(f,b)<4)f.f=1
for(let i=0;i<9;i++)s.food.push({x:b.x+Math.cos(i*2.4)*i*.17,z:b.z+Math.sin(i*2.4)*i*.17,f:1,extra:true})}
if(t===4)for(let a of s.herd)if(dist(a,b)<4){a.cold=clamp(a.cold+.25);a.speed=clamp(a.speed+.12,.6,1.65);a.e=100}
if(t===5)for(let a of s.herd)if(dist(a,b)<3)a.e-=150
if(t===2)for(let stone of s.stones)if(dist(stone,b)<3.2)stone.called=true; s.zones.push({...b,t,life:[0,10,17,24,2,2][t]});return true}
export const quota=s=>s.level===3?8:5
export const season=s=>Math.floor(s.time/45)%4
export const hour=s=>(10+s.time*24/45)%24
export function climate(s){
let kind=chapters[s.level][4]
if(s.level===6)return s.weather??[0,1,0,2][season(s)]
return kind===3?(Math.floor(s.time/45)%2?1:2):kind}
export function storm(s){return !(s.clear>s.time)&&climate(s)!==0&&(s.weather!=null||s.time%45>=28)}

export function step(s,h,dt=.1){
let r=()=>((s.rng=Math.imul(s.rng,1664525)+1013904223>>>0)/4294967296)
s.time=Math.round((s.time+dt)*1000)/1000
let harsh=storm(s),cold=climate(s)===2,done=s.stones.filter(b=>b.p>=1).length
s.power=Math.min(100,s.power+dt*(1.13+done*.36))
s.zones=s.zones.filter(b=>(b.life-=dt)>0)
let active=(a,t)=>s.zones.some(b=>b.t===t&&dist(a,b)<radius[t])
let growth=[.058,.047,.04,.03][season(s)]*(hour(s)>6&&hour(s)<19?1.25:.62)
if(s.grow>s.time)growth*=2
for(let f of s.food)f.f=clamp(f.f+dt*(active(f,1)?.38:harsh&&!active(f,3)?(cold?-.025:-.095):growth))
s.food=s.food.filter(f=>!f.extra||f.f>.01)
let newborn=[]
for(let a of s.herd){
let safe=active(a,3)||s[a.k?"ember":"ivory"]>s.time,loss=1.7+a.speed*.75+a.cold*.45+(harsh&&!safe?(cold?8*(1-a.cold):2):0)
a.age+=dt;a.e-=loss*dt*(s.rest>s.time?.55:1)
if(a.e<=0||a.age>74)continue
let near=99,target
for(let f of s.food){let dx=f.x-a.x,dz=f.z-a.z,d=dx*dx+dz*dz;if(f.f>.16&&d<near){near=d;target=f}}
let intent=mind(a,harsh&&!safe,near)
if(near<.52&&a.e<98){let bite=Math.min(target.f,dt*.45);target.f-=bite;a.e+=bite*34}
let lure=s.zones.findLast(b=>b.t===2&&dist(a,b)<6)
if(lure&&dist(a,lure)>1.5)target=lure
else if(a.e>76+intent*9||near<.52)target=null
if(a.order){
 if(dist(a,a.order)<.5||s.time>a.order.until)a.order=null
 else target=a.order}
a.activity=a.order?'Travelling':target===lure&&lure?'Answering a call':target?'Foraging':near<.52&&a.e<98?'Grazing':'Wandering'
if(target)a.a=Math.atan2(target.x-a.x,target.z-a.z)
else a.a+=(r()-.5)*1.26
let speed=dt*a.speed*(target?2:.86),x=a.x+Math.sin(a.a)*speed,z=a.z+Math.cos(a.a)*speed,y=h(x,z)
if(y>.23&&y<2.85&&!camp(x,z)){a.x=x;a.z=z}
else if(camp(x,z)){
 let sideways=Math.sign(a.x||1)*speed
 if(!camp(a.x+sideways,a.z))a.x+=sideways
 else a.z+=Math.sign(a.z-1.83||1)*speed
 a.a+=1.5
}else a.a+=2
if(a.e>88&&a.age>9&&r()<dt*.22&&s.herd.length+newborn.length<180){
a.e-=42;newborn.push({...a,...offspring(a,s.id+1),id:++s.id,g:a.g+1,age:0,e:42,a:r()*6,speed:clamp(a.speed+(r()-.5)*.3,.55,1.65),cold:clamp(a.cold+(r()-.5)*.24)})}
}
let old=s.herd.length;s.herd=s.herd.filter(a=>a.e>0&&a.age<=74);s.deaths+=old-s.herd.length;s.herd.push(...newborn);s.births+=newborn.length;s.peak=Math.max(s.peak,s.herd.length)
for(let b of s.stones){b.n=s.herd.filter(a=>dist(a,b)<3.2).length
if(b.called&&b.p<1)b.p=clamp(b.p+dt*(b.n>=quota(s)?1/14:-.006))}
if(s.level===6)return
let [,,limit,goal]=chapters[s.level],ready=s.stones.filter(b=>b.p>=1).length>=goal
let ember=s.herd.filter(a=>a.k).length,minor=Math.min(ember,s.herd.length-ember),l=s.level
if(!s.herd.length||[2,4,5].includes(l)&&!minor)s.end='Extinction'
else if(ready&&([0,3].includes(l)||s.time>=limit)&&(l!==4||minor>=15)&&(l!==5||s.herd.length>=80))s.end='Ascension'
else if(s.time>=limit)s.end='Nightfall'
}
