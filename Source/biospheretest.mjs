import assert from 'node:assert/strict'
import {Group} from 'three'
import {biosphere} from './biosphere.js'
import {geography} from './geography.js'
import {continent} from './country.js'

const X=3514423,Z=-1294415
function field(seed=741){
  const group=new Group(),sim=biosphere(group,()=>2,seed)
  let t=0
  function step(observer=null,dt=.1,hour=9){
    t+=dt
    sim.update(t,dt,hour,X,Z,'forest',observer)
  }
  step(null,0)
  const near=sim.actors.filter(a=>a.personId.startsWith('wild/'+Math.floor(X/48)+'/'+Math.floor(Z/48)+'/'))
  assert.equal(near.length,10)
  return {group,step,near,actors:sim.actors}
}
function bounds(actors){
  for(const a of actors)if(a.active){
    assert(Number.isFinite(a.x+a.y+a.z+a.angle+a.eyeHeight))
    assert(a.reason&&a.activity&&a.emotion)
    for(const key of ['energy','hunger','stress','fear'])assert(a[key]>=0&&a[key]<=100,a.kind+' '+key+' '+a[key])
  }
}
function geometry(group){
  group.traverse(o=>{
    if(!o.isInstancedMesh)return
    assert.equal(o.userData.noCollision,true)
    assert(o.count<=o.instanceMatrix.count)
    assert(o.instanceMatrix.array.every(Number.isFinite))
  })
}
{
  const {near,step,group,actors}=field()
  const [squirrel,rabbit,,deer,,,,,,fox]=near
  fox.active=false
  Object.assign(rabbit,{hunger:82,foodX:rabbit.x,foodZ:rabbit.z,forage:1})
  for(let i=0;i<12;i++)step()
  assert.equal(rabbit.activity,'Grazing')
  assert(rabbit.hunger<78&&rabbit.forage<1)
  const initial={x:deer.x,z:deer.z}
  for(let i=0;i<18;i++)step({x:deer.x+.3,z:deer.z+.15,speed:3})
  assert(deer.stress>45&&deer.fear>80&&/Rowan/.test(deer.reason))
  assert.equal(deer.activity,'Fleeing Rowan')
  assert(Math.hypot(deer.x-initial.x,deer.z-initial.z)>1)
  const stress=deer.stress
  for(let i=0;i<35;i++)step()
  assert.equal(deer.emotion,'Relieved')
  assert(deer.fear<15)
  for(let i=0;i<120;i++)step()
  assert(deer.stress<stress*.45&&deer.emotion!=='Afraid')
  for(let i=0;i<28;i++)step({x:squirrel.x,z:squirrel.z+.25})
  assert.equal(squirrel.activity,'Hiding in the crown')
  assert(squirrel.y>4)
  bounds(actors);geometry(group)
}
for(const seed of [741,12347,296]){
  const {actors,step,group}=field(seed)
  const seen=new Set()
  for(let i=0;i<750;i++){
    step(null,.16,i<555?9:21)
    bounds(actors)
    for(const a of actors){
      assert.notEqual(a.activity,'Fleeing Rowan')
      seen.add(a.activity)
    }
    if(i%125===0)geometry(group)
  }
  assert(seen.has('Stalking')&&seen.has('Chasing a rabbit')&&seen.has('Feeding')&&seen.has('Fleeing a fox'))
  assert(actors.some(a=>a.kind==='Fox'&&a.kills>0))
  assert(actors.some(a=>a.kind==='Rabbit'&&a.generation>1))
  console.log('PASS seed',seed,'captures',actors.reduce((n,a)=>n+a.kills,0),'rabbit recruits',actors.reduce((n,a)=>n+a.generation-1,0))
}
{
  const group=new Group(),geo=geography(741,continent(741).h),sim=biosphere(group,geo.height,741)
  let tracked=0
  for(let i=0;i<135;i++){
    const x=3538000*Math.sin(i*.224),z=1700000*Math.cos(i*.118)
    for(let j=0;j<8;j++){
      sim.update(i+j*.1,.1,9,x,z,geo.climate(x,z),{x,z,speed:4})
      bounds(sim.actors)
      for(const a of sim.actors)if(a.active&&a.kind!=='Swallow'){
        assert(a.y>0&&geo.height(a.x,a.z)>0,'Coast crossed by '+a.kind)
        tracked++
      }
    }
    geometry(group)
  }
  assert(tracked>0)
  console.log('PASS terrain, stable actor slots, emotional response, detailed rig bounds, land observations',tracked)
}
