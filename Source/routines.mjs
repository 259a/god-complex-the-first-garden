import * as T from 'three'
import {terrain} from './world.mjs'
import {people} from './people.js'
import {livestock} from './livestock.js'
import {ranch} from './ranch.js'
import {coast,flock} from './coast.js'
import assert from 'node:assert/strict'
let seed=741,root=new T.Group(),base=terrain(seed),h=coast(base.h,base.noise)
let farms=ranch(root,h,seed),herds=livestock(root,h,seed,farms.pens),villagers=people(root,h,seed,farms.spots),birds=flock(root,h,seed)
let all=[...herds.actors,...birds.actors,...villagers.actors],types={}
for(let i=0;i<=1800;i++){
 let t=i/20,hr=(10+t*24/45)%24
 for(let item of [farms,herds,villagers,birds])item.update(t,.05,hr,0)
 for(let a of all){
  let seen=types[a.kind]??=new Set()
  seen.add(a.activity)
  assert(Number.isFinite(a.x+a.y+a.z+a.energy))
 }
 if(i===187){let state=JSON.parse(JSON.stringify(villagers.getState()));villagers.loadState(state);herds.loadState(herds.getState())}
}
for(let [k,v] of Object.entries(types)){console.log(k,...v);assert(v.has('Sleeping'))}
assert(types.Mountaineer.has('Planting the flag'))
assert(types.Farmer.has('Harvesting'))
assert(types.bird.has('Pecking seeds'))
assert(types.cow.has('Drinking')&&types.sheep.has('Grazing'))
assert.equal(all.length,66)
console.log('All 66 residents passed')
