// Inherited two-neuron controller. Inputs are hunger, weather exposure and distance to food.
export function mind(a,exposed,near){
 const w=a.brain??=Array.from({length:9},(_,i)=>Math.sin(a.id*14.12+i*57.3))
 let hunger=(75-a.e)/30, danger=exposed?1-a.cold:0, d=Math.min(1,near*.08)
 let x=Math.tanh(hunger*w[0]+danger*w[1]+d*w[2]),y=Math.tanh(hunger*w[3]+danger*w[4]+d*w[5])
 return Math.tanh(x*w[6]+y*w[7]+w[8])
}
export function offspring(a,id){
 let brain=a.brain.map((w,i)=>Math.min(2,Math.max(-2,w+.24*Math.sin(id*37.4+i*3.79))))
 return {brain,parent:a.id,root:a.root||a.id,tag:null,order:null}
}
export function init(s){
 s.history??=[];s.samples??=[];s.used??={};s.decisions??=0
 s.next??=s.time+10
 if(!s.history.length)note(s,'The first census counted '+s.herd.length+' grazers on the island.')
}
export function note(s,line){
 s.history.push({time:s.time,line});if(s.history.length>120)s.history.shift()
}
export function record(s){
 if(!s.samples.length||s.time-s.samples.at(-1).t>=2){
 let k=s.herd.reduce((v,a)=>v+a.k,0)
 s.samples.push({t:s.time,i:s.herd.length-k,e:k})
 if(s.samples.length>180)s.samples.shift()
 }
}
export function census(s){
 let last=s.samples.at(-1),largest=0,families={},gen=0
 for(let a of s.herd){
 const key=a.root||a.id
 largest=Math.max(largest,families[key]=(families[key]||0)+1)
 gen=Math.max(gen,a.g)}
 let major=Object.keys(families).find(k=>families[k]===largest)
 return (last?'At '+Math.floor(s.time)+' seconds, '+s.herd.filter(a=>!a.k).length+' Ivory and '+s.herd.filter(a=>a.k).length+' Ember grazers remain. ':'')+
 (major?'The largest surviving family descends from number '+major+', with '+largest+' living members. The herd has reached generation '+gen+'.':'The island has fallen silent.')
}
export const places=[
 ['The windmill','Mara has a cellar full of grain. She can scatter it over the island or trade it for essence.',['Scatter grain','Restore every meadow.','grain'],['Trade it','Receive 35 essence.','power']],
 ['The lantern house','The keepers have room to shelter one herd. Which should they take in?',['Ivory','Restore Ivory energy and grant 22 seconds of shelter.','ivory'],['Ember','Restore Ember energy and grant 22 seconds of shelter.','ember']],
 ['The orchard','The fruit is ripe. Leave it for the grazers or save seeds for the cold?',['Open the orchard','Restore energy to every grazer.','heal'],['Keep the seeds','Double natural food growth for 35 seconds.','grow']],
 ['The dye house','The shepherd has two dyes for painting protective marks.',['Indigo','Raise frost tolerance by 15 points.','cold'],['Ochre','Reduce energy use for 24 seconds.','rest']],
 ['The old gate','Light gathers beneath the arch. The inscription promises one gift.',['Ring the stones','Call every herd for 12 seconds.','call'],['Hold the sky','Suppress harsh weather for 18 seconds.','clear']],
 ['The wandering sail','Two passenger herds wait offshore. Only one can land.',['Land Ivory','Bring up to eight Ivory grazers ashore.','addI'],['Land Ember','Bring up to eight Ember grazers ashore.','addE']]]
export const events=[
 ['A bell in the mist','The keeper finds a bronze bell buried in the sand. Sound carries far over the water.',['Ring it','Call grazers to all stones for 12 seconds.','call'],['Melt it down','Gain 35 essence.','power']],
 ['The stolen harvest','The flock has cracked the granary doors. You can still save half the seed.',['Leave it open','Restore the energy of both herds.','heal'],['Replant','Double natural growth for 35 seconds.','grow']],
 ['A red moon','Both herds crowd the same shelter. The smaller animals are being pushed out.',['Guide Ivory','Restore and shelter Ivory for 22 seconds.','ivory'],['Guide Ember','Restore and shelter Ember for 22 seconds.','ember']],
 ['Ice in the wells','A vein of blue stone is cooling the river. Its dust clings to the animals.',['Leave the dust','Raise inherited frost tolerance by 15 points.','cold'],['Warm the river','Suppress harsh weather for 18 seconds.','clear']],
 ['The last ferry','A distant island is sinking. The ferryman can make one crossing.',['Rescue Ivory','Up to eight new Ivory settlers.','addI'],['Rescue Ember','Up to eight new Ember settlers.','addE']],
 ['A thousand moths','Pollen hangs over the fields. The miller waits for your signal.',['Open the sails','Restore every meadow.','grain'],['Let them sleep','Reduce energy use for 24 seconds.','rest']],
 ['The split sky','Lightning forks above the mountain. Its charge will fade in moments.',['Ground the bolt','Gain 35 essence.','power'],['Seal the clouds','Suppress harsh weather for 18 seconds.','clear']],
 ['The quiet season','An old path has opened through the valley.',['Gather the herd','Call grazers to all stones for 12 seconds.','call'],['Protect the young','Reduce energy use for 24 seconds.','rest']]]
export const eventId=s=>(s.seed+s.decisions*3)%events.length
export function apply(s,id){
 if(id==='grain')for(let f of s.food)f.f=1
 if(id==='power')s.power=Math.min(100,s.power+35)
 if(id==='heal')for(let a of s.herd)a.e=100
 if(id==='cold')for(let a of s.herd)a.cold=Math.min(1,a.cold+.15)
 if(id==='call')for(let b of s.stones){b.called=true;s.zones.push({x:b.x,z:b.z,t:2,life:12})}
 if(['rest','clear','grow','ivory','ember'].includes(id)){
 s[id]=s.time+({rest:24,clear:18,grow:35,ivory:22,ember:22})[id]
 if(id==='ivory'||id==='ember')for(let a of s.herd)if(a.k===Number(id==='ember'))a.e=100}
 if(id==='addI'||id==='addE'){
 let k=Number(id==='addE')
 for(let i=0;i<8&&s.herd.length<180;i++)s.herd.push({id:++s.id,x:Math.sin(i)*.8,z:7+Math.cos(i)*.8,e:96,g:1,k,cold:k?.66:.34,speed:1,a:i,age:4})
 }
}

