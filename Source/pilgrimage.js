import * as T from 'three'
import {random,clamp} from './world.mjs'

export function pilgrimage(root,h,seed){
 const R=random(seed+8745),actors=[],PI=Math.PI,V=(...a)=>new T.Vector3(...a)
 const up=V(0,1,0),stone=0x7c7775,oak=0x633528,red=0xa82f1d,gold=0xffb72e,silk=0xffe6b0,night=0x282538
 const flags=[0x2473a3,0xffefe0,0xdf3622,0x28947a,0xf2b72d],fabric=[]
 const o=new T.Object3D(),c=new T.Color(),dir=V(),m=new T.Matrix4()
 const batches=[]
 function batch(g,n,mode=0){
   const lit=mode===2
   const a=new T.InstancedMesh(g,lit?new T.MeshBasicMaterial():new T.MeshStandardMaterial({flatShading:true}),n)
   a.count=0;a.castShadow=!lit;a.receiveShadow=!lit
   if(mode){a.instanceMatrix.setUsage(T.DynamicDrawUsage);a.frustumCulled=false;batches.push(a)}
   root.add(a);return a
 }
 const box=()=>new T.BoxGeometry(),cyl=()=>new T.CylinderGeometry(.5,.5,1,8),rock=()=>new T.DodecahedronGeometry(.5)
 const A=batch(box(),3800),C=batch(cyl(),1800),S=batch(rock(),1300),P=batch(new T.CylinderGeometry(.19,.71,1,4).rotateY(PI/4),12)
 const B=batch(box(),900,1),D=batch(cyl(),210,1),G=batch(rock(),42,2)
 function stamp(g,tint){
   o.updateMatrix();g.setMatrixAt(g.count,o.matrix);g.setColorAt(g.count++,c.set(tint))
 }
 function put(g,x,y,z,w,l,d,tint,yaw=0,roll=0,pitch=0){
   o.position.set(x,y,z);o.scale.set(w,l,d);o.rotation.set(pitch,yaw,roll,'YXZ');stamp(g,tint)
 }
 function line(g,a,b,w,col,d=w){
   dir.subVectors(b,a);const l=dir.length();if(l<.0001)return
   o.position.copy(a).lerp(b,.5);o.scale.set(w,l,d);o.quaternion.setFromUnitVectors(up,dir.normalize());stamp(g,col)
 }
 const ground=(x,z,l=0)=>V(x,h(x,z)+l,z)
 function garland(a,b,n){
   let last=a
   for(let i=1;i<=n;i++){
     const q=a.clone().lerp(b,i/n);q.y-=Math.sin(PI*i/n)*.51
     line(A,last,q,.028,oak)
     const delta=q.clone().sub(last)
     fabric.push({p:last.clone().lerp(q,.5),angle:Math.atan2(-delta.z,delta.x),w:delta.length()*.77,col:flags[i%5],i})
     last=q
   }
 }
 // Tea houses on piled timber bases. The awning faces the pilgrim path.
 function stall(x,z,k){
   const y=h(x,z)+.24
   put(A,x,y-.9,z,4.65,1.8,2.27,stone)
   put(A,x,y,z,4.8,.18,2.38,oak)
   for(const dx of [-2,2]){
    for(const dz of [-.87,.87])put(C,x+dx,y+1.18,z+dz,.142,2.48,.142,oak)
    put(C,x+dx,y+1.73,z-.91,.35,.52,.35,red)
    put(C,x+dx,y+1.43,z-.91,.13,.13,.13,gold)
   }
   for(let i=0;i<9;i++){
    put(A,x+(i-4)*.54,y+2.33,z,.54,.115,2.87,i%2?flags[k]:silk,0,0,-.16)
    put(A,x+(i-4)*.54,y+1.99,z-1.4,.54,.29,.06,i%2?flags[k]:silk)
   }
   put(A,x,y+.48,z-.48,3.81,.86,.8,oak)
   put(A,x,y+.94,z-.48,3.99,.1,.97,0xab7042)
   for(let i=0;i<10;i++){
    const u=x+(i-4.5)*.34
    put(C,u,y+1.08,z-.6,.26,.18,.26,silk)
    put(C,u,y+1.18,z-.6,.235,.021,.235,i%2?red:0x8e521d)
   }
   for(let j=-2;j<=2;j++)put(C,x+j*.6,y+.33,z+.49,.49,.56,.49,j%2?0xc0a06a:0x906045)
 }
 const stops=[[-48,-25],[-33,-34],[-12,-32],[0,-27]]
 for(let i=0;i<3;i++)stall(stops[i][0],stops[i][1]+2.37,[2,3,0][i])
 const points=[],distances=[],pauses=[]
 let length=0
 function point(x,z,height){
   const p=ground(x,z,.154),prev=points.at(-1)
   if(height!=null)p.y=height
   if(prev)length+=prev.distanceTo(p)
   points.push(p);distances.push(length)
 }
 point(...stops[0])
 function pathTo(x,z,trail){
   const p=points.at(-1),dx=x-p.x,dz=z-p.z,span=Math.hypot(dx,dz)
   if(span<.01)return
   const n=Math.ceil(span/(trail?.38:.51)),a=Math.atan2(dx,dz)
   for(let j=1;j<=n;j++){
    const u=p.x+dx*j/n,v=p.z+dz*j/n
    const ramp=!trail&&((u>-24&&u< -14)||(u< -40&&v>=-27))
    point(u,v,ramp?Math.max(h(u,v),u< -40?h(-44.666,-27.001)-.95*(v+27):h(-24,v)-.68*(u+24))+.154:undefined)
    const y=points.at(-1).y,w=trail?1.55:2.15
    const thick=ramp?Math.max(.414,y-h(u,v)+.54):trail?1.17:.414
    put(A,u,y-thick*.5,v,w,thick,span/n+.101,
     trail?[0xbba48d,0x957e69,0xb39672][j%3]:[0xd2ae78,0xcfad78,0xc39d6c][j%3],a)
    if(j%4===0&&trail){
     const mx=u+Math.cos(a)*.73*Math.sign(dx),mz=v-Math.sin(a)*.73*Math.sign(dx)
     put(A,mx,y+.29,mz,.113,.74,.113,oak,a)
     put(A,mx,y+.67,mz,.149,.098,.149,red,a)
    }
    if(!trail&&j%3===0){
      let side=j%2?1.24:-1.24,rx=u+Math.cos(a)*side,rz=v-Math.sin(a)*side
      put(S,rx,h(rx,rz),rz,.41,.27,.39,stone,R()*PI)
    }
   }
 }
 for(let i=1;i<4;i++){pathTo(...stops[i],false);pauses.push(length)}
 const foot=length
 // Follow contours with a shallow rise across each traverse.
 for(let k=0;k<7;k++){
   const from=k===0?0:k%2?.99:.155,to=k%2?.155:.99
   const n=14
   for(let j=1;j<=n;j++){
     const theta=from+(to-from)*j/n,r=20-1.98*(k+j/n)
     pathTo(-r*Math.sin(theta),-47+r*Math.cos(theta),true)
   }
   if(k===3||k===6)pauses.push(length)
 }
 // The temple stands on a stepped stone drum founded into the summit.
 let top=h(0,-47)+.21
 for(let i=0;i<4;i++){
   const width=6.52-i*.45
   put(C,0,top-4.4+i*.145,-47,width,7.94,width,stone)
   put(C,0,top-.43+i*.145,-47,width+.08,.084,width+.08,i===3?gold:0xc0a782)
 }
 const upper=points.at(-1)
 // A timber-supported final stair rises from the west shoulder to the shrine.
 const finalRoute=[[-4,-42.81],[-2.47,-43],[-3.05,-44.3],[-3.53,-45.63],[-2.52,-44.94],[-1.24,-45.11],[-.42,-45.23]]
 for(let k=0;k<finalRoute.length;k++){
   const [x,z]=finalRoute[k],p=points.at(-1),dx=x-p.x,dz=z-p.z
   const span=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz),n=Math.ceil(span/.235)
   for(let j=1;j<=n;j++){
    const xx=p.x+dx*j/n,zz=p.z+dz*j/n,y=upper.y+(top+.065-upper.y)*Math.min(1,(k+j/n)/5)
    point(xx,zz,y)
    put(A,xx,y-.194,zz,1.34,.394,span/n+.042,oak,yaw)
    if(j%2===0){
      let l=Math.max(.2,y-h(xx,zz))
      for(let d of [-1,1])put(C,xx+d*.531*Math.cos(yaw),y-l/2,zz-d*.531*Math.sin(yaw),.123,l,.123,red)
    }
   }
 }
 function temple(x,y,z,s){
   function block(g,X,Y,Z,w,l,d,tint,a=0,roll=0){
    put(g,x+X*s,y+Y*s,z+Z*s,w*s,l*s,d*s,tint,a,roll)
   }
   block(A,0,.87,0,2.71,1.74,2.71,silk)
   block(A,0,.94,1.39,.99,1.8,.15,oak)
   block(A,0,.94,1.472,.04,1.8,.02,gold)
   for(let j of [-1,1]){
    block(C,.11*j,1,1.51,.077,.29,.077,gold)
    for(let k of [-1,1]){
      block(C,j*1.34,.97,k*1.34,.22,1.95,.22,red)
      block(C,j*1.34,1.7,k*1.34,.32,.22,.32,gold)
    }
   }
   for(let i=0;i<3;i++){
    const w=4.2-i*.79,u=i*1.16
    block(A,0,1.82+u,0,w-.25,.22,w-.25,red)
    block(A,0,1.98+u,0,w,.087,w,gold)
    block(P,0,2.47+u,0,w,.95,w,i===2?0xb95a1d:0x345355)
    if(i<2)block(A,0,2.77+u,0,w-2.22,.63,w-2.22,silk)
    for(const j of [-1,1])for(const k of [-1,1]){
      block(A,j*(w*.5-.14),2.12+u,k*(w*.5-.14),.59,.109,.146,gold,-k*j*PI/4,.55*j)
      block(C,j*(w*.5-.26),1.745+u,k*(w*.5-.26),.128,.348,.128,gold)
    }
   }
   block(C,0,5.44,0,.078,1.32,.078,gold)
   for(let i=0;i<5;i++)block(C,0,5.16+i*.135,0,.71-.13*i,.098,.71-.13*i,gold)
   block(S,0,6.12,0,.291,.354,.291,gold)
 }
 temple(0,top,-47,1)
 const base=ground(-3.42,-26.13,.36)
 put(A,base.x,base.y-.581,base.z,2.74,1.16,2.74,stone)
 temple(base.x,base.y,base.z,.62)
 for(let i=0;i<3;i++){
   const x=2.1+3.31*i,z=-25.3+.62*(i%2),y=h(x,z)+.18
   put(A,x,y-.58,z,2.67,1.16,2.91,oak)
   for(let j of [-1,1]){
    put(A,x+j*.644,y+.762,z,2.034,.081,2.93,i===1?0xe65824:0xf8a42a,0,-j*.86)
    put(A,x+j*.644,y+.762,z+1.474,2.07,.078,.066,silk,0,-j*.86)
    put(A,x+j*.35,y+.15,z,.54,.19,2.38,j>0?0x305672:0x643e44)
   }
   put(A,x,y+1.57,z,.099,.106,3.2,oak)
   put(C,x,y+.776,z-1.44,.08,1.55,.08,oak)
 }

 const fire=ground(.33,-24.32,.109)
 for(let i=0;i<11;i++){
   const a=i*PI*2/11
   put(S,fire.x+.59*Math.sin(a),fire.y,fire.z+.59*Math.cos(a),.46,.31,.4,stone,a)
 }
 for(let i=0;i<4;i++)put(A,fire.x,fire.y+.15,fire.z,.17,.17,1.04,oak,i*.78)
 for(let [x,z,dx,dz] of [[-4,-24,2.2,-26.86],[2.2,-26.86,10,-26.64],[-37,-34,-30,-32],[-16,-32,-9,-29]]){
  let a=ground(x,z,3.25),b=ground(dx,dz,3.28)
  for(let q of [a,b])put(C,q.x,q.y-1.67,q.z,.093,3.47,.093,oak)
  garland(a,b,15)
 }
 function sample(path,d){
  const {pts,arc}=path
  d=clamp(d,0,arc.at(-1))
  let lo=0,hi=pts.length-1
  while(hi-lo>1){
   const mid=(lo+hi)>>1
   if(arc[mid]<=d)lo=mid;else hi=mid
  }
  return pts[lo].clone().lerp(pts[hi],(d-arc[lo])/Math.max(.00001,arc[hi]-arc[lo]))
 }
 const road={pts:points,arc:distances}
 const names=['Anu','Yuri','Pema','Zara','Amal','Rin','Tenzin','Dev','Aya','Nami','Solu','Reva','Sona','Nisha','Kiran','Kam']
 function person(i,kind,path,d,speed){
  const p=sample(path,d)
  const actor={name:names[i],kind,path,x:p.x,y:p.y,z:p.z,angle:PI,energy:74+20*R(),eyeHeight:1.46,d,
    speed,move:1,activity:'Setting out',wait:0,index:i,coat:[0xff5b16,0x0d97b2,0xe5b119,0xde3042,0x6d67ae,0xd27a23,0xa43923,0x2d8a6a][i%8],
    skin:[0x9d5633,0xcc7a51,0xffb081,0xc88163][i%4]}
  actors.push(actor);return actor
 }
 // Parameterize each climbing pitch by distance along the cliff. Hands and
 // feet stay at the same world-space ledge through the planted part of a step.
 function hold(path,d,side,height){
   const p=sample(path,d)
   p.x+=side*.258;p.y=h(p.x,p.z)+height
   return p
 }
 const step=.32
 for(let i=0;i<4;i++){
   const pts=[],arc=[],anchors=[]
   for(let j=0;j<=150;j++){
    const f=j/150,x=.54+i*(1.41-.68*f)+.297*Math.sin(f*11+i),z=-27.22-16*f
    const p=ground(x,z,.036)
    arc.push(j===0?0:arc[j-1]+p.distanceTo(pts[j-1]));pts.push(p)
   }
   const path={pts,arc,anchors},L=arc.at(-1)
   for(let j=0;j*step<L;j++){
     const q=hold(path,j*step,j%2?-1:1,.039)
     put(S,q.x,q.y,q.z,.343,.211,.31,j%6?0x928371:0xd28736,R()*PI)
   }
   for(let j=0;j<=16;j++){
    const p=sample(path,L*j/16);p.x+=.414;p.y=h(p.x,p.z)+.23
    put(C,p.x,p.y-.1,p.z,.092,.43,.098,night)
    put(A,p.x,p.y,p.z,.203,.092,.15,gold,0,0,-.4)
    if(j)line(A,anchors.at(-1),p,.035,i%2?gold:red)
    anchors.push(p)
   }
   person(i,'Climber',path,L*(.1+i*.216),.46+R()*.135)
 }
 for(let i=0;i<12;i++)person(i+4,'Pilgrim',road,length*(.026+i*.079),1.26+R()*.47)
 // A two-segment limb bends towards its pole vector while its end stays planted.
 const bend=V(),limb=V(),joint=V()
 function ik(a,b,pole,l,w,tint,cloth){
   limb.subVectors(b,a);const span=limb.length();limb.normalize()
   bend.copy(pole).addScaledVector(limb,-pole.dot(limb)).normalize()
   joint.copy(a).lerp(b,.5).addScaledVector(bend,Math.sqrt(Math.max(.002,l*l-span*span*.25)))
   line(B,a,joint,w,tint);line(B,joint,b,w*.89,cloth)
 }
 function renderActor(a,t){
   const {path,d,move,index:i,skin,coat}=a,climb=a.kind==='Climber'
   const p=sample(path,d)
   const u=sample(path,d+.38).sub(sample(path,d-.38)).normalize()
   const right=V(u.z,0,-u.x).normalize()
   const n=V().crossVectors(u,right).normalize()
   const forward=climb?n.clone().negate():V(u.x*move,0,u.z*move).normalize()
   const side=climb?right:right.multiplyScalar(move)
   const axis=climb?u:up
   const hip=p.clone().addScaledVector(axis,climb?.16:.63).addScaledVector(climb?n:up,climb?.372:.022*Math.cos(d*9))
   const at=(x,y,z)=>hip.clone().addScaledVector(side,x).addScaledVector(axis,y).addScaledVector(forward,z)
   const face=at(0,.82,.032)
   a.x=hip.x;a.y=hip.y-(climb?.25:.63);a.z=hip.z;a.eyeHeight=face.y-a.y
   a.angle=Math.atan2(forward.x,forward.z)
   a.rockEye=climb?{x:face.x+n.x*.08,y:face.y+n.y*.08,z:face.z+n.z*.08,look:u.clone().multiplyScalar(move).addScaledVector(n,.04).normalize()}:null
   m.makeBasis(side,axis,forward)
   const part=(g,x,y,z,w,l,dep,color)=>{
    o.position.copy(at(x,y,z));o.scale.set(w,l,dep);o.quaternion.setFromRotationMatrix(m);stamp(g,color)
   }
   const busy=a.wait>0||a.fedUntil>t
   part(B,0,.31,0,.451,.55,.314,coat)
   part(B,0,.008,0,.436,.163,.341,night)
   part(B,0,.098,0,.462,.069,.339,oak)
   part(B,0,.102,.183,.12,.073,.036,gold)
   part(B,0,.585,0,.442,.104,.37,climb?night:gold)
   part(B,0,.783,.027,.369,.344,.334,skin)
   part(B,0,.814,-.114,.391,.321,.106,night)
   part(B,0,.946,0,.395,.119,.392,night)
   for(let k of [-1,1]){
     part(B,k*.087,.80,.201,.047,.061,.021,night)
     part(B,k*.195,.759,.008,.053,.095,.084,skin)
     part(B,k*.158,.364,.172,.053,.52,.048,oak)
   }
   if(climb){
    part(D,0,.976,.019,.526,.196,.501,coat)
    part(D,0,.898,.019,.546,.053,.523,night)
    part(B,0,.805,.199,.392,.118,.06,0x194668)
    part(B,0,.958,.282,.118,.096,.06,silk)
    part(B,0,.38,-.241,.407,.568,.259,0x364154)
    part(B,0,.367,-.384,.36,.403,.077,coat)
    line(D,at(-.28,.688,-.267),at(.28,.688,-.267),.17,silk)
    for(let k of [-1,1]){
      part(B,.153*k,.349,-.423,.052,.459,.028,night)
      part(B,.219*k,.121,-.127,.049,.194,.05,gold)
    }
    const anchorIndex=clamp(Math.floor(16*d/path.arc.at(-1)),0,15)
    const ring=at(-.29,.102,-.122)
    line(D,ring,path.anchors[anchorIndex+1],.029,red)
    line(D,ring,path.anchors[anchorIndex],.03,gold)
   }else{
    part(D,0,.967,0,.57,.095,.541,coat)
    part(D,0,1.063,0,.431,.164,.437,coat)
    part(D,0,.998,0,.443,.05,.443,gold)
    part(B,0,.302,-.249,.381,.478,.219,oak)
    part(B,0,.401,-.359,.391,.193,.044,0x9c5936)
    part(B,0,-.012,0,.486,.266,.373,coat)
    part(B,0,-.148,0,.491,.049,.374,silk)
   }
   for(let k of [-1,1]){
     let foot,hand
     if(climb){
      // Alternate opposite limbs. During swing the grip arcs clear of rock.
      function contact(offset){
       const f=(d+offset)/(.64)-(k>0?.5:0)
       const tick=Math.floor(f),phase=f-tick
       const blend=clamp((phase-.61)/.39),ease=blend*blend*(3-2*blend)
       const dist=(tick+ease+(k>0?.5:0))*.64
       return hold(path,dist,-k,.141).addScaledVector(n,.16*Math.sin(PI*blend))
      }
      foot=contact(-.068);hand=contact(1.406)
     }else{
      const phase=d*5.45+(k===1?0:PI)
      const travel=busy?0:Math.sin(phase)*.271
      foot=at(k*.121,-.548+Math.max(0,Math.cos(phase))*(busy?0:.132),travel)
      hand=busy?at(k*.135,.531+.105*Math.sin(t*3),.28):at(k*.273,.069,.061-travel*.78)
      if(k===1&&!busy){
       const pole=at(.29,-.617,.224-travel*.67)
       line(D,pole,hand,.045,oak);line(D,hand,at(.274,.44,.019-travel*.78),.05,oak)
      }
     }
     ik(at(k*.138,0,0),foot,climb?n:forward,.347,.139,night,0x434051)
     ik(at(k*.23,.502,0),hand,climb?n:forward.clone().negate(),.303,.138,coat,climb?coat:skin)
     put(B,foot.x,foot.y,foot.z,.161,.148,.225,oak,a.angle)
     put(B,hand.x,hand.y,hand.z,.14,.139,.146,climb?night:skin,a.angle)
   }
 }
 function update(t,dt,hour,weather=0){
  for(const g of batches)g.count=0
  for(const a of actors){
   const climbing=a.kind==='Climber',L=a.path.arc.at(-1)
   const resting=hour<5||hour>20
   if(a.wait>0)a.wait=Math.max(0,a.wait-dt)
   else if(!resting){
    let from=a.d
    a.d+=a.move*dt*a.speed*(1-.205*Math.abs(weather))
    if(a.d>=L||a.d<=0){
     a.d=clamp(a.d,0,L);a.move*=-1;a.wait=9
    }else if(!climbing&&pauses.some(p=>(p-from)*(p-a.d)<0))a.wait=5
   }
   const gift=a.fedUntil>t
   a.activity=gift?'Sharing a meal':resting?(climbing?'Resting on the safety line':'Resting on the path'):a.wait>0?
    (a.d>=L?'Offering a prayer':climbing?'Checking the harness':a.d>foot?'Catching breath':'Drinking tea'):
    climbing?(a.move===1?'Scaling the south face':'Rappelling down'):a.move===-1?'Walking home':a.d>foot?'Ascending the temple steps':'Walking to the shrine'
   a.energy=clamp(a.energy+dt*(gift?3:resting?.26:a.wait>0?.82:-.164-.083*Math.abs(weather)),0,100)
   renderActor(a,t)
  }
  for(let f of fabric){
   const sway=Math.sin(t*3+f.i*.56)*.35
   put(B,f.p.x,f.p.y-.19,f.p.z,f.w,.41,.03,f.col,f.angle,.08,sway)
  }
  for(let i=0;i<11;i++){
   const f=.5+.5*Math.sin(t*9+i*.9)
   put(G,fire.x+.25*Math.sin(i),fire.y+.31+.141*f,fire.z+.26*Math.cos(i),.247,.371+.56*f,.289,i%2?0xff9d14:0xff5621)
  }
  for(let j=0;j<3;j++)for(let k of [-1,1]){
    let [x,z]=stops[j];put(G,x+2*k,h(x,z+2.37)+1.98,z+1.46,.385,.378,.39,0xffa23b)
  }
  for(const g of batches){
   g.instanceMatrix.needsUpdate=true
   if(g.instanceColor)g.instanceColor.needsUpdate=true
  }
 }
 return {actors,update}
}
