import {clamp,random} from './world.mjs'

// A sparse feed-forward policy with two rectified hidden layers. The named
// connections encode hand-tuned priors. Birth seed and generation determine
// private synaptic gains and output biases; learned history is an input,
// not a promise that the model was trained on player data.
const brains=new WeakMap()
const focus=['Reserves','Neighbour','Health','Clean water','Livelihood','Community','Family','Energy','Income','Hydration','Apprenticeship','Trust','Nutrition','Kinship','Companionship']
export function personality(a,citySeed,packed){
 const seed=(citySeed^Math.imul(a.id+19,0x9e3779b1)^Math.imul(a.generation,0x72e34a93))>>>0
 const r=random(seed),weights=new Float32Array(50)
 for(let i=0;i<27;i++)weights[i]=.84+.32*r()
 for(let i=27;i<42;i++)weights[i]=(r()-.5)*.52
 for(let i=42;i<50;i++)weights[i]=.78+.44*r()
 brains.set(a,weights)
 const stored=Number.isSafeInteger(packed)
 const read=()=>{const v=packed%101;packed=Math.floor(packed/101);return v}
 const confidence=stored?read()/100:0
 const trust=stored?read():clamp(49+Math.round(a.bond*.46),0,100)
 const attachment=stored?read():40+Math.floor(42*r())
 const scarcity=stored?read():18+Math.floor(29*r())
 a.mind={seed,intent:a.decision,confidence,focus:focus[a.intentIndex??0],trust,attachment,scarcity}
}
export function memory(a){
 const m=a.mind
 return Math.round(100*m.confidence)+101*(m.trust+101*(m.attachment+101*m.scarcity))
}
export function memoryOfKin(a,age,role,name){
 const r=random(Math.imul(a.id+1,19087)^Math.imul(age+role,0x105d7)^Math.imul(name.charCodeAt(0),0x41c64e6d))
 return {bond:42+Math.floor(r()*49),skill:role===1?1+Math.floor(r()*3):0}
}

