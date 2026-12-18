import * as T from 'three'
import {random,clamp} from './world.mjs'

export function strays(world,geo,civ,obstruct){
  const {sin,cos,PI,atan2,hypot,min,max,abs,floor,round,exp}=Math
  const root=new T.Group(),towns=new Map(),actors=[],batches=[]
  root.name='Town companions';root.userData.noCollision=true;world.add(root)
  const tmp=new T.Object3D(),tint=new T.Color(),mat=new T.MeshStandardMaterial({roughness:.95,flatShading:true})
  const up=new T.Vector3(0,1,0),direction=new T.Vector3()
  const ink=0x241c2d,cream=0xffefd0,rose=0xff877e,gold=0xffbf39,sides=[-1,1],tau=2*PI
  const names=['Nori','Saffron','Cinder','Barley','Waffle','Maple','Ginger','Copper','Clove','Pippin','Fig','Bao','Miso','Chai','Lassi','Toffee']
  const paints=[0xf7b358,0x82482d,0x675d69,0xd16b38,0xf2d8b2,0x3b3344,0xd8a378,0x854324]
  const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z)
  let ox=0,oz=0,disposed=false
  function batch(g,n,unlit=false){
    const b=new T.InstancedMesh(g,unlit?new T.MeshBasicMaterial():mat,n)
    b.userData.noCollision=true;b.frustumCulled=false;b.castShadow=b.receiveShadow=!unlit
    b.instanceMatrix.setUsage(T.DynamicDrawUsage);b.count=0
    batches.push(b);root.add(b);return b
  }
  const fur=batch(new T.DodecahedronGeometry(1),1100),stick=batch(new T.BoxGeometry(),740)
  const ear=batch(new T.ConeGeometry(1,1,5),220),shine=batch(new T.OctahedronGeometry(1),180,true)
  function stamp(mesh,color){
    if(mesh.count>=mesh.instanceMatrix.count)return
    tmp.updateMatrix();mesh.setMatrixAt(mesh.count,tmp.matrix);mesh.setColorAt(mesh.count++,tint.setHex(color))
  }
  // Walkable corridors match the concentric paving and eight spokes in civic.js.
  // The radial rule rejects house interiors even when the door itself is open.
  function corridor(c,x,z){
    const dx=x-c.x,dz=z-c.z,d=hypot(dx,dz)
    if(d<3.54||d>37.2)return false
    if(d<=6.61||abs(d-11.62)<.8||abs(d-23)<.93||abs(d-36.4)<.67)return true
    const a=atan2(dx,dz),offset=sin(a-round(a*4/PI)*PI/4)*d
    return abs(offset)<(d<11?.68:.97)
  }
  function open(c,x,z,r=.31){
    if(!corridor(c,x,z))return false
    const y=geo.height(x,z)
    return y>.4&&abs(y-c.ground)<.69&&!obstruct?.blocked(x,y+.106,z,r,.72)
  }
  function clear(c,a,b,r){
    const n=Math.ceil(gap(a,b)/.28)
    for(let i=1;i<=n;i++)if(!open(c,a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n,r))return false
    return true
  }
  function graph(c){
    const nodes=[],rings=[],radii=[5.1,11.62,23]
    if(c.large)radii.push(36.4)
    function node(r,a){
      const x=c.x+r*sin(a),z=c.z+r*cos(a)
      const n={x,z,id:nodes.length,links:[]};nodes.push(n)
      return n
    }
    function connect(a,b){
      if(!open(c,a.x,a.z)||!clear(c,a,b,.31))return
      a.links.push(b);b.links.push(a)
    }
    for(const r of radii){
      const count=r<7?16:r<16?24:r<30?48:64
      const row=Array.from({length:count},(_,i)=>node(r,tau*i/count))
      row.forEach((a,i)=>connect(a,row[(i+1)%count]))
      rings.push(row)
    }
    for(let i=0;i<8;i++){
      let prev=rings[0][i*2]
      for(let j=1;j<rings.length;j++){
        for(let r=radii[j-1]+2;r<radii[j]-.55;r+=2){
          const curr=node(r,i*PI/4);connect(prev,curr);prev=curr
        }
        const n=rings[j][i*rings[j].length/8];connect(prev,n);prev=n
      }
    }
    return nodes.filter(n=>n.links.length)
  }
  function nearest(c,a){
    let d=Infinity,result
    for(const n of c.nodes){
      const r=(n.x-a.x)**2+(n.z-a.z)**2
      if(r<d){result=n;d=r}
    }
    return result
  }
  function plan(c,a,target){
    const start=nearest(c,a),goal=nearest(c,target)
    if(!start||!goal)return []
    const queue=[start],parent=new Map([[start,null]])
    for(let i=0;i<queue.length&&!parent.has(goal);i++){
      const n=queue[i]
      for(const next of n.links)if(!parent.has(next)){queue.push(next);parent.set(next,n)}
    }
    if(!parent.has(goal))return []
    const path=[]
    for(let p=goal;p;p=parent.get(p))path.push(p)
    return path.reverse()
  }
  function town(city){
    const r=random(city.seed^0xda7c5),c={x:city.x,z:city.z,ground:geo.height(city.x,city.z),large:city.pop>=1050,list:[]}
    c.nodes=graph(c)
    if(!c.nodes.length)return c
    const start=floor(r()*names.length),count=c.large?8:6
    for(let i=0;i<count;i++){
      const cat=i%2===0
      const p=nearest(c,{x:c.x+sin(i*tau/count)*5.2,z:c.z+cos(i*tau/count)*5.2})
      if(!p||c.list.some(q=>gap(p,q)<1.08))continue
      const a={kind:cat?'Cat':'Dog',name:names[(start+i)%names.length],personId:'stray/'+city.id+'/'+i,
        x:p.x,y:c.ground+.106,z:p.z,angle:r()*tau,energy:63+34*r(),hunger:26+53*r(),stress:0,fear:0,
        active:true,activity:'Looking around',emotion:'Curious',reason:'Watching the market',eyeHeight:cat?.37:.63,
        coat:paints[(i+start)%paints.length],earColor:paints[(start+3+i)%paints.length],
        size:(cat?.65:1.03)*(.88+r()*.2),phase:r()*tau,index:i,trust:0,
        stride:0,pace:0,nap:0,nod:0,petTime:0,meal:0,friend:0,rest:r()*2,next:0,path:[],following:false}
      a.pet=()=>{
        a.trust=min(100,a.trust+24);a.petTime=2.8;a.friend=max(a.friend,43);a.rest=0;a.path=[];a.next=0
        a.activity=cat?'Purring':'Wagging tail';a.emotion='Happy'
        return a.name+(cat?' leans into your hand and purrs.':' wags their tail and stays close.')
      }
      a.feed=()=>{
        a.trust=min(100,a.trust+38);a.hunger=max(0,a.hunger-56);a.energy=min(100,a.energy+22)
        a.meal=3.6;a.friend=max(a.friend,87);a.rest=0;a.path=[];a.next=0
        a.activity='Eating';a.emotion='Content'
        return a.name+' eats the food and wants to follow you.'
      }
      c.list.push(a)
    }
    return c
  }
  function think(c,a,t,dt,hour,walker){
    const cat=a.kind==='Cat',d=walker?gap(a,walker):Infinity
    a.meal=max(0,a.meal-dt);a.petTime=max(0,a.petTime-dt);a.friend=max(0,a.friend-dt)
    a.rest=max(0,a.rest-dt);a.next=max(0,a.next-dt)
    a.hunger=clamp(a.hunger+dt*.14,0,100)
    const following=d<40&&a.friend>0
    if(following!==a.following){a.path=[];a.next=0;a.following=following}
    const sleep=!following&&!a.meal&&!a.petTime&&(hour<(cat?4.4:5.7)||hour>(cat?22.5:21)||a.energy<10)
    const wait=following&&d<1.48
    const partner=c.list.find(q=>q!==a&&gap(q,a)<1.44&&q.nap<.3)
    let look=null,move=false,head=.03,rate=cat?.97:1.35
    if(a.meal){a.activity='Eating';a.reason='Rowan shared a meal';head=1.16+.1*sin(12*t)}
    else if(a.petTime){a.activity=cat?'Purring':'Wagging tail';a.reason='Enjoying attention';head=-.32;look=walker}
    else if(sleep){a.activity='Sleeping';a.reason='Resting by the lane';head=.81}
    else if(wait){a.activity='Waiting for Rowan';a.reason='Keeping you company';look=walker;head=-.29}
    else if(following){
      a.activity='Following Rowan';a.reason='Trusts you';rate=clamp(d*.88,1,cat?3.78:4.6)
      if(a.next<=0){
        a.path=clear(c,a,walker,.31)?[{x:walker.x,z:walker.z}]:plan(c,a,walker)
        a.next=.47
      }
      move=true
    }else if(a.rest>0){
      look=partner||(d<3?walker:null)
      a.activity=partner?(cat?'Greeting a neighbour':'Sniffing a neighbour'):cat?'Grooming':'Sniffing the paving'
      a.reason=partner?'Curious about '+partner.name:'Taking a break'
      head=look?.12:cat?.67+.23*sin(6*t):1.06
    }else{
      if(!a.path.length){
        const seed=floor(t/3)+a.phase
        const angle=seed*2.39996
        const r=sin(seed)>.3?11.62:sin(seed)<-.72?23:5.1
        const target={x:c.x+r*sin(angle),z:c.z+r*cos(angle)}
        a.path=plan(c,a,target)
        if(!a.path.length)a.rest=1
      }
      a.activity=cat?'Prowling the stalls':'Trotting through town'
      a.reason=a.hunger>68?'Looking for scraps':'Exploring the lanes';move=true
    }
    a.emotion=a.petTime?'Happy':a.meal?'Content':sleep?'Relaxed':following?'Trusting':a.hunger>68?'Hungry':'Curious'
    let speed=0
    if(move&&dt>0){
      while(a.path.length&&gap(a,a.path[0])<.095)a.path.shift()
      if(!a.path.length){
        if(following){a.activity='Waiting by the street';look=walker}
        else a.rest=2.5+1.18*sin(t+a.phase)
      }else{
        const q=a.path[0],ang=atan2(q.x-a.x,q.z-a.z),step=min(rate*dt,gap(q,a))
        for(const bias of [0,.55,-.55,1,-1]){
          const x=a.x+step*sin(ang+bias),z=a.z+step*cos(ang+bias)
          if(!open(c,x,z,.31)||walker&&hypot(x-walker.x,z-walker.z)<.65)continue
          if(c.list.some(b=>a!==b&&hypot(x-b.x,z-b.z)<.63&&hypot(x-b.x,z-b.z)<gap(a,b)))continue
          a.x=x;a.z=z;a.y=geo.height(x,z)+.106
          a.stride+=step*7.8/a.size;speed=min(1.34,rate)
          look=q;break
        }
        if(!speed){a.path=[];a.rest=1+a.phase*.24;a.next=.17}
      }
    }
    if(look){
      const turn=atan2(look.x-a.x,look.z-a.z)-a.angle
      a.angle+=atan2(sin(turn),cos(turn))*(1-exp(-dt*9))
    }
    a.energy=clamp(a.energy+dt*(sleep?2.1:speed?-.39:.71),0,100)
    a.nap+=((sleep?1:0)-a.nap)*(1-exp(-dt*3.2))
    a.nod+=(head-a.nod)*(1-exp(-dt*6))
    a.pace+=(speed-a.pace)*(1-exp(-dt*9))
  }
  function render(a,t){
    const {angle,size:m,phase,nap,nod,pace,coat}=a
    const cat=a.kind==='Cat',u=sin(angle),v=cos(angle),x=a.x-ox,z=a.z-oz
    const gain=a.petTime>0?1:a.following?.7:.18,breath=.008*sin(t*3.6+phase)
    const stride=sin(a.stride)*pace,hip=a.y+m*((cat?.316:.372)*(1-.57*nap)+.021*stride*stride+breath)
    function part(b,dx,dy,dz,w,l,d,col,pitch=0,roll=0){
      tmp.position.set(x+m*(dx*v+dz*u),hip+dy*m,z+m*(dz*v-dx*u))
      tmp.scale.set(w*m,l*m,d*m);tmp.rotation.set(pitch,angle,roll,'YXZ');stamp(b,col)
    }
    function bone(dx,dy,dz,sx,sy,sz,w,c){
      tmp.position.set(x+m*((dx+sx*.5)*v+(dz+sz*.5)*u),hip+m*(dy+sy*.5),z+m*((dz+sz*.5)*v-(dx+sx*.5)*u))
      direction.set(sx*v+sz*u,sy,sz*v-sx*u)
      tmp.scale.set(m*w,max(.001,direction.length())*m,m*w)
      tmp.quaternion.setFromUnitVectors(up,direction.normalize());stamp(stick,c)
    }
    part(fur,0,0,0,.177,.188,.358,coat)
    part(fur,0,-.033,.138,.16,.152,.179,cream)
    part(fur,.055,.045,-.175,.146,.151,.176,a.earColor)
    for(const side of sides){
      for(const end of sides){
        const dx=.102*side,dz=.204*end,reach=.103*stride*end*side
        const ground=(a.y-hip)/m+.043+.046*max(0,side*end*stride)
        const knee=reach*.47-.052*end
        part(fur,dx,.015*stride*end*side,dz,.096,.154,.115,coat)
        bone(dx,-.022,dz,0,ground*.5,knee,.082,coat)
        bone(dx,ground*.5-.022,dz+knee,0,ground*.5+.022,reach-knee,.065,cream)
        part(fur,dx,ground,dz+reach+.014,.049,.046,.074,cream)
      }
    }
    let tx=0,ty=.048,tz=-.293
    for(let j=0;j<(cat?8:5);j++){
      const tilt=cat?.38+.379*j:.23+.66*gain,arc=(cat?.041:.092)*sin((cat?3:8)*t+phase-j*.4)*(.4+gain)
      const dy=.078*sin(tilt)*(1-nap),dz=-.08*cos(tilt)
      bone(tx,ty,tz,arc,dy,dz,cat?.052:.086,j>=(cat?6:4)?cream:coat)
      tx+=arc;ty+=dy;tz+=dz
    }
    const bend=nod+.035*sin(a.stride)*pace-.087*gain*cos(6*t)
    function head(b,dx,dy,dz,w,l,d,c,tilt=0,roll=0){
      part(b,dx,.061+dy*cos(bend)-dz*sin(bend),.173+dz*cos(bend)+dy*sin(bend),w,l,d,c,bend+tilt,roll)
    }
    head(fur,0,.087,.041,.149,.19,.149,coat,.5)
    head(fur,0,.187,.16,.177,.167,.185,coat)
    head(fur,0,.219,.267,.047,.112,.073,cream)
    const blink=(1-nap)*clamp((.998-sin(t*1.63+phase))/.022)
    for(const s of sides){
      head(fur,s*.058,.125,.29,.082,.073,cat?.058:.124,cream)
      head(fur,s*.103,.215,.289,.034,.006+blink*.038,.025,cat?0x57752a:ink)
      if(blink>.5)head(shine,s*.109,.224,.314,.01,.012,.008,0xfaf9ee)
      if(cat){
        head(ear,s*.13,.322,.112,.096,.196,.083,a.earColor,-.17,-s*.38)
        head(ear,s*.13,.324,.143,.069,.131,.073,rose,-.12,-s*.4)
        for(let k of [-1,1])head(stick,s*.158,.12+k*.019,.33,.169,.006,.006,cream,0,s*k*.17)
      }else head(fur,s*.155,.184,.091,.069,.139,.089,a.earColor,-.3+stride*.15,s*(.27+.16*gain))
    }
    head(fur,0,.15,cat?.347:.407,.043,.029,.032,cat?rose:ink)
    if(!cat&&a.following&&a.meal<=0)head(fur,0,.061,.366,.032,.071,.032,rose,.27)
    part(stick,0,.056,.185,.302,.251,.046,cat?0x288981:0xcf4429)
    part(shine,0,-.058,.269,.034,.051,.025,gold)
    if(a.petTime>0){
      const p=.85+(2.8-a.petTime)*.18,k=min(1,a.petTime*2)
      for(const s of sides)part(shine,s*.045,p,0,.075*k,.071*k,.062*k,0xff6581)
      part(shine,0,p-.041,0,.099*k,.107*k,.065*k,0xff6581)
    }
    if(a.meal>0)for(let j=0;j<5;j++)part(fur,.104*sin(j*5),(a.y-hip)/m+.016,.47+.046*cos(j*4),.033,.027,.033,0x954b24)
    a.eyeHeight=max(.102,hip-a.y+m*(.061+.215*cos(bend)-.289*sin(bend)))
  }
  function update(t,dt,hour,x,z,walker=null){
    if(disposed)return
    ox=floor(x/64)*64;oz=floor(z/64)*64;root.position.set(ox,0,oz)
    const near=civ.nearby?civ.nearby(x,z):civ.cities
    for(const city of near||[])if(hypot(city.x-x,city.z-z)<160&&!towns.has(city.id))towns.set(city.id,town(city))
    for(const b of batches)b.count=0
    actors.length=0
    const elapsed=clamp(dt,0,1.6),n=max(1,Math.ceil(elapsed/.052))
    for(const [id,c] of towns){
      if(hypot(c.x-x,c.z-z)>178){
        for(const a of c.list)a.active=false
        towns.delete(id);continue
      }
      for(let step=0;step<n;step++)for(const a of c.list)think(c,a,t-(n-step-1)*elapsed/n,elapsed/n,hour,walker)
      for(const a of c.list){actors.push(a);render(a,t)}
    }
    for(const b of batches)if(b.count){
      b.instanceMatrix.clearUpdateRanges();b.instanceMatrix.addUpdateRange(0,b.count*16)
      b.instanceMatrix.needsUpdate=true
      b.instanceColor.clearUpdateRanges();b.instanceColor.addUpdateRange(0,b.count*3)
      b.instanceColor.needsUpdate=true
    }
  }
  function dispose(){
    if(disposed)return
    disposed=true
    for(const a of actors)a.active=false
    for(const b of batches){b.dispose();b.geometry.dispose();if(b.material!==mat)b.material.dispose()}
    mat.dispose();towns.clear();actors.length=0;root.removeFromParent()
  }
  return {actors,update,dispose}
}
