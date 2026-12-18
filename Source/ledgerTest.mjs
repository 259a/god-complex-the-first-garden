import assert from 'node:assert/strict'
import {Scene} from 'three'
import {fields} from './homesteadFields.js'
import {ledger} from './ranchLedger.js'
import {hayTrail} from './hayTrail.js'
const scene=new Scene(),s={clock:1},f=fields(scene,s),l=ledger(s,f)
const trail=hayTrail(scene,s,()=>false,()=>{})
const sweep=(t,x=-24.5)=>trail.update({x,z:3,y:0},t,true)
sweep(1);sweep(2);assert.equal(s.coins,27)
for(let i=1;i<6;i++)sweep(i+2,-24.5+i*49/18)
assert.equal(s.coins,41)
sweep(34);assert.equal(s.coins,43)
assert.match(l.buy('mill'),/Requires/)
assert.match(l.buy('machine'),/Earn/)
assert.equal(s.coins,43)
s.coins=50000
for(const [id,,cost] of l.nodes.slice(1)){
 const before=s.coins
 l.buy(id);assert.ok(l.owned(id),id);l.buy(id);assert.equal(s.coins,before-cost)
}
assert.equal(s.farm.machines,4)
const rate=f.income(),before=s.coins
f.update(600,600)
assert.ok(Math.abs((s.coins-before)/600-rate)<1)
assert.equal(l.settle(1000),0)
assert.equal(l.settle(9999999),Math.floor(rate*450))
assert.equal(l.settle(9999999),0)
const old={clock:0,coins:150},of=fields(new Scene(),old)
of.buy('machine');of.buy('lot')
const ol=ledger(old,of)
assert.ok(ol.owned('auto0')&&ol.owned('land1'))
assert.match(ol.buy('machine'),/Earn/)
console.log('PASS hay trail, all upgrades, earnings, cap, legacy save',rate)

old.bales=12;assert.equal(ol.deliver(),35);assert.equal(ol.deliver(),0)
old.harvests+=5;assert.equal(ol.deliver(),60)
old.catches=1;assert.equal(ol.deliver(),90)
assert.match(ol.ticket().text,/0\/24/)
console.log('PASS orders')
