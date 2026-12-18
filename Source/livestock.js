import {instinct,senses} from './instinct.js'
import * as T from 'three'
import {clamp,random} from './world.mjs'

// All pens share the same draw calls. Animals remain stable references for inspection.
export function livestock(root,h,seed,pens){
  const rng=random((seed^0x92de739)>>>0),actors=[],rows=[],groups=[]
  const {sin,cos,atan2,hypot,exp,max,min,PI}=Math
  const cowNames='Hazel Clover Buttercup Maple Bramble Poppy Daisy Rosemary Juniper Dandelion Violet Honey Saffron Blossom'.split(' ')
  const sheepNames='Fern Snowdrop Moss Wisp Pearl Cotton Oat Thistle Willow Laurel Cloud Mist Flax Sage'.split(' ')
  const ink=0x20192b,cream=0xfff8df,pink=0xf9a893,hoof=0x392a30,gold=0xf8ae1e
  const total=pens.length*14
  const material=new T.MeshStandardMaterial({flatShading:true,roughness:.93})
  function batch(geometry,count){
    const m=new T.InstancedMesh(geometry,material,count)
    m.frustumCulled=false;m.castShadow=m.receiveShadow=true
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.count=0
    root.add(m);groups.push(m)
    return m
  }
  const ball=batch(new T.IcosahedronGeometry(1,0),total*28)
  const box=batch(new T.BoxGeometry(1,1,1),total*14)
  const point=batch(new T.ConeGeometry(1,1,5),total*4)
  const obj=new T.Object3D(),color=new T.Color()
  function put(mesh,x,y,z,w,l,d,c,yaw=0,rx=0,rz=0){
    obj.position.set(x,y,z);obj.scale.set(w,l,d);obj.rotation.set(rx,yaw,rz,'YXZ');obj.updateMatrix()
    mesh.setMatrixAt(mesh.count,obj.matrix)
    mesh.setColorAt(mesh.count++,color.setHex(c))
  }
  for(const [p,pen] of pens.entries()){
    for(let i=0;i<14;i++){
      const sheep=!!(i%2),index=p*7+(i>>1),product=sheep?'wool':'milk'
      const x=pen.x+((i%5)-2)*pen.w*.365,z=pen.z+((i/5|0)-1)*pen.d*.49+.52
      const actor={x,z,y:h(x,z),name:(sheep?sheepNames:cowNames)[index%14],kind:sheep?'sheep':'cow',
        activity:'Grazing',energy:65+30*rng(),fedUntil:0,product,progress:i<2?1:rng()*.95,
        get ready(){return this.progress>=1},
        collect(){if(!this.ready)return 0;this.progress=0;return 1}}
      actors.push(actor)
      rows.push({a:actor,i,pen,sheep,x,z,hue:sheep?[0xf1e9da,0xfff3d4,0xf4e6bf][index%3]:[0x342632,0x7e3d27,0x242330][index%3],
        angle:rng()*6.28,scale:.83*(.91+.13*rng())*(sheep?.72:1),phase:rng()*6.28,stride:0,pace:0,nod:0,sleep:0,
        tx:x,tz:z,next:0,drinking:false})
    }
  }
  function routine(q,t,dt,hour,weather){
    const {a,pen:p,i}=q,rest=hour<5.5||hour>=20.5,fed=a.fedUntil>t
    const drink=!rest&&Math.floor((hour-5.5)/3)===(i/3|0)
    const slot=(i%3-1)*1.05,tx=p.x+slot,tz=p.z-p.d+1.62
    const align=drink&&hypot(a.x-tx,a.z-tz)<.21
    if(drink){
      q.tx=tx;q.tz=tz
    }else if(t>=q.next||q.drinking){
      // A shared meadow shift gives a loose herd rhythm, with separate grazing spots.
      const shift=.57*sin(t*.29+Math.floor(i/5))
      q.tx=clamp(q.x+shift+(rng()-.5)*1.43,p.x-p.w+.77,p.x+p.w-.77)
      q.tz=clamp(q.z+(rng()-.5)*1.62,p.z-p.d+2.12,p.z+p.d-.77)
      q.next=t+3.2+rng()*4
    }
    q.drinking=drink
    const dx=q.tx-a.x,dz=q.tz-a.z,d=hypot(dx,dz)
    const walking=!rest&&!align&&d>.12
    const gain=1-exp(-dt*7),speed=(drink?1.88:weather===1?.55:.74)*(1+q.drive*.24)
    if(walking||align){
      const aim=align?PI:atan2(dx,dz)
      q.angle+=atan2(sin(aim-q.angle),cos(aim-q.angle))*gain
    }
    const step=walking?min(d,dt*speed):0
    if(step){a.x+=dx/d*step;a.z+=dz/d*step}
    q.stride+=step*9/q.scale
    q.pace+=((walking?1:0)-q.pace)*gain
    q.sleep+=((rest?1:0)-q.sleep)*min(dt*2.8,1)
    const graze=!rest&&!walking&&!align
    const bend=rest?.64:align?.94:graze&&sin(t*1.7+q.phase)<.72?1.38:0
    q.nod+=(bend-q.nod)*gain
    a.activity=rest?'Sleeping':align?'Drinking':drink?'Heading to water':walking?'Wandering':fed?'Enjoying feed':bend?'Grazing':'Resting'
    a.energy=clamp(a.energy+dt*((rest?1.3:align?2.1:walking?-1.32:.77)+(fed?3.3:0)-(weather&&!rest?.63:0)),0,100)
    a.progress=min(1,a.progress+dt*(fed?2:1)*(weather&&!fed?.74:1)*(.5+.005*a.energy)/(q.sheep?56:37))
  }
  function separate(dt){
    const gain=min(1,dt*10)
    for(let i=0;i<rows.length;i++){
      const q=rows[i],a=q.a
      for(let j=i+1;j<rows.length;j++){
        const b=rows[j]
        if(q.pen!==b.pen)break
        const dx=a.x-b.a.x,dz=a.z-b.a.z,r=(q.scale+b.scale)*.54,dist2=dx*dx+dz*dz
        if(dist2>=r*r)continue
        const d=Math.sqrt(dist2)||.0001,push=(r-d)*gain/d,weight=q.drinking?.14:b.drinking?.86:.5
        a.x+=dx*push*weight;a.z+=dz*push*weight;b.a.x-=dx*push*(1-weight);b.a.z-=dz*push*(1-weight)
      }
    }
    for(const {a,pen:p} of rows){
      a.x=clamp(a.x,p.x-p.w+.7,p.x+p.w-.7)
      a.z=clamp(a.z,p.z-p.d+1.52,p.z+p.d-.7)
      a.y=h(a.x,a.z)
    }
  }
  function body(q,t){
    const {a,sheep,hue,angle,scale:m,sleep}=q
    const u=sin(angle),v=cos(angle),tm=t*3+q.phase,step=sin(q.stride)*q.pace
    const belly=.565+.009*sin(tm)+.024*step*step-.27*sleep
    function part(mesh,x,y,z,w,l,d,c,rx=0,rz=0){
      put(mesh,a.x+(x*v+z*u)*m,a.y+(y+belly)*m,a.z+(z*v-x*u)*m,w*m,l*m,d*m,c,angle,rx,rz)
    }
    if(sheep){
      const fluff=.16+.094*a.progress
      part(ball,0,0,0,.35,.341,.517,hue)
      for(const side of [-1,1])for(let k=-1;k<=1;k++)part(ball,side*.158,.04,k*.256,fluff,.09+fluff,fluff+.04,hue)
      part(ball,0,.175,-.079,.31,.04+fluff,.39,cream)
      part(ball,0,.028,-.523,.124,.148,.13,cream)
    }else{
      part(ball,0,0,0,.35,.34,.585,cream)
      part(ball,.01,.018,-.31,.327,.315,.34,hue)
      part(ball,-.074,.045,.176,.293,.306,.314,hue)
      part(ball,.219,.044,.14,.149,.189,.179,hue)
      part(ball,0,-.242,-.18,.192,.105+.071*a.progress,.177,pink)
      const wag=.42*sin(tm*1.2)
      part(box,.2*sin(wag),-.087,-.589,.036,.414,.036,cream,0,wag)
      part(ball,.393*sin(wag),-.27,-.59,.058,.126,.058,hue,0,wag)
      part(box,0,.036,.366,.488,.42,.091,0x953625)
      part(ball,0,-.175,.43,.089,.108,.097,gold)
    }
    for(const side of [-1,1])for(const end of [-1,1]){
      const swing=.46*step*side*end,drop=belly-.128
      const x=.19*side,z=end*.305
      const foot=h(a.x+(x*v+z*u)*m,a.z+(z*v-x*u)*m)
      const len=max(.11,drop+(a.y-foot)/m-.048)
      part(box,x,-.128-len*.49,z-len*.49*sin(swing),.108,len,.112,sheep?hoof:cream,swing)
      part(box,x,-.128-len+.032,z-len*sin(swing),.121,.114,.136,ink,swing)
    }
    const nod=q.nod+.036*sin(tm*2)
    function head(mesh,x,y,z,w,l,d,c,tilt=0,roll=0){
      part(mesh,x,.049+y*cos(nod)-z*sin(nod),.35+z*cos(nod)+y*sin(nod),w,l,d,c,nod+tilt,roll)
    }
    const face=sheep?hoof:hue
    head(ball,0,.162,.183,.229,.259,.26,face)
    head(ball,0,.027,.355,.182,.126,.144,sheep?ink:pink)
    head(ball,0,.325,.184,sheep?.223:.103,sheep?.154:.124,.127,cream)
    for(const side of [-1,1]){
      head(ball,.077*side,.04,.463,.026,.033,.021,hoof)
      head(ball,.141*side,.196,.346,.038,.043-.038*sleep,.034,ink)
      head(ball,.251*side,.248,.129,.121,.053,.075,face,0,side*(.16+.125*sin(tm*1.5)))
      if(!sheep)head(point,.181*side,.373,.132,.059,.212,.06,0xffde9a,-.16,-side*.59)
    }
  }
  function update(t,dt,hour,weather,obstacles,observer){
    dt=max(0,dt)
    for(const g of groups)g.count=0
    for(const p of pens){
      const x=p.x,z=p.z-p.d+.55,y=h(x,z)
      put(box,x,y+.1,z,3.36,.21,.63,0x613922)
      for(const j of [-1,1]){
        put(box,x,y+.258,z+j*.284,3.36,.21,.081,0x92603b)
        put(box,x+j*1.63,y+.258,z,.102,.21,.57,0x92603b)
      }
      put(box,x,y+.29+.009*sin(t*2.5),z,3.2,.021,.5,0x4ac4d9)
    }
    for(const q of rows){q.oldX=q.a.x;q.oldZ=q.a.z
      const proximity=observer?hypot(observer.x-q.a.x,observer.z-10-q.a.z):Infinity
      const alarm=clamp(1-proximity/(observer?.mounted?4.75:1.82))*90
      q.a.hunger=100-q.a.energy
      q.drive=senses(q.a,t,dt,alarm,.77)[1]
      routine(q,t,dt,hour,weather)}
    separate(dt)
    for(const q of rows){
     let a=q.a
     if(obstacles?.blocked(a.x,a.y+1.25,a.z+10,.32*q.scale,.98*q.scale)){
      a.x=q.oldX;a.z=q.oldZ;a.y=h(a.x,a.z);q.next=t
     }
     body(q,t)
    }
    for(const g of groups){
      g.instanceMatrix.needsUpdate=true
      if(g.instanceColor)g.instanceColor.needsUpdate=true
    }
  }
  function getState(){
    return rows.map(({a,angle,tx,tz,next,drinking})=>({x:a.x,z:a.z,energy:a.energy,progress:a.progress,fedUntil:a.fedUntil,angle,tx,tz,next,drinking}))
  }
  function loadState(state){
    if(!Array.isArray(state))return
    rows.forEach((q,i)=>{
      const record=state[i]
      if(!record)return
      for(const k of ['x','z','progress','energy','fedUntil'])if(Number.isFinite(record[k]))q.a[k]=record[k]
      for(const k of ['angle','tx','tz','next'])if(Number.isFinite(record[k]))q[k]=record[k]
      q.drinking=!!record.drinking
      q.a.y=h(q.a.x,q.a.z)
    })
  }
  update(0,0,10,0)
  return {actors,update,getState,loadState}
}
