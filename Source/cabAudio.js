// Short, event-driven mechanical sounds. The mix follows the vehicle master.
export function cockpitAudio(ac,master){
 if(!ac||!master)return {play(){},dispose(){}}
 const bus=ac.createGain(),active=new Set(),again=new Map()
 bus.connect(master)
 const noise=ac.createBuffer(1,Math.ceil(ac.sampleRate*.8),ac.sampleRate)
 const samples=noise.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
 let closed=false
 function play(key,s={}){
  if(closed||ac.state==='closed'||(again.get(key)||0)>ac.currentTime)return
  again.set(key,ac.currentTime+(key==='n'?.47:key==='i'?.32:.053))
  const now=ac.currentTime+.003
  function voice(delay,duration,f,end,vol,wave='noise',hold=0){
   const t=now+delay,stop=t+duration,env=ac.createGain()
   let src,filter
   if(wave==='noise'){
    src=ac.createBufferSource();src.buffer=noise
    filter=ac.createBiquadFilter();filter.type='bandpass';filter.Q.value=1.3
    src.connect(filter);filter.connect(env)
   }else{
    src=ac.createOscillator();src.type=wave;src.connect(env)
   }
   const pitch=(filter||src).frequency
   pitch.setValueAtTime(f,t);pitch.exponentialRampToValueAtTime(end,stop)
   env.gain.setValueAtTime(0,t)
   env.gain.linearRampToValueAtTime(vol,t+(hold?.013:.002))
   if(hold)env.gain.setValueAtTime(vol,t+hold)
   env.gain.exponentialRampToValueAtTime(.0001,stop)
   env.connect(bus)
   active.add(src)
   src.onended=()=>{active.delete(src);src.disconnect();filter?.disconnect();env.disconnect()}
   src.start(t);src.stop(stop+.006)
  }
  function tap(at,f=2200,vol=.2){
   voice(at,.046,f,f*.53,vol)
   voice(at,.059,f*.23,f*.16,vol*.31,'triangle')
  }
  function thump(at){
   voice(at,.145,151,49,.19,'sine')
   voice(at,.161,694,192,.3)
   tap(at+.013,1250,.17)
  }
  switch(key){
   case 'n':
    for(const [at,d] of [[0,.157],[.205,.247]]){
     tap(at,860,.11)
     for(const f of [377,479]){
      voice(at,d,f*1.007,f,.062,'sawtooth',d-.05)
      voice(at,d,f*2,f*1.994,.045,'sine',d-.05)
     }
    }
    break
   case 'h':case 't':{
    const set=key==='h'?s.parking:s.secured
    const count=set?(key==='h'?6:4):1
    for(let i=0;i<count;i++)tap(i*.034,1550+i*210,.18)
    voice(0,.21,740,267,.143)
    thump(count*.034+.016);break
   }
   case '[':case ']':case 'u':
    tap(0,key==='['?1070:1510)
    voice(.012,.109,370,1020,.154)
    thump(.092);break
   case 'i':
    tap(0)
    if(s.ignition){
     voice(.048,.506,164,387,.042,'sawtooth',.41)
     voice(.045,.51,607,1438,.11,'noise',.36)
     for(let i=0;i<5;i++)voice(.054+i*.091,.12,86+i*12,47,.141,'triangle')
     thump(.508);voice(.508,.46,124,54,.12,'triangle')
    }else{voice(.015,.377,97,32,.111,'triangle');thump(.139)}
    break
   case 'p':
    tap(0,2490);tap(.04,1100,.126)
    if(s.wipers)voice(.09,s.wipers===2?.26:.41,1453,499,.066,'noise',.11)
    break
   case 'g':tap(0,2390);voice(.052,.29,485,211,.064,'triangle');thump(.257);break
   case 'j':case 'l':case 'y':
    tap(0,key==='j'?2890:key==='l'?1820:2340)
    tap(.047,1210,.145)
    if(key==='y'&&s.fan)voice(.056,.69,281,852,.059,'noise',.28)
  }
 }
 function dispose(){
  if(closed)return
  closed=true;bus.disconnect()
  for(const src of active)src.stop()
  active.clear()
 }
 return {play,dispose}
}
