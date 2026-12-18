import {clamp,random} from './world.mjs'
// Per-individual recurrent sensory controller. Seeded variations around survival
// priors preserve recognizable species behaviour. Evaluate at most 5 times/sec.
const models=new WeakMap()
const drives=['Seek food','Take cover','Recover','Explore','Stay close','Find water']
export function instinct(a,t,alarm=0,company=0){
 const id=(a.personId||a.name)+'/'+a.kind+'/'+(a.generation||0)
 let m=models.get(a)
 if(!m||m.id!==id){
  const r=random(Array.from(id).reduce((v,c)=>Math.imul(v^c.charCodeAt(0),16777619),2166136261))
  const weights=Float32Array.from({length:16*12+12*16+6*12},()=>r()*.36-.18)
  m={id,weights,h:new Float32Array(16),q:new Float32Array(12),out:new Float32Array(6),at:-Infinity}
  models.set(a,m)
 }
 if(t>=m.at&&t-m.at<.2)return m.out
 m.at=t
 const {h,q,out,weights:w}=m
 const x=[(a.hunger??(100-(a.energy??75)))/100,alarm/100,1-(a.energy??70)/100,(a.stress||0)/100,(a.fear||0)/100,company,
  (a.thirst??0)/100,Math.sin(t*.12+(a.phase||0)),a.kind==='Fox'||a.kind==='Shark'?1:0,Math.min(1,(a._speed||0)/5),1,Math.cos(t*.083)]
 let k=0
 for(let j=0;j<16;j++){
  let v=h[j]*.52+x[j%12]*.95
  for(let i=0;i<12;i++)v+=w[k++]*x[i]
  h[j]=Math.tanh(v)
 }
 for(let j=0;j<12;j++){
  let v=q[j]*.32+h[j]
  for(let i=0;i<16;i++)v+=w[k++]*h[i]
  q[j]=Math.tanh(v)
 }
 const prior=[x[0]*3-x[1]*4,4*x[1]+x[4]*2,2.5*x[2]+x[3]-.8*x[1],.85-x[1]-x[0],x[5]+x[3]*.55,x[6]*3]
 let best=0
 for(let j=0;j<6;j++){
  let v=prior[j]-1
  for(let i=0;i<12;i++)v+=w[k++]*q[i]
  out[j]=clamp(.5+.5*Math.tanh(v))
  if(out[j]>out[best])best=j
 }
 a.drive=drives[best]
 return out
}
export function senses(a,t,dt,alarm,company=0){
 const scores=instinct(a,t,alarm,company)
 a.fear=(a.fear||0)+(alarm-(a.fear||0))*(1-Math.exp(-dt*(alarm?5:.68)))
 a.stress=(a.stress||0)+(a.fear-(a.stress||0))*(1-Math.exp(-dt*.41))
 a.emotion=a.fear>55?'Frightened':a.fear>22?'Alert':a.stress>18?'Recovering':a.energy<25?'Tired':a.energy>75?'Content':'Calm'
 return scores
}
