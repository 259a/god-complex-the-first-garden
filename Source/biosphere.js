import {instinct,senses} from './instinct.js'
import * as T from 'three'
import {clamp,random} from './world.mjs'

// Persistent slots are recycled only on the opposite edge of the neighborhood.
// Geometry is expressed relative to an integer origin. Three subtracts the
// camera in double precision before sending the model-view matrix to the GPU.
export function biosphere(root,h,seed,settled,obstacles){
  const {sin,cos,atan2,floor,abs,max,min,hypot,sqrt,PI}=Math,TAU=2*PI
  const field=new T.Group(),actors=[],cells=[],batches=[]
  field.name='Wildlife';field.userData.noCollision=true;root.add(field)
  const tmp=new T.Object3D(),tint=new T.Color(),up=new T.Vector3(0,1,0),dir=new T.Vector3()
  const mat=new T.MeshStandardMaterial({flatShading:true,roughness:.96})
  const ink=0x241d32,cream=0xffefcd,bark=0x663c29,twig=0x865437,sides=[-1,1]
  const size=48
  let ox=0,oz=0,glow=0,motion,treeBase,treeScale=1,prevX,prevZ,footfall=0
  function mesh(g,n,m=mat){
    const o=new T.InstancedMesh(g,m,n)
    o.count=0;o.frustumCulled=false;o.receiveShadow=o.castShadow=m===mat
    o.instanceMatrix.setUsage(T.DynamicDrawUsage)
    o.userData.noCollision=true;field.add(o);batches.push(o)
    return o
  }
  const oval=mesh(new T.IcosahedronGeometry(1),2050),rod=mesh(new T.BoxGeometry(),790)
  const point=mesh(new T.ConeGeometry(1,1,5),610),log=mesh(new T.CylinderGeometry(.75,1,1,7),112)
  const leaves=mesh(new T.DodecahedronGeometry(1),82)
  const bugs=mesh(new T.OctahedronGeometry(1),180,new T.MeshBasicMaterial({color:0xfffcb3}))
  const halos=mesh(new T.PlaneGeometry(1,1),180,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 st; void main(){
      st=uv-.5;
      vec4 center=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
      center.xy+=position.xy*instanceMatrix[0][0];
      gl_Position=projectionMatrix*center;
    }`,
    fragmentShader:`varying vec2 st;
      void main(){
        float d=length(st)*2.;
        float k=pow(max(0.,1.-d),3.);
        gl_FragColor=vec4(1.,.92,.23,k*.77);
      }`
  }))
  function finish(b,c){
    if(treeScale<1){
      const p=tmp.position
      p.x=(treeBase.x-ox)*(1-treeScale)+p.x*treeScale
      p.z=(treeBase.z-oz)*(1-treeScale)+p.z*treeScale
      p.y=treeBase.y*(1-treeScale)+p.y*treeScale
      tmp.scale.multiplyScalar(treeScale)
    }
    tmp.updateMatrix();b.setMatrixAt(b.count,tmp.matrix)
    if(c!==undefined)b.setColorAt(b.count,tint.setHex(c))
    b.count++
  }
  function put(b,x,y,z,w,l,d,c,yaw=0,rx=0,roll=0){
    tmp.position.set(x-ox,y,z-oz);tmp.rotation.set(rx,yaw,roll,'YXZ');tmp.scale.set(w,l,d)
    finish(b,c)
  }
  function bone(b,x,y,z,dx,dy,dz,w,c){
    tmp.position.set(x-ox+dx*.5,y+dy*.5,z-oz+dz*.5)
    dir.set(dx,dy,dz);tmp.scale.set(w,max(.0001,dir.length()),w)
    tmp.quaternion.setFromUnitVectors(up,dir.normalize());finish(b,c)
  }
  const first=['Mica','Gorse','Beech','Cinnamon','Pip','Linden','Rune','Brook','Saffron','Hazel','Reed','Sprig','Holly','Moss','Oak','Fennel']
  for(let i=0;i<9;i++){
    const c={i,ix:NaN,iz:NaN,list:[],cache:new Map()}
    cells.push(c)
    for(const kind of ['Squirrel','Rabbit','Rabbit','Deer','Deer','Swallow','Swallow','Swallow','Swallow','Fox']){
      const a={x:0,y:0,z:0,angle:0,kind,name:kind,eyeHeight:.4,energy:90,activity:'Resting',active:false,emotion:'Calm',fear:0,stress:0,hunger:0,reason:'No immediate threats'}
      actors.push(a);c.list.push(a)
    }
  }
  // Match the two triangles of each terrain quad, including on steep ridges.
  function surface(c,x,z){
    if(abs(x)<108&&abs(z)<108)return h(x,z)
    const i=floor(x/4),j=floor(z/4),u=x*.25-i,v=z*.25-j
    function sample(a,b){
      const k=(a-c.ix*12)*1024+b-c.iz*12
      let y=c.cache.get(k)
      if(y===undefined){y=h(a*4,b*4);c.cache.set(k,y)}
      return y
    }
    return u+v<=1?sample(i,j)*(1-u-v)+sample(i+1,j)*u+sample(i,j+1)*v:
      sample(i+1,j+1)*(u+v-1)+sample(i,j+1)*(1-u)+sample(i+1,j)*(1-v)
  }
  function place(c,ix,iz,biome){
    c.ix=ix;c.iz=iz;c.cache.clear()
    c.x=(ix+.5)*size;c.z=(iz+.5)*size
    const r=random((seed^Math.imul(ix,73856093)^Math.imul(iz,19349663))>>>0)
    for(let i=0;i<4;i++)r()
    c.phase=r()*TAU
    c.zone=typeof biome==='function'?biome(c.x,c.z):biome
    c.oak=null;c.land=false
    let cx=c.x,cz=c.z
    for(let j=0;j<10;j++){
      const x=c.x+r()*24-12,z=c.z+r()*24-12,y=surface(c,x,z)
      if(settled?.(x,z)?.d<49||y<1.3||abs(x)<85&&abs(z)<79)continue
      if(h(x,z)<1||sides.some(s=>surface(c,x+s*3,z)<.52||surface(c,x,z+s*3)<.52||abs(surface(c,x+s*3,z)-y)>2.5||abs(surface(c,x,z+s*3)-y)>2.5))continue
      c.land=true;cx=x;cz=z
      if(c.zone!=='polar'&&y<68){
        const angle=r()*TAU,b=c.zone==='arid'?1.91:2.68+r()*1.16
        const u=sin(angle),v=cos(angle)
        if([.39,1,1.62,2.14].every(d=>surface(c,x+u*d,z+v*d)>.55&&h(x+u*d,z+v*d)>.36))c.oak={x,y,z,b,angle,u,v}
      }
      break
    }
    c.cx=cx;c.cz=cz
    const start=floor(r()*first.length)
    for(let j=0;j<c.list.length;j++){
      const a=c.list[j],s=a.kind==='Squirrel',deer=a.kind==='Deer',bird=a.kind==='Swallow'
      a.personId='wild/'+ix+'/'+iz+'/'+j;a.name=first[(start+j)%first.length]+' · '+(c.i+1);a.phase=r()*TAU
      a.scale=(s?.65:deer?1.31:bird?.82:.59)*(.92+r()*.15)
      a.active=bird||(s?!!c.oak:c.land)
      a.progress=undefined;a.angle=r()*TAU;a.stride=a.phase;a.sleep=0;a.nod=0;a.speed=0;a.turn=0
      const fox=a.kind==='Fox'
      a.radius=deer?.78:fox?.48:.32
      a.fear=a.stress=a.relief=a.feeding=a.cool=a.respawn=a.kills=a.alarm=0
      a.hunger=fox?43+13*cos(a.phase):29+18*sin(a.phase)
      a.emotion='Calm';a.reason='No immediate threats';a.activity='Resting'
      a.lastThreat='';a.generation=1;a.forage=1;a.pursuit=0
      if(fox)a.scale=1.06
      a.energy=76+19*r()
      a.coat=fox?(c.zone==='polar'?0xdbe8ee:0xd05221):bird?0x244763:s?0xb64f20:c.zone==='polar'?0xf5fcff:deer?(c.zone==='arid'?0xda9d59:0xa65f35):j===1?0xc4a082:0xede1c7
      a.homeX=cx;a.homeZ=cz
      if(!a.active)continue
      if(!s&&!bird){
        a.active=false
        for(let n=0;n<12;n++){
          const angle=r()*TAU,dist=3.6+r()*6.8
          const x=cx+sin(angle)*dist,z=cz+cos(angle)*dist,y=surface(c,x,z)
          if(settled?.(x,z)?.d<48||h(x,z)<.36||y<.9||abs(y-surface(c,x+1,z))>.93||abs(y-surface(c,x,z+1))>.93)continue
          if(c.list.slice(1,min(j,5)).some(b=>b.active&&hypot(b.x-x,b.z-z)<2.4))continue
          a.homeX=x;a.homeZ=z;a.active=true;break
        }
      }
      a.x=a.homeX;a.z=a.homeZ;a.y=surface(c,a.x,a.z);a.next=-1;a.tx=a.x;a.tz=a.z
      a.foodX=a.x;a.foodZ=a.z;a.foodY=a.y
      if(!s&&!bird&&!fox&&a.active)a.forage=.65+.35*sin(a.phase)**2
    }
    c.sparks=[]
    if(c.land&&c.zone!=='polar'&&c.zone!=='arid'){
      for(let j=0;j<19;j++){
        const x=cx+(r()-.5)*19,z=cz+(r()-.5)*19
        c.sparks.push({x,z,y:surface(c,x,z)+.62+r()*1.67,phase:r()*TAU})
      }
    }
  }
  function forest(c,t,fade){
    const o=c.oak
    if(o){
      treeBase=o;treeScale=fade;const {x,y,z,b,u,v}=o
      const crown=c.zone==='arid'?0x8d9f3b:c.zone==='tropical'?0x428849:c.zone==='alpine'?0x346951:0x719345
      bone(log,x,y-.48,z,0,b+1.98,0,.225,bark)
      bone(log,x,y+b,z,u*1.66,0,v*1.66,.116,twig)
      bone(log,x,y+b-.83,z,u*.9,.86,v*.9,.092,bark)
      const breeze=.063*sin(t*1.49+c.phase)
      for(let j=0;j<4;j++){
        const phi=o.angle+.77+j*PI/2,dx=sin(phi),dz=cos(phi)
        bone(log,x,y+b-.19,z,dx*1.19,1.22,dz*1.19,.121,bark)
        bone(log,x,y+.53,z,dx*.72,-.72,dz*.72,.126,twig)
        put(leaves,x+dx*1.12+breeze,y+b+1.46,z+dz*1.12,1.27,.93,1.3,j%2?crown:0x315e3e,phi)
      }
      put(leaves,x+breeze,y+b+2.3,z,1.56,1.04,1.67,crown,o.angle)
      for(let j=0;j<3;j++)put(oval,x+sin(j*2.1)*1.72,y+b+.99,z+cos(j*2.1)*1.72,.09,.102,.09,0xf7a434)
    }
    treeScale=1
    for(let i=1;i<=4;i++){
      const a=c.list[i]
      if(!a.active||a.forage<.06)continue
      const growth=fade*a.forage
      for(let k=0;k<5;k++){
        const u=sin(k*2.4+a.phase),v=cos(k*2.4+a.phase),l=growth*(.23+.086*v)
        put(point,a.foodX+u*.29,a.foodY+l*.41,a.foodZ+v*.29,.081*growth,l,.083*growth,k%2?0xa1c449:0x72962d,k,.25+.12*sin(t*2+k))
      }
    }
    if(glow<.02)return
    for(const f of c.sparks){
      const light=glow*fade*(.57+.43*sin(t*2.41+f.phase*12))
      if(light<.08)continue
      const x=f.x+sin(t*.93+f.phase)*1.2,y=f.y+.39*sin(t*1.28+2*f.phase),z=f.z+.84*cos(t*1.16+f.phase)
      put(bugs,x,y,z,.055*light,.047*light,.05*light)
      put(halos,x,y,z,1.48*light,1.48*light,1)
    }
  }
  function face(a,goal,dt){
    const diff=atan2(sin(goal-a.angle),cos(goal-a.angle))
    a.angle+=diff*(1-Math.exp(-7*dt));a.turn=diff
  }
  const groundSlots=[1,2,3,4,9],turns=[0,.48,-.48,1.04,-1.04,1.59,-1.59,2.32,-2.32,PI]
  const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z)
  function feel(a,level,cause,dt){
    const old=a.fear
    a.fear=clamp(old+(level-old)*(1-Math.exp(-dt*(level>old?7.8:.75))),0,100)
    a.stress=clamp(a.stress+(a.fear-a.stress)*(1-Math.exp(-dt*(a.fear>a.stress?.5:.108))),0,100)
    if(level>14){a.relief=0;a.lastThreat=cause}
    else if(old>=18&&a.fear<18)a.relief=5.5
    else a.relief=max(0,a.relief-dt)
    a.emotion=a.fear>62?'Terrified':a.fear>18?'Afraid':a.relief>0?'Relieved':a.stress>40?'Uneasy':a.hunger>65?'Hungry':a.energy<24?'Tired':'Calm'
    a.reason=level>14?cause:a.fear>=18?'Still watching for danger':a.relief>0?'The danger has passed':a.stress>40?'Settling after a scare':a.hunger>65?'Needs food':'No immediate threats'
  }
  function land(c,a,x,z,step){
    if(abs(x-c.x)>25||abs(z-c.z)>25||hypot(x-c.cx,z-c.cz)<.83||settled?.(x,z)?.d<47)return false
    const y=surface(c,x,z)
    if(obstacles?.blocked(x,y,z,a.radius*.74,a.kind==='Deer'?1.2:.49)||y<.61||abs(y-a.y)>.031+step*.91||h(x,z)<.33)return false
    a.x=x;a.z=z;a.y=y
    return true
  }
  function move(c,a,heading,speed,dt,rabbit){
    const step=speed*dt
    if(step<.000001)return 0
    for(const bias of turns){
      const angle=heading+bias
      const x=a.x+step*sin(angle),z=a.z+step*cos(angle)
      if(!land(c,a,x,z,step))continue
      face(a,angle,dt*(speed>2?1.83:1))
      a.stride+=step*(rabbit?6.5:5.3)
      return clamp(speed*.8,.5,1.75)
    }
    return 0
  }
  function animals(c,t,dt,hour,observer){
    const sleeping=hour<5.45||hour>20.4,ease=1-Math.exp(-dt*4.8)
    const list=c.list,pred=list[9]
    const run=footfall
    // Mark the target first so it can react to an approaching hunter in this step.
    let quarry=null,closest=22
    if(pred.active&&pred.hunger>=42-8*instinct(pred,t)[0]&&pred.cool<=0&&pred.energy>21){
      for(const j of [1,2]){
        const prey=list[j],d=gap(pred,prey)
        if(prey.active&&d<closest){quarry=prey;closest=d}
      }
    }
    for(let j=0;j<10;j++){
      if(j>=5&&j<=8)continue
      const a=list[j],fox=j===9,rabbit=j===1||j===2,squirrel=j===0
      if(!a.active){
        if(!rabbit||!a.respawn||t<a.respawn)continue
        if(pred.active&&hypot(pred.x-a.homeX,pred.z-a.homeZ)<4)continue
        a.active=true;a.respawn=0;a.generation++
        a.x=a.homeX;a.z=a.homeZ;a.y=a.foodY;a.hunger=32;a.energy=82
        a.next=-1;a.fear=a.stress=a.relief=a.speed=0
      }
      const rowan=observer?gap(a,observer):Infinity
      const predator=pred.active&&!fox?gap(pred,a):Infinity
      const humanRadius=(fox?6.7:rabbit?7.4:squirrel?6.5:11.6)+run*4
      const foxRadius=rabbit?(quarry===a?10:5.4):squirrel?5.1:5.9
      const humanAlarm=clamp(1-rowan/humanRadius)*100
      const predAlarm=clamp(1-predator/foxRadius)*(rabbit?135:squirrel?118:86)
      const level=min(100,max(humanAlarm,predAlarm))
      const human=humanAlarm>0&&humanAlarm>=predAlarm,threat=human?observer:pred
      if(level>10){
        const away=atan2(a.x-threat.x,a.z-threat.z)
        a.alarm=away+.42*sin(t*3.6+a.phase)
      }
      feel(a,level,human?'Rowan is too close':quarry===a?'A fox is hunting me':'Spotted a fox',dt)
      const urge=instinct(a,t,level,fox?0:.5)
      const afraid=a.fear>26-7*urge[1]||level>28
      const night=fox?hour>10&&hour<16:sleeping&&!rabbit||rabbit&&(hour<4||hour>22.3)
      const rest=!afraid&&a.relief<=0&&(a.energy<12+5*urge[2]||a.hunger<47&&(night||rabbit&&hour>11&&hour<14.2))
      let pace=0,nod=0,fed=false
      a.cool=max(0,a.cool-dt);a.feeding=max(0,a.feeding-dt)
      a.forage=min(1,a.forage+dt*(c.zone==='arid'?.006:.012))
      if(squirrel){
        const o=c.oak
        const angle=t*.193+a.phase
        const desired=afraid||rest||a.relief>0?1:a.hunger>58?0:clamp(.48+.81*sin(angle))
        const old=a.progress??desired
        const k=a.progress=old+clamp(desired-old,-dt*.22,dt*(afraid?.68:.22))
        const up=k>old,ground=k<.26,branch=k>.75
        a.climbing=!ground&&!branch
        const reach=ground?.39+(.26-k)*6.7:branch?.39+(k-.75)*4.23:.39
        a.x=o.x+reach*o.u;a.z=o.z+reach*o.v
        if(surface(c,a.x,a.z)<.48||h(a.x,a.z)<.29){a.x=o.x+.39*o.u;a.z=o.z+.39*o.v}
        const floor=surface(c,a.x,a.z)
        a.y=floor+(o.y+o.b+.101-floor)*clamp((k-.26)/.49)
        pace=min(1.65,abs(k-old)/max(dt,.000001)*9)
        a.stride+=abs(k-old)*58
        if(pace>.001)face(a,o.angle+(ground&&!up||branch&&up?0:PI),dt)
        else if(branch)face(a,o.angle+.22*sin(t*.92),dt)
        fed=!rest&&!afraid&&!a.climbing&&a.hunger>5
        nod=afraid?-.11:ground?.63:branch?.28:-.15
        a.activity=afraid?(branch?'Hiding in the crown':'Scrambling to safety'):rest&&k>=.99?'Sleeping in the fork':a.climbing?(up?'Climbing':'Descending'):ground?'Gathering seeds':fed?'Nibbling on the branch':'Watching the grove'
      }else if(afraid){
        pace=move(c,a,a.alarm,(rabbit?4.2:fox?4.45:5.8)*(.63+.37*a.energy/100),dt,rabbit)
        nod=-.14;a.next=t+.8
        a.activity=pace?(a.lastThreat==='Rowan is too close'?'Fleeing Rowan':'Fleeing a fox'):'Freezing in cover'
      }else if(fox&&a.feeding>0){
        a.activity='Feeding';a.reason='Caught a rabbit';a.emotion='Satisfied';nod=1.22+.17*sin(t*9);fed=true
      }else if(fox&&quarry&&quarry.active&&a.cool<=0&&!rest){
        const d=gap(a,quarry),stalk=d>8
        a.pursuit+=dt
        a.activity=stalk?'Stalking':'Chasing a rabbit';a.emotion='Focused'
        a.reason='Following '+quarry.name
        const heading=atan2(quarry.x-a.x,quarry.z-a.z)
        nod=stalk?.49:.14
        if(d>.74)pace=move(c,a,heading,stalk?1.83:4.86,dt,false)
        if(gap(a,quarry)<.81&&abs(a.y-quarry.y)<.74&&dt>0){
          quarry.active=false;quarry.respawn=t+54+12*sin(quarry.phase)
          quarry.activity='Caught';quarry.reason='Lost to a fox'
          a.feeding=5;a.cool=16;a.kills++;a.pursuit=0
          a.activity='Feeding';a.reason='Caught a rabbit';a.emotion='Satisfied'
        }else if(a.pursuit>11||a.energy<24){a.cool=8;a.pursuit=0;a.reason='Lost the trail'}
      }else{
        a.pursuit=0
        const grazing=!fox&&a.hunger>20-5*urge[0]&&a.forage>.045
        if(grazing){a.tx=a.foodX;a.tz=a.foodZ;a.next=-1}
        else if(t>=a.next){
          const turn=t*.69+a.phase,r=rabbit?2.41:fox?7.6:4.81
          for(let k=0;k<6;k++){
            const ang=turn+k*2.39,x=a.homeX+r*sin(ang),z=a.homeZ+r*cos(ang),y=surface(c,x,z)
            if(y<.86||hypot(x-c.cx,z-c.cz)<1.9||abs(y-a.y)>2.4)continue
            a.tx=x;a.tz=z;break
          }
          a.next=t+(rabbit?4.67:9.31)+2.4*sin(a.phase+t*.23)
        }
        const dx=a.tx-a.x,dz=a.tz-a.z,d=hypot(dx,dz)
        if(!rest&&d>(grazing?.58:.2)){
          pace=move(c,a,atan2(dx,dz),min(d/max(.001,dt),rabbit?1.77:fox?1.62:1.07),dt,rabbit)
          if(!pace){a.next=t+.5;a.tx=a.x;a.tz=a.z}
        }
        fed=!rest&&grazing&&d<=.62
        if(fed){a.forage=max(0,a.forage-dt*.084);a.reason='Feeding on meadow shoots'}
        nod=rest?.91:fed?1.33+.12*sin(t*4.5):fox?.39+.22*sin(3*t):.025
        a.activity=rest?(night?'Sleeping':'Napping'):fed?'Grazing':fox?'Patrolling':pace?(rabbit?'Hopping':'Browsing the woods'):'Listening'
      }
      a.sleep+=((rest?1:0)-a.sleep)*min(1,dt*(afraid?14:2.5))
      a.speed+=(pace-a.speed)*ease;a.nod+=(nod-a.nod)*ease
      a.hunger=clamp(a.hunger+dt*(fed?(fox?-15:-7.4):rest?.19:.45+pace*.27),0,100)
      a.energy=clamp(a.energy+dt*((fed?3.6:rest?2.8:pace>1.5?-2.7:pace?-.17:1.11)-a.stress*.004-(a.hunger>84?.6:0)),5,100)
    }
    for(let i=0;i<groundSlots.length;i++)for(let j=i+1;j<groundSlots.length;j++){
      const a=list[groundSlots[i]],b=list[groundSlots[j]]
      if(!a.active||!b.active)continue
      const dx=a.x-b.x,dz=a.z-b.z,d=hypot(dx,dz),r=a.radius+b.radius
      if(d>=r||!d)continue
      const q=.51*(r-d)/d
      land(c,a,a.x+dx*q,a.z+dz*q,d*q)
      land(c,b,b.x-dx*q,b.z-dz*q,d*q)
    }
  }
  function drawAnimal(c,a,t,fade){
    const squir=a.kind==='Squirrel',rabbit=a.kind==='Rabbit',deer=a.kind==='Deer',fox=a.kind==='Fox'
    const {x,y,z,coat,angle,stride,sleep,nod,speed,phase}=a
    const m=a.scale*fade,u=sin(angle),v=cos(angle)
    const alarm=a.fear*.01,cycle=3.3*t+phase,swing=sin(stride)*min(speed,1.31),air=rabbit?max(0,swing)*.255:fox?.065*max(0,swing):0
    const hip=(deer?.502:fox?.382:.319)*(1-.57*sleep)+.008*sin(cycle)+.021*swing*swing+air
    const length=deer?.302:fox?.279:squir?.193:.215
    function part(b,dx,dy,dz,w,l,d,col,pitch=0,roll=0){
      put(b,x+(dx*v+dz*u)*m,y+(hip+dy)*m,z+(dz*v-dx*u)*m,w*m,l*m,d*m,col,angle,pitch,roll)
    }
    function line(dx,dy,dz,sx,sy,sz,w,col){
      bone(rod,x+(dx*v+dz*u)*m,y+(hip+dy)*m,z+(dz*v-dx*u)*m,(sx*v+sz*u)*m,sy*m,(sz*v-sx*u)*m,w*m,col)
    }
    part(oval,0,0,0,rabbit?.241:.208,a.climbing?.329:rabbit?.268:.252,a.climbing?.171:length+.17,coat)
    part(oval,0,-.072,length*.63,.166,.176,.214,cream)
    for(const side of sides){
      part(oval,.106*side,.018+.028*swing*side,-length*.72,.141,.202,.201,coat)
      part(oval,.103*side,-.024*swing*side,length*.73,.123,.178,.18,coat)
    }
    if(squir){
      const tilt=.19*sin(cycle)
      part(oval,0,.082,-.312,.133,.264,.143,coat,-.48)
      part(oval,tilt*.16,.326,-.387,.157,.226,.167,0xdf7630,.26,tilt)
      part(oval,.022,.475,-.267,.127,.121,.18,0xffad58,.22)
    }else{
      if(fox){
        const tilt=.29*sin(t*3.1+phase)+.22*swing,flag=.23+alarm*.3-.23*sleep+.09*sin(stride)*speed
        part(oval,tilt*.27,.02+flag*.18,-.439,.157,.165,.285,coat,flag)
        part(oval,tilt*.58,.012+flag*.47,-.684,.145,.151,.241,coat,flag,tilt)
        part(oval,tilt*.75,.018+flag*.68,-.849,.117,.117,.187,cream,flag,tilt)
        part(oval,0,.064,.211,.216,.246,.201,cream)
      }else part(oval,0,.044,-length-.139,.105,.121,.105,cream,-.61)
      if(deer)for(const s of sides)for(let j=0;j<3;j++)part(oval,s*.171,.066,-.068*j,.024,.029,.029,cream)
    }
    for(const side of sides)for(const end of sides){
      const dx=side*.115,dz=end*length*.78,arc=swing*side*end
      const step=rabbit?end*swing*.124:.138*arc
      const ground=a.climbing||squir&&a.progress>.74?y:surface(c,x+m*(dx*v+(dz+step)*u),z+m*((dz+step)*v-dx*u))
      const shoulder=a.climbing?end*.154:-.035
      const foot=a.climbing?.104*arc:(ground-y)/m-hip-shoulder+air+.052+.069*max(0,arc)
      const reach=a.climbing?.29:step,knee=reach*.48-end*.061
      line(dx,shoulder,dz,0,foot*.5,knee,rabbit?.126:.084,coat)
      line(dx,shoulder+foot*.5,dz+knee,0,foot*.5,reach-knee,deer?.057:.084,fox?ink:deer?bark:coat)
      part(oval,dx,shoulder+foot,dz+reach,.059,.046,rabbit?.123:.073,deer||fox?ink:cream)
    }
    const turn=nod+.035*sin(cycle)+.059*alarm*sin(11*t),neck=a.climbing?.25:.059
    const high=deer?.35:fox?.201:.163,long=deer?.286:fox?.168:.127
    function head(o,dx,dy,dz,w,l,d,col,pitch=0,roll=0){
      part(o,dx,neck+dy*cos(turn)-dz*sin(turn),length+dz*cos(turn)+dy*sin(turn),w,l,d,col,turn+pitch,roll)
    }
    head(oval,0,high*.42,long*.39,.156,high*.89,.161,coat,.65)
    head(oval,0,high,long,.192,.184,.182,coat)
    head(oval,0,high-.047,long+.136,.124,.091,deer||fox?.146:.106,cream)
    head(oval,0,high-.024,long+(deer||fox?.27:.226),.039,.034,.025,rabbit?0xe19183:ink)
    for(const s of sides){
      const blink=(1-sleep)*clamp((.998-sin(t*1.63+phase))/.016)
      head(oval,s*.115,high+.037,long+.133,.034,.006+.034*blink,.036,ink)
      if(blink>.6)head(oval,s*.119,high+.052,long+.164,.011,.013,.009,0xfff4b8)
      if(fox){
        head(point,s*.119,high+.193,long-.033,.113,.236,.091,ink,-.26,-s*.35)
        head(point,s*.119,high+.177,long+.007,.076,.176,.074,0xef986d,-.21,-s*.35)
        head(oval,s*.119,high-.055,long+.048,.102,.081,.141,cream,.37)
      }else
      if(rabbit){
        const pitch=-.29+.21*sin(t*2.1+phase+s)-.82*sleep-.36*alarm+.11*sin(13*t)*alarm
        head(oval,s*.104,high+.238,long-.054,.078,.233,.063,coat,pitch,-.22*s)
        head(oval,s*.104,high+.238,long-.017,.047,.174,.042,0xe8a699,pitch,-.22*s)
      }else head(point,s*.143,high+.14,long-.045,.089,.194,.074,coat,-.29,-s*.63)
      if(deer){
        head(rod,s*.074,high+.233,long,.047,.277,.049,bark,-.45,-s*.26)
        head(point,s*.13,high+.412,long-.056,.037,.218,.041,bark,.11,-s*.28)
        head(point,s*.157,high+.331,long+.014,.036,.192,.037,bark,.54,-s*.61)
      }
    }
    a.eyeHeight=max(.07,m*(hip+neck+(high+.037)*cos(turn)-(long+.133)*sin(turn)))
  }
  function fly(c,t,hour,fade,observer,dt){
    const theta=t*.247+c.phase,phi=t*.372+c.phase*.79
    const u=theta+.36*sin(t*.184+c.phase),v=phi+.37*cos(t*.22+c.phase)
    const du=.247+.06624*cos(t*.184+c.phase),dv=.372-.0814*sin(t*.22+c.phase)
    const cx=c.x+14*sin(u)+3.6*sin(v),cz=c.z+12*cos(u)+4.2*cos(v)
    const vx=14*cos(u)*du+3.6*cos(v)*dv,vz=-12*sin(u)*du-4.2*sin(v)*dv
    const yaw=atan2(vx,vz),s=sin(yaw),k=cos(yaw)
    const altitude=max(0,surface(c,cx,cz),surface(c,cx+vx,cz+vz))+10.3+1.73*sin(theta*1.58)
    for(let j=0;j<4;j++){
      const a=c.list[5+j],offset=(j-1.5)*1.9,shift=-abs(offset)+.51*sin(t*.76+a.phase)
      a.x=cx+offset*k+shift*s;a.z=cz-offset*s+shift*k
      a.y=max(altitude+.83*sin(t*.56+a.phase),surface(c,a.x,a.z)+4.6)
      a.angle=yaw+.073*cos(t*1.12+a.phase);a.eyeHeight=.045
      const proximity=observer?100*clamp(1-gap(a,observer)/10):0
      feel(a,proximity,'Rowan is below the flock',dt)
      a.y+=(.029+.009*instinct(a,t,proximity,1)[1])*a.fear
      if(obstacles){
       let floor=obstacles.roof(a.x,a.z,.8)+.8
       let ahead=obstacles.roof(a.x+vx*.63,a.z+vz*.63,1.6)+1.15
       let goal=max(a.y,floor,ahead)
       a.y=max(floor,(a.flightY??goal)+clamp(goal-(a.flightY??goal),-dt*2.8,dt*7))
       a.flightY=a.y
      }
      a.hunger=31+23*sin(t*.11+a.phase)
      const drive=clamp(sin(t*1.21+c.phase)+.31*sin(t*2.41+a.phase)+.2+.012*a.fear)
      a.activity=a.fear>30?'Climbing above Rowan':hour<5||hour>20?'Night flight':drive>.39?'Beating wings':'Soaring'
      a.energy=76+14*sin(theta*.52+a.phase)
      const wing=.59*sin(t*21+a.phase)*drive+.089
      const bank=-.32+.29*cos(phi-theta)+.048*offset
      const m=a.scale*fade,axis=sin(a.angle),across=cos(a.angle)
      function feather(o,dx,dy,dz,w,l,d,col,rot=0){
        const X=dx*cos(bank)-dy*sin(bank),Y=dx*sin(bank)+dy*cos(bank)
        put(o,a.x+(X*across+dz*axis)*m,a.y+Y*m,a.z+(dz*across-X*axis)*m,w*m,l*m,d*m,col,a.angle,0,bank+rot)
      }
      feather(oval,0,0,0,.097,.093,.246,a.coat)
      feather(oval,0,.026,.163,.085,.097,.101,ink)
      feather(oval,0,-.038,.059,.086,.068,.182,cream)
      for(const side of sides){
        const x=.313*cos(wing),y=.313*sin(wing)
        feather(oval,x*side*.52,y*.52,.022,.218,.039,.123,a.coat,side*wing)
        feather(oval,(x+.145)*side,y+.13*sin(wing*1.47),-.067,.216,.025,.086,ink,side*wing*1.53)
        feather(rod,side*.054,.011,-.232,.042,.022,.187,ink)
        feather(oval,side*.286,y-.013,.017,.103,.019,.066,cream,side*wing)
      }
    }
  }
  function update(t,dt,hour,x,z,biome,observer=null){
    if(observer){
      const velocity=Number.isFinite(observer.speed)?observer.speed:
        prevX==null||dt<=0?0:hypot(observer.x-prevX,observer.z-prevZ)/dt
      footfall+=(clamp(velocity*.23)-footfall)*min(1,dt*7)
      prevX=observer.x;prevZ=observer.z
    }else{prevX=prevZ=undefined;footfall=0}
    motion=motion==null?t:motion+min(1.28,max(0,dt))
    t=motion
    const ix=floor(x/size),iz=floor(z/size)
    ox=ix*size;oz=iz*size;field.position.set(ox,0,oz)
    glow=clamp((abs(hour-12)-5.3)/1.42)
    for(const b of batches)b.count=0
    for(let i=ix-1;i<=ix+1;i++)for(let j=iz-1;j<=iz+1;j++){
      const c=cells[((i%3)+3)%3+3*(((j%3)+3)%3)]
      const fresh=i!==c.ix||j!==c.iz
      if(fresh){
       place(c,i,j,biome)
       if(c.land&&obstacles)for(const a of c.list){
        if(!a.active||a.kind==='Swallow'||!obstacles.blocked(a.x,a.y,a.z,a.radius*.74))continue
        if(a.kind==='Squirrel'){a.active=false;continue}
        let found=false
        for(let j=1;j<52;j++){
         const x=a.x+Math.sqrt(j)*Math.sin(j*2.4),z=a.z+Math.sqrt(j)*Math.cos(j*2.4),y=surface(c,x,z)
         if(y<.61||settled?.(x,z)?.d<48||obstacles.blocked(x,y,z,a.radius*.74))continue
         a.x=a.homeX=x;a.z=a.homeZ=z;a.y=y;found=true;break
        }
        if(!found)a.active=false
       }
      }
      const range=max(abs(c.x-x),abs(c.z-z))
      // At 72m the outgoing patch is already an empty slot.
      const fade=clamp((72-range)/16)
      if(c.land){
        const count=min(8,max(1,Math.ceil(dt/.16)))
        const step=min(.16,max(0,dt/count))
        for(let n=0;n<count;n++)animals(c,t-(count-n-1)*step,step,hour,observer)
        if(fade>.01){
          forest(c,t,fade)
          for(let k of [0,1,2,3,4,9])if(c.list[k].active){if(k===0)treeScale=fade;drawAnimal(c,c.list[k],t,k===0?1:fade);treeScale=1}
        }
      }
      fly(c,t,hour,fade,observer,min(1.28,max(0,dt)))
    }
    for(const b of batches){
      if(!b.count)continue
      b.instanceMatrix.clearUpdateRanges();b.instanceMatrix.addUpdateRange(0,b.count*16)
      b.instanceMatrix.needsUpdate=true
      if(b.instanceColor){
        b.instanceColor.clearUpdateRanges();b.instanceColor.addUpdateRange(0,b.count*3);b.instanceColor.needsUpdate=true
      }
    }
  }
  return {actors,update}
}







