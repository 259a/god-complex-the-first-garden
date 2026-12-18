import {instinct,senses} from './instinct.js'
import {DAY} from './calendar.js'
import * as T from 'three'
import {random,clamp} from './world.mjs'

export function fauna(root,h,seed,obstacles){
  const {sin,cos,hypot,atan2,min,max,abs,exp,PI}=Math, tau=PI*2
  const rng=random(seed+4861),actors=[],groups=[],trees=[],flocks=[]
  const cream=0xfff1c8,ink=0x231c2d,umber=0x47242a,honey=0xe69944
  const sides=[-1,1],o=new T.Object3D(),tint=new T.Color()
  const twig=new T.Vector3(),up=new T.Vector3(0,1,0)
  const standard=new T.MeshStandardMaterial({flatShading:true,roughness:.91})
  function batch(g,n,fixed=false){
    const b=new T.InstancedMesh(g,standard,n)
    b.frustumCulled=false;b.count=0;b.receiveShadow=b.castShadow=true;root.add(b)
    if(!fixed){groups.push(b);b.instanceMatrix.setUsage(T.DynamicDrawUsage)}
    return b
  }
  const round=batch(new T.IcosahedronGeometry(1,0),1050),bar=batch(new T.BoxGeometry(),600)
  const spike=batch(new T.ConeGeometry(1,1,5),165)
  const wood=batch(new T.CylinderGeometry(.74,1,1,6),180,true),leaves=batch(new T.DodecahedronGeometry(1),180,true)
  function commit(mesh,c){
    o.updateMatrix();mesh.setMatrixAt(mesh.count,o.matrix)
    mesh.setColorAt(mesh.count++,tint.setHex(c))
  }
  function put(mesh,x,y,z,w,l,d,c,a=0,rx=0,rz=0){
    o.position.set(x,y,z);o.scale.set(w,l,d);o.rotation.set(rx,a,rz,'YXZ');commit(mesh,c)
  }
  function segment(mesh,x,y,z,dx,dy,dz,w,c){
    o.position.set(x+dx*.5,y+dy*.5,z+dz*.5)
    twig.set(dx,dy,dz);o.scale.set(w,max(.001,twig.length()),w)
    o.quaternion.setFromUnitVectors(up,twig.normalize());commit(mesh,c)
  }
  function group(kind,x,z){const g={kind,x,z,list:[]};return g}
  function add(g,name,x,z,radius,size,coat){
    size*=.83
    const kind=g.kind,phase=rng()*tau
    const a={name,kind,x,y:h(x,z),z,angle:phase,energy:65+rng()*32,activity:'Resting',eyeHeight:size*.7,
      phase,radius,size,coat,stride:phase,pace:0,head:0,sleep:0,fedUntil:0,tx:x,tz:z,next:0,
      vx:0,vy:0,vz:0,bank:0,rest:0}
    g.list.push(a);actors.push(a)
    return a
  }
  const markets=[[-57,27],[54,27],[0,50]].map(([x,z])=>group('Market',x,z))
  const petNames='Biscuit Otter Clove Peaches Boots Taffy Noodle Pepper Pistachio Beryl Fen Dusty'.split(' ')
  for(let j=0;j<markets.length;j++){
    const g=markets[j]
    for(let i=0;i<4;i++){
      const cat=i%2===0,r=cat?.305:.445
      let a=add(g,petNames[j*4+i],g.x+1.03*sin(i*PI/2),g.z+1.65*cos(i*PI/2),r,cat?.61:.96,[honey,0xab5328,0x5e6479,0xefbd6e,0xffe7aa,0x542c2a][(j*2+i)%6])
      a.kind=cat?'Cat':'Dog'
    }
  }
  // Every climbing route is tied to the physical trunk and a horizontal limb.
  const troop=group('Monkey',-52,-10)
  for(let i=0;i<15;i++){
    let theta=i*2.39996,r=1.7+Math.sqrt(i/15)*7.1,x=-52+sin(theta)*r,z=-10+cos(theta)*r
    const y=h(x,z),b=2.35+rng()*1.55,L=1.19+rng()*.5,dir=rng()*tau,u=sin(dir),v=cos(dir)
    const home={x,y,z,b,L,u,v,dir};trees.push(home)
    segment(wood,x,y-.22,z,0,b+1.52,0,.255,0x694125)
    segment(wood,x,y+b,z,u*L,0,v*L,.13,0x754129)
    segment(wood,x,y+b-.68,z,u*.86,.7,v*.86,.122,0x794b2c)
    for(let j=0;j<4;j++){
      const rot=dir+j*1.57+.8,s=sin(rot),c=cos(rot)
      segment(wood,x,y+b-.16,z,s*1.24,1.38,c*1.24,.139,0x563728)
      segment(wood,x,y+.52,z,s*.68,-.58,c*.68,.145,0x6e4424)
      put(leaves,x+s*1.19,y+b+1.55+rng()*.45,z+c*1.19,1.18,.86,.99,[0x488646,0x206247,0x7caa44,0x276c4f][j],theta)
      if(j<3)put(leaves,x+s*1.82,y+b+1.14,z+c*1.82,.46,.59,.63,0x428543,rot)
    }
    put(leaves,x,y+b+2.39,z,1.71,1.07,1.52,0x709d37,dir)
    if(i%3===0||i===7){
      let a=add(troop,['Fig','Pip','Kaju','Chiku','Pom','Mango'][troop.list.length],x+u*L,z+v*L,.35,.89,0x874421)
      a.tree=home;a.track=1;a.y=y+b+.11
    }
  }

  const herd=group('Stag',46,-20)
  for(let i=0;i<12;i++){
    const dx=(i%4-1.5)*1.84,dz=(Math.floor(i/4)-1)*2.4
    const a=add(herd,['Rowan','Elkwood','Flint','Birch','Ash','Reed','Larch','Buckthorn','Oak','Frost','Alder','Aster'][i],
      herd.x+dx,herd.z+dz,.76,1.48+rng()*.24,[0xa45528,0xc78042,0x934827][i%3])
    a.dx=dx;a.dz=dz
  }
  // A smoothed random guide steers each flock. Individual swifts retain momentum.
  for(const [i,[x,z]] of [[-53,7],[49,-4],[0,43]].entries()){
    const flock=group('Swift',x,z)
    Object.assign(flock,{gx:x,gz:z,vx:2.4,vz:-1.6,turn:rng()*tau,next:0})
    flocks.push(flock)
    for(let j=0;j<8;j++){
      const a=add(flock,['West','East','South'][i]+' swift '+(j+1),x+sin(j*2.4)*4,z+cos(j*2.4)*4,.43,.94,0x25314a)
      a.y=7+rng()*2;a.vx=2.4;a.vz=-1.6;a.vy=0;a.angle=atan2(a.vx,a.vz);a.eyeHeight=.04
    }
  }
  function face(a,goal,dt){
    a.angle+=atan2(sin(goal-a.angle),cos(goal-a.angle))*(1-exp(-dt*6.1))
  }
  function settle(a,dt,night,speed,nod){
    a.sleep+=((night?1:0)-a.sleep)*(1-exp(-dt*2))
    a.pace+=(speed-a.pace)*(1-exp(-dt*7))
    a.head+=(nod-a.head)*(1-exp(-dt*4))
    a.energy=clamp(a.energy+dt*(night?.64:speed>.16?-.21:.14),20,100)
  }
  function separate(g,flying=false){
    const list=g.list
    for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
      const a=list[i],b=list[j],r=(a.radius+b.radius)*1.014
      const dx=a.x-b.x,dz=a.z-b.z,dy=flying?a.y-b.y:0,d2=dx*dx+dz*dz+dy*dy
      if(d2>=r*r)continue
      const d=Math.sqrt(d2)||1e-5,q=(r-d)*.502/d
      a.x+=q*dx;a.z+=q*dz;b.x-=q*dx;b.z-=q*dz
      if(flying){a.y+=q*dy;b.y-=q*dy}
    }
  }
  let calendarOffset=0
  function shift(t){
    const phase=(((t+calendarOffset)/DAY)%4+4)%4
    const f=phase<1?0:phase<2?phase-1:phase<3?1:4-phase
    const ease=f*f*(3-2*f)
    herd.x=46+2*ease;herd.z=-20+35*ease
    return f>0&&f<1
  }
  function walk(g,t,dt,hour,weather){
    const stag=g===herd,moving=stag&&shift(t)
    for(const a of g.list){
      a.prevX=a.x;a.prevZ=a.z
      const cat=a.kind==='Cat',night=hour<(cat?4.7:5.4)||hour>(cat?22.4:20.6)
      if(t>=a.next){
        const angle=rng()*tau,r=stag?1.43*rng():.5+2.35*rng()
        a.tx=g.x+(a.dx||0)+(stag?r*sin(angle):clamp(r*sin(angle),-.99,.99));a.tz=g.z+(a.dz||0)+r*cos(angle)
        a.next=t+3+rng()*(stag?7:5)+(weather===1?3:0)
        a.rest=rng()
      }
      const range=walker?hypot(walker.x-a.x,walker.z-a.z):Infinity
      const alarm=100*clamp(1-range/(walker?.mounted?5.4:stag?3.9:1.75))
      a.hunger=100-a.energy
      const neu=senses(a,t,dt,alarm,.61)
      if(alarm>20&&neu[1]>.28){
        a.tx=a.x+(a.x-walker.x)*1.23;a.tz=a.z+(a.z-walker.z)*1.23;a.next=t+.75
      }
      const dx=a.tx-a.x,dz=a.tz-a.z,d=hypot(dx,dz)
      const walking=!night&&d>.09
      if(walking){
        face(a,atan2(dx,dz),dt)
        const delta=min(d,dt*(stag?1.54:cat?.87:1.19)*(1+neu[1]*.38)*(weather===1?.77:1))
        a.x+=delta*dx/d;a.z+=delta*dz/d;a.stride+=delta*8.2/a.size
      }
      const sniff=stag||a.rest>.52
      a.activity=night?'Sleeping':walking?(stag?(moving?'Migrating':'Following the herd'):cat?'Prowling':'Exploring the market'):stag?'Grazing':sniff?'Sniffing':cat?'Grooming':'Watching the stalls'
      if(walking&&a.fear>30)a.activity='Moving away from Rowan'
      settle(a,dt,night,walking?1:0,night?.8:walking?0:sniff?1.33+.08*sin(4*t+a.phase):cat?.78+.19*sin(t*7):.08)
    }
    for(let iter=0;iter<12;iter++){separate(g);if(!stag)for(const a of g.list)a.x=clamp(a.x,g.x-1.08,g.x+1.08)}
    for(const a of g.list){
     if(obstacles?.blocked(a.x,h(a.x,a.z),a.z,a.radius,.87)){
      a.x=a.prevX;a.z=a.prevZ;a.next=t
      for(let i=0;i<22&&obstacles.blocked(a.x,h(a.x,a.z),a.z,a.radius,.87);i++){
       a.x=a.prevX+.38*Math.sqrt(i+1)*sin(i*2.4);a.z=a.prevZ+.38*Math.sqrt(i+1)*cos(i*2.4)
      }
     }
     a.y=h(a.x,a.z)
    }
  }
  function climb(t,dt,hour){
    for(const a of troop.list){
      const m=a.tree,night=hour<5.6||hour>19.6
      // track 0..1 is continuous along the clearing floor, trunk and upper branch.
      const target=night?1:.5+.82*sin(t*.171+a.phase)
      const goal=clamp(target),travel=clamp(goal-a.track,-dt*.205,dt*.205)
      a.track+=travel
      const k=a.track,ascending=travel>0,onGround=k<.24,onBranch=k>.75
      const reach=onGround?.42+(.24-k)*6.5:onBranch?.42+(m.L-.42)*(k-.75)*4:.42
      a.x=m.x+m.u*reach;a.z=m.z+m.v*reach
      const floor=h(a.x,a.z)
      a.y=floor+(m.y+m.b+.11-floor)*clamp((k-.24)/.51)
      const rest=abs(travel)<1e-6,sleeping=night&&k>.995
      if(!rest)face(a,m.dir+(onBranch?ascending?0:PI:onGround&&!ascending?0:PI),dt)
      a.stride+=abs(travel)*46
      a.activity=sleeping?'Sleeping in the canopy':onGround?(rest?'Foraging':'Scampering'):onBranch?(rest?'Picking fruit':'Balancing'):(ascending?'Climbing':'Climbing down')
      settle(a,dt,sleeping,rest?0:1,sleeping?.94:onGround&&rest?1.12:onBranch?.31:-.27)
    }
  }
  function fly(g,t,dt,hour,weather){
    if(t>=g.next){
      g.turn+=(rng()-.5)*2.95;g.next=t+2+rng()*4.5
    }
    const ex=g.x-g.gx,ez=g.z-g.gz,rate=(1-exp(-dt*.88))
    const xlim=g.z===43?1.3:1,zlim=g.z===43?.58:1.4
    g.vx+=rate*(sin(g.turn)*4.2+ex*(.28/xlim)-g.vx)
    g.vz+=rate*(cos(g.turn)*4.2+ez*(.28/zlim)-g.vz)
    g.gx+=dt*g.vx;g.gz+=dt*g.vz
    for(const a of g.list){
      let sx=0,sy=0,sz=0,x=0,z=0
      for(const b of g.list)if(a!==b){
        x+=b.vx;z+=b.vz
        const dx=a.x-b.x,dz=a.z-b.z,dy=a.y-b.y,d=dx*dx+dy*dy+dz*dz
        if(d<5.5){const q=(5.5-d)/(d+.2);sx+=dx*q;sy+=dy*q;sz+=dz*q}
      }
      const wave=t*.65+a.phase,updraft=weather===-1?1.8:0
      const ax=.42*(g.gx-a.x)+g.vx+.38*(x/7-a.vx)+1.25*cos(wave)+sx
      const az=.42*(g.gz-a.z)+g.vz+.38*(z/7-a.vz)+1.4*sin(wave*.92)+sz
      const alarm=walker?clamp(1-hypot(a.x-walker.x,a.z-walker.z)/6)*78:0
      const urge=senses(a,t,dt,alarm,.82)
      const y=max((obstacles?.roof(a.x+a.vx*.85,a.z+a.vz*.85,1.32)??-Infinity)+1.4,h(a.x,a.z)+4.4,8.6+urge[1]*1.67+updraft+1.42*sin(.56*t+a.phase)+1.5*sin(.23*t))
      const ease=1-exp(-dt*1.72)
      a.vx+=ease*(ax-a.vx);a.vz+=ease*(az-a.vz);a.vy+=ease*(clamp(y-a.y+.48*sy,-2,2)-a.vy)
      const dir=atan2(a.vx,a.vz),turn=atan2(sin(dir-a.angle),cos(dir-a.angle))
      a.bank+=(clamp(-turn*1.65,-.82,.82)-a.bank)*ease
      face(a,dir,dt*.54)
      a.x+=dt*a.vx;a.y+=dt*a.vy;a.z+=dt*a.vz
      a.activity=hour<5||hour>=20?'Night flight':sin(t*1.62+a.phase)>.05?'Flapping':'Gliding'
      a.energy=clamp(a.energy+(a.activity==='Flapping'?-.33:.28)*dt,30,100)
    }
    separate(g,true)
    if(obstacles)for(let a of g.list)a.y=max(a.y,obstacles.roof(a.x,a.z,.71)+.82,h(a.x,a.z)+.8)
  }
  function render(a,t){
    const {kind,angle,phase,size:m,sleep,pace,stride,coat}=a
    const cat=kind==='Cat',dog=kind==='Dog',monkey=kind==='Monkey',stag=kind==='Stag'
    const u=sin(angle),v=cos(angle),cycle=3.5*t+phase
    const climbing=monkey&&a.track>=.24&&a.track<=.75
    const torso=stag?.554:monkey?.35:.382,hip=torso-(torso-.196)*sleep+.008*sin(cycle)+.018*sin(2*stride)*pace
    const l=stag?.292:monkey?.17:.223
    function part(mesh,x,y,z,w,b,d,c,rx=0,rz=0){
      put(mesh,a.x+(x*v+z*u)*m,a.y+(hip+y)*m,a.z+(z*v-x*u)*m,w*m,b*m,d*m,c,angle,rx,rz)
    }
    function link(mesh,x,y,z,dx,dy,dz,w,c){
      segment(mesh,a.x+(x*v+z*u)*m,a.y+(hip+y)*m,a.z+(z*v-x*u)*m,(dx*v+dz*u)*m,dy*m,(dz*v-dx*u)*m,w*m,c)
    }
    if(kind==='Swift'){
      const flap=.42*sin(23*t+phase)*clamp(.43+sin(t*1.62+phase),.04,1)
      const tilt=-atan2(a.vy,hypot(a.vx,a.vz))
      const flying=(mesh,x,y,z,w,b,d,c,rz=0)=>part(mesh,x*cos(a.bank)-y*sin(a.bank),y*cos(a.bank)+x*sin(a.bank)-hip,z,w,b,d,c,tilt,rz+a.bank)
      flying(round,0,0,0,.081,.075,.23,coat)
      flying(round,0,-.035,.087,.073,.062,.135,cream)
      flying(round,0,.035,.16,.068,.069,.089,ink)
      for(const s of sides){
        const x=.293*cos(flap),y=.293*sin(flap)
        flying(round,x*s*.5,y*.5,.022,.195,.038,.103,0x364057,s*flap)
        flying(round,(x+.13)*s,y+.13*sin(flap*1.6),-.055,.21,.026,.087,0x1d1d35,s*flap*1.5)
        flying(bar,s*.04,0,-.222,.035,.024,.161,ink)
      }
      return
    }
    const height=climbing?.278:stag?.253:monkey?.23:.191
    part(round,0,0,0,.19,height,climbing?.173:l+.151,coat)
    part(round,0,-.041,l*.545,.167,height*.86,.217,monkey?0xe69e5b:cream)
    if(stag){
      for(const s of sides)for(let i=0;i<3;i++)part(round,s*.154,.063,-.013-i*.078,.026,.025,.027,cream)
      part(round,0,.035,-.409,.078,.112,.116,cream,-.55)
    }else{
      let x=0,y=.033,z=-l-.068
      const segments=monkey?7:cat?5:3
      for(let k=0;k<segments;k++){
        const dir=dog?.56:monkey?k*.79-.5:k*.57+.2
        const dx=(dog?.09:.026)*sin(cycle*(dog?2.86:1)-k*.32)*(1-sleep)
        const dy=.108*sin(dir)*(1-.83*sleep),dz=-.113*cos(dir)
        link(bar,x,y,z,dx,dy,dz,cat?.049:monkey?.041:.082,k===segments-1?cream:coat)
        x+=dx;y+=dy;z+=dz
      }
      if(dog){
        part(bar,0,.055,.206,.33,.27,.086,0x247987)
        part(round,0,-.09,.271,.052,.052,.033,0xffb533)
      }
    }
    for(const side of sides)for(const end of sides){
      const swing=sin(stride)*pace*side*end
      const x=.114*side,z=l*end*.82,reach=.128*swing
      const heightAt=h(a.x+(x*v+(z+reach)*u)*m,a.z+((z+reach)*v-x*u)*m)
      const footY=(monkey&&a.track>.235?0:(heightAt-a.y)/m)-hip+.034+.068*max(0,swing)
      const y=climbing?.14*end:-.043
      const dz=climbing?.274:reach,dy=climbing?.12*swing:footY-y
      const knee=climbing?.135:dz*.47-.064*end*(1-sleep)
      link(bar,x,y,z,0,dy*.48,knee,stag?.071:.078,coat)
      link(bar,x,y+dy*.48,z+knee,0,dy*.52,dz-knee,stag?.049:.056,stag||monkey?umber:cream)
      part(round,x,y+dy,z+dz,.056,.049,.075,stag||monkey?ink:cream)
    }
    const bend=a.head+.022*sin(cycle),base=climbing?.235:.039
    function head(mesh,x,y,z,w,b,d,c,rx=0,rz=0){
      part(mesh,x,base+y*cos(bend)-z*sin(bend),l+z*cos(bend)+y*sin(bend),w,b,d,c,bend+rx,rz)
    }
    const ny=stag?.339:.167,nz=stag?.312:dog?.181:.131
    head(round,0,ny*.52,nz*.37,.147,ny*.77,.153,coat,.53)
    head(round,0,ny,nz,monkey?.216:.18,.18,.193,coat)
    const face=monkey?0xffbd7a:cream
    if(monkey)head(round,0,ny,nz+.103,.174,.143,.114,face)
    head(round,0,ny-.06,nz+.134,.128,.085,cat?.079:.147,face)
    head(round,0,ny-.038,nz+(cat?.208:.247),.048,.029,.034,cat?0xff8b72:ink)
    const blink=sin(1.52*t+phase)>.996
    for(const s of sides){
      head(round,.087*s,ny+.033,nz+(monkey?.195:.164),.032,blink?.005:.038-.033*sleep,.029,ink)
      if(monkey)head(round,s*.206,ny+.023,nz,.079,.089,.045,face)
      else if(dog)head(round,s*.151,ny+.033,nz-.031,.079,.152,.092,umber,-.12+.17*pace*sin(stride),s*.18)
      else head(spike,s*.134,ny+.142,nz-.024,.082,.176,.069,cat?coat:umber,-.23,-s*.56)
      if(stag){
        head(bar,s*.083,ny+.231,nz,.036,.274,.042,umber,-.37,-s*.257)
        head(spike,s*.137,ny+.423,nz-.069,.035,.196,.033,umber,.02,-s*.24)
        head(spike,s*.16,ny+.322,nz+.009,.035,.171,.035,umber,.61,-s*.65)
      }
    }
    a.eyeHeight=max(.1,(hip+base+(ny+.033)*cos(bend)-(nz+.164)*sin(bend))*m)
  }
  let prev,walker
  function update(t,dt,hour,weather,offset=0,observer=null){
    walker=observer
    calendarOffset=offset
    const elapsed=max(0,min(3,dt||0))
    if(prev===t&&elapsed===0)return
    prev=t
    const steps=max(1,Math.ceil(elapsed/.12))
    for(let i=1;i<=steps;i++){
      const step=elapsed/steps,now=t-(steps-i)*step
      for(const g of markets)walk(g,now,step,hour,weather)
      walk(herd,now,step,hour,weather);climb(now,step,hour)
      for(const g of flocks)fly(g,now,step,hour,weather)
    }
    for(const b of groups)b.count=0
    for(const a of actors)render(a,t)
    for(const b of groups){
      b.instanceMatrix.needsUpdate=true
      if(b.instanceColor)b.instanceColor.needsUpdate=true
    }
  }
  update(0,0,10,0)
  return {actors,update}
}


