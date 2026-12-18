import assert from 'node:assert/strict'
import {Scene} from 'three'
import {hamlets} from './hamlets.js'
import {society} from './society.js'
import {geography,LOOP,POLE} from './geography.js'
import {buildings} from './buildings.js'
import {sight} from './sight.js'
for(const seed of [741,1,861]){
 const geo=geography(seed,()=>3),civ=society(geo),base=geo.height
 const world=new Scene(),build=buildings(world),ob=sight(),h=hamlets(geo)
 const sites=[]
 for(let i=-36;i<=36;i++)for(let j=-36;j<=36;j++){
  const q=h.site(i,j)
  if(!q)continue
  assert.equal(geo.hamlet(q.x,q.z),q)
  assert(!geo.nearby(q.x,q.z))
  assert.equal(geo.height(q.x+40,q.z),q.y)
  assert.equal(geo.height(q.x+64,q.z),base(q.x+64,q.z))
  sites.push(q)
 }
 assert(sites.length>0)
 assert.equal(geo.height(0,0),3)
 for(const c of civ.cities)assert.equal(geo.height(c.x,c.z),base(c.x,c.z))
 assert(!geo.hamlet(LOOP/2,POLE))
 const q=sites.sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z))[0]
 const {x,z}=q
 h.update(world,30,12.4,x,z)
 const a=h.actors.find(a=>a.family?.id===0&&a.cityId===q.id)
 assert.match(a.activity,/Cooking/)
 build.refresh(x,z,0);ob.refresh(world)
 assert(!ob.solid(world,x+4.6,q.y,z-3.8))
 h.update(world,90,13,x,z)
 assert.match(a.activity,/Eating/)
 h.update(world,1590,23,x,z)
 assert.match(a.activity,/Sleeping/)
 assert(h.actors.every(a=>Number.isFinite(a.x+a.y+a.z+a.angle)))
 h.update(world,1600,23,0,0)
 assert.equal(a.active,false)
 h.update(world,1700,23,x,z)
 assert(h.actors.some(p=>p.personId===a.personId&&p.name===a.name))
 h.dispose()
 assert.equal(geo.height,base)
 assert.equal(world.children.length,0)
 console.log('PASS',seed,sites.length,q.name,x,z)
}


