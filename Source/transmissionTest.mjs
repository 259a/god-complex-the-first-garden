import assert from 'node:assert/strict'
import {dispatch,drive} from './dispatch.mjs'
import {setup,operate,gear,rpm,limits} from './gearbox.mjs'

const init=()=>{
 const s=dispatch()
 setup(s)
 return s
}
function tick(s,seconds,k={}){
 drive(s,seconds,k)
 assert.ok(Number.isFinite(s.car.v)&&Number.isFinite(rpm(s)))
}
{
 const s=init()
 assert.deepEqual([s.ignition,s.manual,s.parking,gear(s),rpm(s)],[true,false,false,1,800])
 operate(s,'i')
 setup(s)
 assert.equal(rpm(s),0)
 tick(s,.6,{w:true});tick(s,.6,{r:true})
 assert.equal(s.car.v,0)
 operate(s,'i');operate(s,'h')
 tick(s,.5,{w:true});assert.equal(s.car.v,0)
 operate(s,'h')
 tick(s,.65,{w:true})
 assert.equal(gear(s),2)
 assert.match(operate(s,'i'),/stop/i)
 assert.equal(s.ignition,true)
 tick(s,.5,{w:true});assert.equal(gear(s),3)
 tick(s,.5,{w:true,shift:true});assert.equal(gear(s),4)
 operate(s,'h');tick(s,1.25,{w:true})
 assert.ok(s.car.braking&&s.car.v<.001)
}
{
 const s=init()
 operate(s,'u');assert.equal(s.manual,true)
 tick(s,.9,{w:true,shift:true})
 assert.equal(s.car.v,limits[1])
 assert.equal(rpm(s),5050)
 operate(s,']');tick(s,.75,{w:true})
 assert.equal(s.car.v,limits[2])
 assert.match(operate(s,'['),/slow/i);assert.equal(gear(s),2)
 tick(s,1,{s:true});assert.equal(s.car.v,0)
 operate(s,'[');operate(s,'[')
 assert.equal(gear(s),0)
 tick(s,.5,{w:true});tick(s,.5,{r:true})
 assert.equal(s.car.v,0)
 operate(s,'[');assert.equal(gear(s),-1)
 tick(s,.8,{w:true})
 assert.ok(s.car.reverse&&s.car.signed<0)
 operate(s,']');assert.equal(gear(s),0)
 assert.match(operate(s,']'),/stop/i)
 tick(s,.5,{s:true});operate(s,']');assert.equal(gear(s),1)
 tick(s,.3,{w:true})
 operate(s,'[');assert.equal(gear(s),0)
 assert.match(operate(s,'['),/stop/i)
 operate(s,'u');assert.equal(s.manual,false)
}
for(const key of ['r','s','arrowdown']){
 const s=init()
 tick(s,.5,{w:true});tick(s,.1,{[key]:true})
 assert.ok(s.car.braking&&!s.car.reverse&&s.car.signed>0)
 tick(s,.7,{[key]:true})
 assert.ok(s.car.reverse&&s.car.signed<0)
 assert.equal(gear(s),-1)
 operate(s,'u');assert.equal(gear(s),-1)
 tick(s,.5,{s:true});assert.equal(s.car.v,0)
}
console.log('PASS automatic, manual, ignition, parking, neutral, downshift and reverse interlocks')
