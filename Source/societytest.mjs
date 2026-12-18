import assert from 'node:assert/strict'
import { geography, LOOP } from './geography.js'
import { continent } from './country.js'
import { DAY, localHour } from './calendar.js'
import { society, positionOnRoute, resources } from './society.js'

const jobs=['Baker','Weaver','Courier','Mason','Merchant','Carpenter','Florist','Guard','Potter','Fiddler','Herbalist']
const world=seed=>geography(seed,continent(seed).h)
const finite=(v,lo=0,hi=Infinity)=>assert(Number.isFinite(v)&&v>=lo&&v<=hi,'Value outside bounds: '+v)
function checkRoutes(civ){
  const {routes,cities}=civ,reachable=new Set([0])
  for(const id of reachable){
    const c=cities[id]
    assert(c.links.length>0)
    for(const i of c.links){
      const r=routes[i]
      assert.equal(r.id,i)
      assert(r.from===id||r.to===id)
      assert.notEqual(r.from,r.to)
      reachable.add(r.from);reachable.add(r.to)
    }
  }
  assert.equal(reachable.size,cities.length)
  for(const r of routes){
    finite(r.duration,1);finite(r.age,0,r.duration)
    assert(r.age<r.duration)
    finite(r.cargo,0,48)
    assert(resources.includes(r.resource))
    const p=positionOnRoute(civ,r)
    finite(p.x,-LOOP/2,LOOP/2);finite(p.z,-LOOP/4,LOOP/4)
    assert(cities[r.from].links.includes(r.id)&&cities[r.to].links.includes(r.id))
  }
}
function checkCities(civ){
  let inCount=0,outCount=0,kills=0
  const ids=new Set()
  for(const c of civ.cities){
    finite(c.pop,1);finite(c.coins);finite(c.mood,5,100);finite(c.hour,0,24)
    finite(c.water,0,100)
    for(const k of resources)finite(c.goods[k])
    assert.deepEqual(c.households.map(a=>a.job),[...jobs,c.port?'Dockhand':'Forester'])
    assert.equal(new Set(c.households.map(a=>a.name)).size,12)
    for(const a of c.households){
      assert(a.name&&a.activity)
      assert(!ids.has(a.id));ids.add(a.id)
      assert(!a.sleeping||!a.working)
      finite(a.health,1,100);finite(a.happiness,0,100);finite(a.thirst,0,100)
      finite(a.age,18,71);finite(a.generation,1);finite(a.bond,-100,100)
      assert(a.decision&&a.trait&&typeof a.enterprise==='boolean')
      assert(a.memories.length>0&&a.memories.length<=4&&a.memories.every(m=>typeof m==='string'&&m.length>0))
      assert.equal(a.kin.length+1,a.familySize)
      assert.equal(new Set([a.name,...a.kin.map(p=>p.name)]).size,a.familySize)
      for(const p of a.kin){finite(p.age,0,84);assert(p.name&&['Child','Apprentice','Spouse','Elder'].includes(p.role))}
      const b=c.households[a.friend]
      assert.notEqual(a.id,b.id)
      assert.equal(b.bond,a.bond);assert.equal(c.households[b.friend],a)
      finite(a.food,0,100);finite(a.energy,0,100);finite(a.coins);finite(a.income);finite(a.produced)
    }
    const e=c.ecology
    finite(e.forage,0,100);finite(e.prey,1,300);finite(e.predators,1,20)
    assert.equal(c.wild,e.prey+e.predators)
    inCount+=e.incoming;outCount+=e.outgoing;kills+=e.kills
  }
  assert.equal(inCount,outCount)
  return {inCount,kills}
}
for(const seed of [741,1,8261]){
  const epoch=DAY+330
  const civ=society(world(seed),null,epoch)
  assert.equal(civ.season,'Summer')
  assert(civ.cities.length>1&&civ.cities.some(c=>c.port))
  checkRoutes(civ);checkCities(civ)
  const first=civ.cities[0],a=first.households[0]
  assert(Math.abs(first.hour-((localHour(epoch)+first.x*24/LOOP+24)%24))<1e-6)
  const age=a.age,bonds=civ.cities.map(c=>c.households.map(a=>a.bond))
  const originalMarriages=civ.cities.flatMap(c=>c.households).filter(a=>a.kin.some(p=>p.role==='Spouse')).length
  const before=civ.snapshot()
  civ.update(0);assert.deepEqual(civ.snapshot(),before)
  const seasons=new Set(),activities=new Set()
  for(let step=0;step<4*DAY/30;step++){
    civ.update(30)
    activities.add(a.activity);seasons.add(civ.season)
  }
  const homes=civ.cities.flatMap(c=>c.households)
  assert.equal(a.age,age+1)
  assert(homes.filter(a=>a.kin.some(p=>p.role==='Spouse')).length>originalMarriages)
  assert(homes.some(a=>a.enterprise)&&homes.some(a=>!a.enterprise))
  assert(homes.some(h=>h.decision!=='Save for winter'))
  assert(civ.cities.some((c,i)=>c.households.some((h,j)=>h.bond!==bonds[i][j])))
  assert(homes.some(h=>h.kin.some(p=>p.role==='Apprentice')))
  assert.equal(seasons.size,4)
  assert(activities.has('Selling bread')&&activities.has('Sleeping'))
  assert(a.income>0&&a.produced>0)
  assert(civ.delivered>0)
  assert(civ.routes.some(r=>r.type==='road'&&r.trips>0))
  assert(civ.routes.some(r=>r.type==='ship'&&r.trips>0))
  const {inCount,kills}=checkCities(civ)
  assert(inCount>0&&kills>0)
  checkRoutes(civ)
  civ.update(11.25)
  const saved=JSON.stringify(civ.snapshot())
  assert(saved.length<600000)
  const restored=society(world(seed),JSON.parse(saved),epoch+4*DAY+11.25)
  assert(JSON.stringify(restored.snapshot())===saved,'Loaded mutable state differs')
  assert.deepEqual(restored.cities[0].households,first.households)
  assert.deepEqual(restored.cities[0].ecology,first.ecology)
  for(const dt of [18.75,90,1800,DAY,0.125]){
    civ.update(dt);restored.update(dt)
    assert(JSON.stringify(restored.snapshot())===JSON.stringify(civ.snapshot()),'Replay mismatch for '+seed)
  }
  checkCities(restored);checkRoutes(restored)
  if(seed===741){
    const legacy=JSON.parse(saved)
    const earlier=JSON.parse(saved)
    earlier.cities=earlier.cities.map(c=>[...c.slice(0,12),c[12].map(a=>a.slice(0,5))])
    const oldHomes=society(world(seed),earlier)
    assert.equal(oldHomes.cities[0].households[0].income,earlier.cities[0][12][0][3])
    checkCities(oldHomes)
    delete legacy.epoch
    legacy.cities=legacy.cities.map(a=>a.slice(0,11))
    const upgraded=society(world(seed),legacy,epoch+4*DAY+11.25)
    assert.equal(upgraded.cities[0].wild,legacy.cities[0][5])
    const retiring=upgraded.cities.flatMap(c=>c.households).find(a=>a.kin.some(p=>p.role==='Apprentice'&&p.age<=21))
    const heir=retiring.kin.find(p=>p.role==='Apprentice').name
    retiring.age=71
    upgraded.update(DAY*12)
    assert.equal(retiring.name,heir)
    checkRoutes(upgraded);checkCities(upgraded)
    const inherited=upgraded.cities.flatMap(c=>c.households).filter(a=>a.generation>1)
    assert(inherited.length>0)
    const inheritedSave=JSON.stringify(upgraded.snapshot())
    const descendants=society(world(seed),JSON.parse(inheritedSave))
    assert(JSON.stringify(descendants.snapshot())===inheritedSave)
    const actor=inherited[0]
    assert.deepEqual(descendants.cities[Math.floor(actor.id/12)].households[actor.id%12],actor)
  }
  console.log('PASS',seed,civ.cities.length*12,'households',civ.routes.length,'routes',civ.delivered,'units delivered',inCount,'wild migrations',kills,'hunts',saved.length,'save bytes')
}