// Scratch vectors are reused. Scores are computed synchronously only when
// a resident reviews a plan, staggered by local household number.
const features=new Float32Array(15),drives=new Float32Array(12),context=new Float32Array(8),outputs=new Float32Array(15)
const positive=x=>x>0?x:0
export function choose(a,b,c,eligible,festival){
 const m=a.mind,w=brains.get(a),f=features,d=drives,o=outputs
 // The short memory is bounded and quantized so saves replay exactly.
 m.trust=clamp(Math.round(.78*m.trust+.22*(50+.5*a.bond)),0,100)
 m.scarcity=clamp(Math.round(m.scarcity*.72+28*Math.max(1-a.food/100,a.thirst/100,c.water<18?.98:0)),0,100)
 let relations=0,dependents=0
 for(const k of a.kin){
   relations+=k.bond
   if(k.role==='Child'||k.role==='Elder')dependents++
 }
 m.attachment=clamp(Math.round(.84*m.attachment+.16*(a.kin.length?relations/a.kin.length:48)),0,100)
 f[0]=(100-a.health)*.01;f[1]=a.thirst*.01;f[2]=(100-a.food)*.01
 f[3]=1-a.energy*.01;f[4]=clamp(1-c.water/36);f[5]=clamp(1-a.coins/31)
 f[6]=clamp(a.coins/40);f[7]=clamp(1-b.food/55);f[8]=m.trust*.01
 f[9]=m.attachment*.01;f[10]=clamp(dependents*.42)
 f[11]=1-a.happiness*.01;f[12]=clamp(a.steady/10);f[13]=m.scarcity*.01;f[14]=festival?1:0
 for(let j=0;j<15;j++)f[j]*=w[j]
 const giving=a.trait==='Generous',career=a.trait==='Ambitious',social=a.trait==='Sociable'
 d[0]=positive(1.53*f[0]+.19*f[1]+.16*f[2]-.21)
 d[1]=positive(1.73*f[1]+.47*f[4]-.53)
 d[2]=positive(1.54*f[2]+.24*f[13]-.48)
 d[3]=positive(1.86*f[3]+.31*f[0]-.62)
 d[4]=positive(f[7]+.41*f[8]+.32*giving-.21*f[13])
 d[5]=positive(.81*f[5]+.34*f[13]+.13*f[10]+.17*(a.trait==='Thrifty'))
 d[6]=positive(.62*f[6]+.42*f[12]+.35*career-.23*f[3])
 d[7]=positive(.44*f[14]+.66*f[11]+.33*f[8]+.39*social+.16*giving)
 d[8]=positive(.51*f[9]+.41*f[10]+.31*f[12]+.2*giving+.19*social-.13*f[5])
 d[9]=positive(.94-f[8]+.25*f[14]+.27*social)
 d[10]=positive(1.44*f[4]+.14*f[13]+.28*(a.trait==='Resourceful'))
 d[11]=positive(.86*f[12]+.45*f[6]-.29*f[0]-.31*f[2])
 for(let j=0;j<12;j++)d[j]*=w[15+j]
 o[0]=.35+.42*d[5]+.15*d[2]+.16*(a.trait==='Cautious')
 o[1]=1.21+2.41*d[4]+.19*d[7]
 o[2]=2.88+2.46*d[0]+.14*d[1]
 o[3]=4.63+1.44*d[10]+.19*d[1]
 o[4]=.38+1.38*d[6]+.47*d[11]-.26*d[5]
 o[5]=.09+.94*d[7]+.3*d[4]-.31*d[2]
 o[6]=1.08+.91*d[8]+1.31*d[11]+.31*d[7]
 o[7]=.1+1.44*d[3]+.76*d[0]
 o[8]=.08+1.29*d[5]+.56*d[6]-.66*d[3]
 o[9]=2.76+1.51*d[1]+.54*d[10]
 o[10]=.36+.74*d[8]+.58*d[6]+.35*d[11]
 o[11]=.27+1.51*d[9]+.25*d[7]
 o[12]=1.83+1.67*d[2]+.42*d[5]
 o[13]=.27+.91*d[8]+.28*d[0]+.25*d[7]
 o[14]=.12+.89*d[7]+.43*d[9]+.38*d[4]-.21*d[3]
 // A second nonlinear layer combines conflicting drives. Residual drive
 // scores retain urgent signals when context strongly favours a social task.
 const h=context
 h[0]=positive(.73*d[0]+.54*d[1]+.33*d[2]-.42)
 h[1]=positive(.66*d[3]+.42*d[5]-.28*d[6]-.37)
 h[2]=positive(.71*d[4]+.5*d[8]-.41*d[2]-.38)
 h[3]=positive(.6*d[6]+.61*d[11]-.47*d[5]-.36)
 h[4]=positive(.62*d[9]+.76*d[7]-.42*d[3]-.54)
 h[5]=positive(.47*d[6]+.65*d[8]-.34*d[3]-.32)
 h[6]=positive(.54*d[10]+.43*d[5]+.37*d[2]-.57)
 h[7]=positive(.78*d[7]+.31*d[8]-.27*d[9]-.46)
 for(let j=0;j<8;j++)h[j]*=w[42+j]
 o[0]+=.31*h[6];o[1]+=.49*h[2];o[2]+=.48*h[0];o[3]+=.34*h[6]
 o[4]+=.42*h[3]-.32*h[6];o[5]+=.52*h[7]-.33*h[1]
 o[6]+=.37*h[5]+.24*h[7];o[7]+=.54*h[1];o[8]+=.41*h[3]-.39*h[1]
 o[9]+=.42*h[0];o[10]+=.53*h[5];o[11]+=.64*h[4]
 o[12]+=.33*h[6];o[13]+=.24*h[2]+.17*h[5];o[14]+=.22*h[7]+.24*h[4]
 let best=-Infinity,next=-Infinity,action=0
 for(let j=0;j<15;j++)if(eligible&(1<<j)){
   const score=o[j]+w[j+27]-(a.intentIndex===j?.17:0)
   if(score>best){next=best;best=score;action=j}
   else if(score>next)next=score
 }
 // Relative preference for the winner over the strongest alternative.
 m.confidence=Math.round(100/(1+Math.exp(next-best)))/100
 m.focus=focus[action];a.intentIndex=action
 return action
}

