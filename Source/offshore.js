import * as T from 'three'

// Local-space pods are reconstructed from absolute simulation time on tile entry.
export function offshore(group,h,x,z,seed){
 if(!(h(x,z)<-10))return null
 let state=seed>>>0
 const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 const {sin,cos,PI,atan2,max,min}=Math,tau=PI*2
 for(let i=0;i<5;i++)random()
 const rotation=tau*random(),cs=cos(rotation),sn=sin(rotation)
 const phase=tau*random(),size=2+Math.floor(random()*2)
 const hunter=random()<.57,vessel=random()<.215
 const deep=(u,v)=>h(x+u*cs+v*sn,z+v*cs-u*sn)<-6
 // Test broad footprint including turning radii, flukes, and bow overhang.
 function safe(u,rx,rz){
   for(let dz=-rz;dz<=rz;dz+=4)for(let dx=-rx;dx<=rx;dx+=4)
    if(!deep(u+dx,dz))return false
   return true
 }
 const whales=safe(-15,26,21)
 const school=safe(19,20,19)
 let ship=vessel
 if(ship)for(let j=0;j<80&&ship;j++){
   const q=tau*j/80
   for(let k=-8;k<=8;k+=4)
    if(!deep((49+k)*sin(q),(39+k)*cos(q))){ship=false;break}
 }
 if(!(whales||school||ship))return null
 const root=new T.Group()
 root.position.set(x,0,z);root.rotation.y=rotation;group.add(root)
 const obj=new T.Object3D(),color=new T.Color(),batches=[]
 function batch(g,n,unlit=false){
   const o=new T.InstancedMesh(g,unlit?new T.MeshBasicMaterial():new T.MeshStandardMaterial({flatShading:true}),n)
   o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.boundingSphere=new T.Sphere(new T.Vector3(),60)
   o.count=0;root.add(o);batches.push(o);return o
 }
 const body=batch(new T.IcosahedronGeometry(1),133),fin=batch(new T.ConeGeometry(1,1,4),90)
 const glint=batch(new T.OctahedronGeometry(1),210,true),wood=ship?batch(new T.BoxGeometry(),85):null
 function put(m,u,y,v,w,l,d,c,a=0,r=0,p=0){
   obj.position.set(u,y,v);obj.rotation.set(p,a,r,'YXZ');obj.scale.set(w,l,d);obj.updateMatrix()
   m.setMatrixAt(m.count,obj.matrix);m.setColorAt(m.count++,color.set(c))
 }
 const sky=0x95e4ed,white=0xe7f8ee,black=0x101d2b,gold=0xffb744,red=0xa92a20
 const wave=(u,v,t)=>.105*sin(.58*(x+u*cs+v*sn)+.34*(z+v*cs-u*sn)+1.2*t)+.076*sin(.94*(z+v*cs-u*sn)-1.44*t+.18*(x+u*cs+v*sn))
 const scales=[0xffb849,0x6ee6df,0xb6eae4,0x3a9ad4]
 const shoal=Array.from({length:37},(_,j)=>({phase:random()*tau,r:.65+random()*2.9,scale:.25+random()*.19,c:scales[j%4]}))
 const food=Array.from({length:58},()=>[random()*tau,Math.sqrt(random())*3.24,.067+.065*random()])
 const spray=Array.from({length:19},()=>[random()*tau,random()*.46,random()+.45])
 const sail=random()<.48?red:0x216773
 function wake(u,v,a,t,span,spread,n){
   for(let j=0;j<n;j++){
    const k=(t*.42+j/n)%1,side=j%2?1:-1
    const du=side*spread*(.36+k),dv=-span*(k+.35)
    const X=u+du*cos(a)+dv*sin(a),Z=v-du*sin(a)+dv*cos(a),b=(1-k)*.21
    put(glint,X,wave(X,Z,t)+.122,Z,b,.047,b*2.64,j%3?sky:white,a-side*.23)
   }
 }
 function pod(t){
   const cycle=phase+t*.156
   const feeding=max(0,cos(cycle))**13
   for(let j=0;j<food.length;j++){
     const [a,r,b]=food[j],f=a+.14*t,rad=r*(1+feeding*.92)
     const u=-15+rad*cos(f),v=10+rad*sin(f),sz=b*(1-.44*feeding)
     put(glint,u,wave(u,v,t)+.092+.09*sin(a+3*t),v,sz,.55*sz,sz*1.83,j%4?0xff8c64:gold,f)
   }
   for(let j=0;j<size;j++){
    const q=cycle-j*.42,rx=14-j*1.71,rz=10+j*1.64
    const u=-15+rx*sin(q),v=rz*cos(q),a=atan2(rx*cos(q),-rz*sin(q)),sa=sin(a),ca=cos(a)
    const breath=q*2.0+.49*j,pulse=max(0,cos(q))**16
    const dive=max(0,-cos(breath))**2
    const y=wave(u,v,t)-.33-3.45*dive+.44*pulse
    const pitch=.42*sin(breath)*(.4+dive*1.9)+.29*sin(q*1.96)
    const s=j===0?1:j===1?.82:.62,col=j===0?0x31506a:j===1?0x416784:0x55728b
    function part(g,dx,dy,dz,w,l,d,c,roll=0,tilt=0,yaw=0){
     const along=dz*cos(pitch)+dy*sin(pitch)
     put(g,u+(dx*ca+along*sa)*s,y+(dy*cos(pitch)-dz*sin(pitch))*s,v+(-dx*sa+along*ca)*s,w*s,l*s,d*s,c,a+yaw,roll,pitch+tilt)
    }
    const flip=.51*sin(t*2.42+j)
    part(body,0,0,0,1.28,1.18,3.39,col)
    part(body,0,.081,2.14,1.056,.901,1.762,col)
    part(body,0,-.517-.32*pulse,2.15,1.01,.446,1.765,0xc7dfdc,0,.254*pulse)
    part(body,0,-.29,2.87,.932,.12+.25*pulse,.997,black)
    part(body,0,flip*.32,-2.747,.721,.64,1.844,col,0,.33*flip)
    part(fin,0,.938,-.819,.244,.61,.548,col,0,-.74)
    for(let k of [-1,1]){
      part(body,k*1.124,flip,-4.225,1.319,.162,.677,col,-.137*k,.25*flip,.37*k)
      part(body,k*1.5,-.24,.014,1.46,.163,.493,col,-k*.35,.05,.64*k)
      part(body,k*.994,.066,2.32,.126,.121,.155,black)
      part(body,k*.99,.134,2.35,.063,.036,.092,white)
    }
    // Exhalation at resurfacing. Individual droplets obey gravity.
    const age=((breath+.91)%tau+tau)%tau/.312
    if(age<1.64)for(let i=0;i<spray.length;i++){
      const [phi,delay,vel]=spray[i],f=age-delay
      if(f<=0||f>1.18)continue
      const radius=.13+f*vel*.96,b=.092*(1-f*.62)
      put(glint,u+.68*sa+radius*cos(phi),y+s*(1.21+6.38*f-5.48*f*f),v+.68*ca+radius*sin(phi),b,.149,b,i%2?white:sky)
    }
    if(y>-.92)wake(u,v,a,t,3.97,1.57,10)
   }
 }
 function hunt(t){
   const q=phase+t*.209,u=19+sin(q)*10.2,v=cos(q)*8.7
   const strike=(t*.46+phase)%tau,lag=.024+.403*(1-cos(strike)),threat=hunter?max(0,cos(strike))**4:0
   const ang=atan2(10.2*cos(q),-8.7*sin(q))
   for(let j=0;j<shoal.length;j++){
    const f=shoal[j],theta=f.phase+t*.71,rad=f.r*(1+threat*.85)
    const X=u+cos(theta)*rad,Z=v+sin(theta)*rad
    const leap=max(0,sin(t*3.53+f.phase))**4*(.39+1.16*threat)
    const Y=wave(X,Z,t)+leap-.019
    const a=ang+.52*sin(theta)+.9*threat*sin(f.phase),b=f.scale
    put(body,X,Y,Z,b*.359,b*.399,b,f.c,a,0,-.38*cos(t*3.53+f.phase))
    put(fin,X-sin(a)*b,Y,Z-cos(a)*b,b*.29,b*.74,b*.41,f.c,a+sin(t*8+j)*.47,0,PI/2)
   }
   if(!hunter)return
   const p=q-lag,X=19+10.2*sin(p),Z=8.7*cos(p),a=atan2(10.2*cos(p),-8.7*sin(p))
   const Y=wave(X,Z,t)-.27+threat*.42,wag=.42*sin(t*4.17)
   function part(g,dx,dy,dz,w,l,d,c,tilt=0,roll=0){
     put(g,X+dx*cos(a)+dz*sin(a),Y+dy,Z-dx*sin(a)+dz*cos(a),w,l,d,c,a,roll,tilt)
   }
   part(body,0,0,0,.639,.536,2.407,0x294c61)
   part(body,0,-.215,.691,.577,.384,1.624,0xadcdd3)
   part(fin,0,.632,-.312,.206,.9,.576,0x28435b,-.567)
   part(body,wag*.54,0,-1.982,.316,.343,1.083,0x344859)
   for(let k of [-1,1]){
    part(body,k*.453,.194,1.292,.079,.076,.087,black)
    part(fin,.021+wag,k*.326,-2.95,.186,k===1?1.22:.803,.261,0x294353,-k*.72,k===1?0:PI)
    part(fin,k*.762,.014,.167,.394,1.61,.212,0x304f62,0,-k*1.553)
   }
   wake(X,Z,a,t,2.16,.701,9)
 }
 function boat(t,hour){
   const q=phase+t*.058,u=49*sin(q),v=39*cos(q),a=atan2(49*cos(q),-39*sin(q))
   const Y=wave(u,v,t)+.126
   const roll=.055*sin(t*1.4),pitch=.051*cos(t*.94),ca=cos(a),sa=sin(a)
   function part(dx,dy,dz,w,l,d,c,en=0,yaw=0){
    const s=dx-dy*roll,f=dz+dy*pitch
    put(wood,u+ca*s+sa*f,Y+dy+dx*roll-dz*pitch,v-sa*s+ca*f,w,l,d,c,a+yaw,roll+en,pitch)
   }
   const oak=0x693f29,cream=0xffedba
   for(let j=-7;j<=7;j++){
     const w=3.88*(1-.83*(Math.abs(j)/7)**2.52)
     part(0,.291,j*.702,w,1.067,.756,j%2?0x844730:oak)
     part(0,.854,j*.702,w+.077,.132,.75,0xc58849)
     for(let k of [-1,1])part(k*w*.486,1.01,j*.702,.143,.263,.733,sail)
   }
   part(0,4.69,0,.169,8.35,.173,oak)
   part(0,7.891,0,5.68,.127,.126,oak)
   part(0,2.811,.1,5.5,.114,.114,oak)
   for(let j=0;j<9;j++){
    const f=j/8
    part(0,3.16+4.468*f,.201+.87*sin(PI*f),5.21-.249*f,.604,.141,j%4?sail:cream)
   }
   part(0,1.55,-3.013,2.19,1.141,1.73,oak)
   part(0,2.15,-3.013,2.486,.179,1.99,sail)
   part(.863,8.626,0,1.707,.608,.067,red,0,.18*sin(t*3.22))
   if(hour<6||hour>18)put(glint,u,Y+8.89,v,.228,.266,.229,gold)
   wake(u,v,a,t,6.38,2.782,21)
 }
 function update(t,hour){
   for(const m of batches)m.count=0
   if(whales)pod(t)
   if(school)hunt(t)
   if(ship)boat(t,hour)
   for(const m of batches)if(m.count){
     m.instanceMatrix.needsUpdate=true
     if(m.instanceColor)m.instanceColor.needsUpdate=true
   }
 }
 update(0,12)
 return update
}
