import assert from 'node:assert/strict'
import {Scene} from 'three'
import {geography} from './geography.js'
import {society} from './society.js'
import {hamlets} from './hamlets.js'
import {entrances,findLandmark,opening,portal} from './landmarks.js'
import {underworld} from './underworld.js'
import {watersheds} from './watersheds.js'
import {cavern} from './caverns.js'
import {sight} from './sight.js'
for(const seed of [741,1,8261]){
 const geo=geography(seed,()=>0)
 society(geo)
 const settlements=hamlets(watersheds(geo))
 entrances(geo)
 for(let type=0;type<10;type++){
  const q=findLandmark(geo,settlements,type)
  assert(q,'missing destination '+type)
  assert(geo.height(q.x,q.z)>0)
  if(type>=2)continue
  const site=opening(geo,Math.floor(q.x/128),Math.floor(q.z/128))
  assert.equal(site.key,q.key)
  const world=new Scene()
  portal(world,site)
  assert(!sight().solid(world,q.x,q.y,q.z))
  assert.equal(geo.height(q.x,q.z),q.y)
  const map=cavern(new Scene(),q.seed,q.mine,true)
  const state={},session=underworld(world,geo,state)
  session.update(q.x,q.z,0)
  const todo=[[0,0]],seen=new Set(['0/0'])
  for(let n=0;n<todo.length;n++){
   const [x,z]=todo[n]
   for(let [a,b] of [[x+1,z],[x-1,z],[x,z+1],[x,z-1]]){
    const id=a+'/'+b
    if(b< -3||seen.has(id)||map.solid(a*.4,b*.4))continue
    seen.add(id);todo.push([a,b])
   }
  }
  for(const ore of map.ores){
   const pos=todo.find(([x,z])=>Math.hypot(ore.x-x*.4,ore.z-z*.4)<1.6&&[.2,.4,.6,.8].every(u=>Math.hypot(ore.x-x*.4,ore.z-z*.4)*(1-u)<=.65||!map.solid(x*.4*(1-u)+ore.x*u,z*.4*(1-u)+ore.z*u)))
   assert(pos)
   const u=pos[0]*.4,v=pos[1]*.4+12
   const actor={x:site.x+u*site.dz+v*site.dx,y:site.y-6,z:site.z-u*site.dx+v*site.dz}
   assert.equal(typeof session.status(actor,0,true),'string')
  }
  assert.equal(Object.values(state.minerals).reduce((a,b)=>a+b),map.ores.length)
  session.dispose()
  const loaded=underworld(world,geo,JSON.parse(JSON.stringify(state)))
  loaded.update(q.x,q.z,0)
  const at={x:site.x+12*site.dx,y:site.y-6,z:site.z+12*site.dz}
  assert(loaded.status(at,0).label.includes(map.ores.length+' / '+map.ores.length))
  assert.equal(loaded.status(at,0).hint,'')
  console.log(seed,site.name,map.ores.length,'reachable, collected and restored')
  map.dispose();loaded.dispose()
 }
 settlements.dispose()
}
