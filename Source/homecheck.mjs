import {civic} from './civic.js'
import {society} from './society.js'
import {geography} from './geography.js'
import {Scene} from 'three'
import {buildings} from './buildings.js'
import {sight} from './sight.js'
import {traveller} from './traveller.js'
let g=new Scene(),geo=geography(741,()=>0),soc=society(geo),c=soc.cities[0],inside=buildings(g),obs=sight()
let city=civic(g,geo.height,c);let q=g.children[0].userData,h=q.houses.find(h=>h.floors>1),a=h.a
inside.refresh(c.x,c.z,0);obs.refresh(g)
let r=traveller(g,geo.height,{},obs.solid),s=h.stairs[0]
import assert from 'node:assert/strict'
r.start(c.x+s.bottom.x,c.z+s.bottom.z,a)
for(let i=0;i<120;i++){
 r.update(i/60,1/60,{w:true},a,true,null)
}
assert(Math.abs(r.p.y-5.49)<.1)
for(let i=0;i<130;i++)r.update(2+i/60,1/60,{s:true},a,true,null)
assert(Math.abs(r.p.y-3.2)<.1)
const door=q.doors[h.doorIndex],dx=Math.sin(a),dz=Math.cos(a)
let x=c.x+door.x,z=c.z+door.z
inside.refresh(x,z,0)
r.start(x-dx,z-dz,a)
assert.equal(inside.nearby(r.p),door)
door.set(false)
for(let i=0;i<60;i++)r.update(5+i/60,1/60,{w:true},a,true,null)
assert(!inside.interior(r.p))
door.set(true)
for(let i=0;i<60;i++)r.update(6+i/60,1/60,{w:true},a,true,null)
assert(inside.interior(r.p))
console.log('Passed stairs up/down, door stop and entry')

import {strays} from './strays.js'
const pets=strays(g,geo,soc,obs)
pets.update(0,.1,12,c.x,c.z,r.p)
for(const kind of ['Cat','Dog']){
 const pet=pets.actors.find(a=>a.kind===kind)
 assert(pet)
 const before=pet.trust
 pet.pet();pet.feed()
 assert(pet.trust>before)
}
for(let i=1;i<60;i++)pets.update(i/10,.1,12,c.x,c.z,r.p)
assert(pets.actors.every(a=>Number.isFinite(a.x+a.y+a.z)))
pets.dispose()
city.update(100,12.4)
const head=city.actors[1],kin=city.actors.find(q=>q.household===head.family)
assert.match(head.activity,/Cooking/)
assert.match(kin.activity,/Setting/)
city.update(200,13)
assert.equal(head.activity,'Eating together')
assert.equal(kin.activity,head.activity)
city.update(300,23)
assert.equal(head.activity,'Sleeping')
assert.equal(kin.activity,head.activity)
assert(kin.y>head.y+2)
console.log('Passed pets, cooking, shared meals and upstairs sleeping')
