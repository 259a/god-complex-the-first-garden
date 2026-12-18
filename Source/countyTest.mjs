import assert from 'node:assert/strict'
import {Scene} from 'three'
import {fields} from './homesteadFields.js'
import {county} from './ranchCounty.js'
import {rodeo} from './rodeo.js'
import {valley} from './rangeValley.js'
const scene=new Scene(),s={coins:35000,perks:{fair:true}},range=valley(scene),hero={x:-18,y:0,z:0,angle:0}
const home=fields(scene,s),herd=rodeo(scene,s,range.solid),estate=county(scene,s,home,range,herd)
home.buy('machine');home.update(0,0)
const d=home.board(0),old=s.coins
home.update(8,8)
d.v=4;d.a=0
for(let x=-21.6;x<-13;x+=2.4)for(let z=-15;z<-3;z+=.45){d.x=x;d.z=z;home.mow(d)}
assert.equal(s.driven,1);assert.equal(s.coins-old,48);home.release()
for(const k of ['rider','rider','deed1','hand1'])estate.buy(k)
const st=s.coins
for(let i=0;i<1800;i++){
 herd.update(.05,i*.05,hero,0,false)
 if(i%4===0)estate.update(i*.05,.2,hero,null)
}
console.log(s.coins-st,s.roundups,s.harvests,herd.actors.filter((a,i)=>[4,8].includes(i)).map(a=>[a.x,a.z]))
assert.ok(s.roundups>=4);assert.ok(s.harvests>=10)
console.log('PASS driving, crew and sales')