// The first scheduled decision occurs for household 11 in an odd-numbered town.
// Test transfers and consequences without a browser or a visible city.
{
  const seed=741,preview=society(world(seed)),x=preview.cities[1].x
  const epoch=DAY+(24-24*x/LOOP)%24*DAY/24
  const setup=()=>{
    const sim=society(world(seed),null,epoch)
    const c=sim.cities[1],a=c.households[11],b=c.households[a.friend]
    return {sim,c,a,b}
  }
  const {sim,c,a,b}=setup()
  c.goods.fish=0;c.goods.grain=0;c.water=53
  a.food=83;a.thirst=16;a.bond=b.bond=46;b.food=12
  sim.update(30)
  assert.equal(a.decision,'Share provisions')
  assert(b.food>=30&&a.food<62&&a.bond>46&&b.bond===a.bond)
  assert(b.memories.includes('A neighbour shared a meal'))
  const drought=setup()
  drought.c.water=0;drought.c.goods.timber=0;drought.c.goods.grain=0
  Object.assign(drought.a,{thirst:95,energy:15,health:39})
  drought.sim.update(30)
  assert(drought.a.health<38&&!drought.a.working&&drought.a.thirst>=78)
  assert(drought.a.memories.includes('Missed a shift due to illness'))
  const well=setup()
  well.c.water=0;well.c.goods.timber=20
  const coins=well.a.coins
  well.sim.update(30)
  assert.equal(well.a.decision,'Repair the well')
  assert(well.c.water>=18&&well.a.coins===coins-2+well.a.income)
  console.log('PASS transfers, clean water, health, inherited trades and compact legacy upgrades')
}



