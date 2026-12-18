import assert from 'node:assert/strict'
import {geography,normalize,xyz,spherical,LOOP,POLE,distance} from './geography.js'
import {continent} from './country.js'
import {Group} from 'three'
import {frontier} from './frontier.js'
import {ocean} from './ocean.js'
import {commerce} from './commerce.js'
const seed=741,home=continent(seed).h,g=geography(seed,home)
for(let j=0;j<400;j++){
 let x=j*12763-256009,z=j*8457-13670,[a,b]=normalize(x,z)
 assert.ok(Math.abs(a)<=LOOP/2&&Math.abs(b)<=POLE)
 assert.ok(distance(a,b,...spherical(...xyz(a,b)))<.001)
 assert.ok(Math.abs(g.height(a,b)-g.height(a+LOOP,b))<1e-6)
}
let w=new Group(),s=ocean(w,home,seed),ports=commerce(w,home,seed)
let active=frontier(w,g,w.getObjectByName('homeSea'))
for(let i=0;i<40;i++){
 active.update(...normalize(i*4700,i*6503),96,i,12)
 assert(active.count<=49)}
active.dispose()
let stranded=0,maxHungry=0
for(let i=0;i<7200;i++){
 let t=i/5,hr=(9.25+t/150)%24
 s.update(t,.2,hr);ports.update(t,.2,hr,0,s)
 let q=s.diagnostics();stranded+=q.stranded;maxHungry=Math.max(maxHungry,q.hungry)
 assert.equal(q.alive,q.capacity+q.recruits-q.hunts-q.landed-q.starved)
 if(i===3500){let data=JSON.parse(JSON.stringify(s.getState()));s.loadState(data)}
}
let diag=s.diagnostics()
console.log({stranded,maxHungry,diag,markets:ports.markets.map(a=>[a.caught,a.shipments])})
assert.equal(stranded,0)
assert(diag.hunts>0&&diag.landed>0&&diag.recruits>0&&diag.planktonEaten>0&&diag.krillEaten>0)

