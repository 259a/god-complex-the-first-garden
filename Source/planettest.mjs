import {DAY,localHour,skipTo,migrateClock} from './calendar.js'
import {Group} from 'three'
import {continent} from './country.js'
import {ocean} from './ocean.js'
import {commerce} from './commerce.js'
import {fauna} from './fauna.js'
import {pilgrimage} from './pilgrimage.js'
import {harvest} from './harvest.js'
import assert from 'node:assert/strict'
let root=new Group(),{h}=continent(741),sea=ocean(root,h,741),ports=commerce(root,h,741),farms=harvest(root,h,741),animals=fauna(root,h,741),walk=pilgrimage(root,h,741)
let all=[sea,ports,farms,animals,walk],seen={},shipground=0
for(let tick=0;tick<DAY*2;tick++){
 let t=tick,hr=localHour(t),w=t>700?-1:0
 for(let sim of all){
 sim.update(t,1,hr,w,sim===ports?sea:sim===farms?ports.markets:undefined)
 for(let a of sim.actors){
 assert(Number.isFinite(a.x+a.y+a.z+a.angle))
 if(['Sailor','Fisher'].includes(a.kind)&&h(a.x,a.z)>.05)shipground++
 ;(seen[a.kind]??=new Set()).add(a.activity)
 }}
 if(tick===2800)for(let sim of [sea,ports,farms])sim.loadState(JSON.parse(JSON.stringify(sim.getState())))
}
for(let k of ['Grower','Sailor','Shark','Climber','Stag','Pilgrim'])console.log(k,...seen[k])
console.log('Hunts',sea.hunts,'ship over land',shipground,'markets',ports.markets.map(m=>[m.caught,m.shipments,m.sold]),'deliveries',farms.getState().farms.map(f=>f.delivered))
assert(seen.Grower.has('Watering wheat'));assert(sea.hunts>0);assert(ports.markets.every(m=>m.shipments>0))

