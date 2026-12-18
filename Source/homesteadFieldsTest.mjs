import assert from 'node:assert/strict'
import {Scene} from 'three'
import {fields} from './homesteadFields.js'
const scene=new Scene(),state={},f=fields(scene,state)
assert.equal(state.coins,25)
f.buy('machine');assert.equal(state.farm.machines,0)
f.update(5,5);f.use(0)
assert.equal(state.harvests,1)
f.use(0);f.use(0);f.update(7,12);f.use(0)
assert.equal(state.coins,73)
f.buy('machine');assert.equal(state.coins,7)
f.update(15,27)
assert.equal(state.farm.plots[0].stage,'cutting')
const save=JSON.parse(JSON.stringify(state)),restored=fields(new Scene(),save)
f.update(15,42);restored.update(15,42)
assert.deepEqual(save,state)
assert.equal(state.harvests,3)
f.update(3000,3042)
for(const key of ['lot','lot','lot','machine','machine','machine','irrigation','speed'])f.buy(key)
assert.equal(f.upgrades().length,0)
const count=state.harvests
for(let j=0;j<150;j++){
 f.update(.25,j*.25)
 for(const m of scene.children[0].children){
  assert(m.count<=m.instanceMatrix.count)
  assert(m.instanceMatrix.array.slice(0,m.count*16).every(Number.isFinite))
 }
}
assert(state.harvests>=count+4)
console.log('PASS',f.summary())
