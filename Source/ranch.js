import {room} from './rooms.js'
import * as T from 'three'
import {random,clamp} from './world.mjs'

export function ranch(root,h,seed){
  const rng=random(seed+8456), pens=[],spots=[],chimneys=[],pi=Math.PI
  const oak=0x73422a,cedar=0xac6438,brick=0xbc3933,dark=0x352d36,white=0xffedbf,slate=0x354a59,stone=0x81716a,yellow=0xffb13c
  const pieces={boards:[],disks:[],windows:[],heads:[]},o=new T.Object3D()
  const mesh=(g,material,count,shadow=true)=>{
    const obj=new T.InstancedMesh(g,material,count)
    obj.castShadow=shadow;obj.receiveShadow=shadow
    root.add(obj);return obj
  }
  function batch(list,g,material=new T.MeshStandardMaterial({flatShading:true})){
    const obj=mesh(g,material,list.length)
    list.forEach(([matrix,c],i)=>{obj.setMatrixAt(i,matrix);obj.setColorAt(i,new T.Color(c))})
    return obj
  }
  for(const cx of [-24,24]){
    const side=Math.sign(cx),X=n=>cx+side*n
    pens.push({x:cx,z:7,w:5,d:4})
    spots.push({home:{x:X(-3.55),z:2.48},field:{x:X(6),z:9.65},well:{x:X(-.98),z:1.28},barn:{x:X(2.34),z:2.55}})
    function part(list,x,y,z,w,b,d,c,roll=0,yaw=0,pitch=0){
      o.position.set(x,h(x,z)+y,z)
      o.rotation.set(pitch,yaw,roll,'YXZ');o.scale.set(w,b,d);o.updateMatrix()
      list.push([o.matrix.clone(),c])
    }
    const box=(...a)=>part(pieces.boards,...a),disc=(...a)=>part(pieces.disks,...a)
    const glow=(...a)=>part(pieces.windows,...a)
    function window(x,y,z,w,b){
      box(x,y,z,w+.11,b+.11,.08,dark)
      glow(x,y,z+.048,w,b,.046,yellow)
      box(x,y,z+.08,.044,b,.037,white)
      box(x,y,z+.08,w,.041,.037,white)
      box(x,y-b/2-.06,z+.06,w+.18,.065,.17,white)
    }
    function roof(x,y,z,w,d,rise,c){
      const len=Math.hypot(w/2,rise),slope=Math.atan2(rise,w/2)
      for(const k of [-1,1]){
        const angle=-k*slope
        box(x+k*w/4,y+rise/2,z,len+.08,.11,d,c,angle)
        box(x+k*w/4,y+rise/2,z+d*.5,len+.08,.112,.08,white,angle)
        for(let j=1;j<6;j++)box(x+k*w/4,y+rise/2+.06,z+d*(j/6-.5),len,.044,.032,dark,angle)
      }
      box(x,y+rise+.04,z,.14,.12,d+.1,dark)
    }
    // Recessed doors, split rails and a tiny cupola.
    const bx=X(2.34),bz=.78
    room(root,(x,y,z,...v)=>box(bx+x,y,bz+z,...v),bx,h(bx,bz),bz,0,3.68,1.92,2.62,brick,true)
    for(let i=-10;i<=10;i++){
      const cap=.94*(1-Math.abs(i)/10.5)
      box(bx+i*.174,1.88+cap/2,bz,.18,cap+.06,2.6,brick)
      if(Math.abs(i)>4)box(bx+i*.174,.97,2.1,.028,1.91,.034,0x903132)
    }
    roof(bx,1.8,bz,4.12,3.02,1.11,slate)
    for(const k of [-1,1]){
      for(const z of [-.49,2.08])box(bx+k*1.8,.95,z,.13,2,.135,white)
      box(bx+k*.85,.79,2.22,.1,1.6,.1,white)
      window(bx+k*1.32,1.04,2.13,.46,.52)
      for(const z of [.18,1.33])glow(bx+k*1.845,1.17,z,.038,.52,.47,yellow)
    }
    box(bx,1.57,2.22,1.8,.11,.1,white)
    window(bx,2.16,2.105,.6,.45)
    box(bx,2.96,bz,.58,.62,.59,white)
    for(let j=-1;j<=1;j++)box(bx,3+j*.083,bz+.302,.39,.045,.045,slate)
    roof(bx,3.2,bz,.91,.82,.27,slate)
    box(bx,3.75,bz,.04,.58,.04,oak)
    box(bx+.21,3.94,bz,.42,.18,.036,brick)
    // Timber cottage and terracotta chimney.
    const hx=X(-3.55)
    box(hx,-.12,.81,2.8,.26,2.15,stone)
    room(root,(x,y,z,...v)=>box(hx+x,y,.81+z,...v),hx,h(hx,.81),.81,0,2.68,1.63,2.04,white)
    for(let j=-7;j<=7;j++){
      let top=.79*(1-Math.abs(j)/7.5)
      box(hx+j*.177,1.59+top/2,.81,.18,.08+top,2.03,cedar)
    }
    for(const k of [-1,1]){
      box(hx+k*1.28,.89,1.86,.12,1.61,.126,oak)
      window(hx+k*.81,.99,1.88,.52,.5)
      box(hx+k*.84,.62,2,.69,.16,.19,cedar)
      for(let i=-2;i<=2;i++)disc(hx+k*.84+i*.12,.757,2,.071,.119,.079,i%2?0xe74536:0x588237)
    }
    box(hx,.1,2.12,1.06,.24,.44,stone)
    roof(hx,1.5,.81,3.13,2.58,.94,side>0?0xbc512f:0x33747b)
    box(hx+.78,2.23,.51,.36,1.32,.36,brick)
    box(hx+.78,2.86,.51,.48,.17,.47,dark)
    chimneys.push([hx+.78,h(hx+.78,.51)+2.95,.51])
    // Stone well and rope bucket.
    const wx=X(-.25)
    disc(wx,.16,.79,.58,.5,.58,stone)
    disc(wx,.43,.79,.48,.04,.48,0x329eab)
    for(let j=0;j<12;j++){
      const a=j*pi/6
      box(wx+.51*Math.sin(a),.49,.79+.51*Math.cos(a),.26,.16,.16,j%2?0x988477:0xb6a593,0,a)
    }
    for(let k of [-1,1])box(wx+k*.54,.83,.79,.09,1.63,.09,oak)
    box(wx,1.25,.79,1.38,.1,.1,cedar)
    box(wx,.99,.79,.028,.55,.028,oak)
    disc(wx,.67,.79,.146,.22,.146,cedar)
    roof(wx,1.56,.79,1.55,1.09,.39,brick)
    // The foreground gate leaves a clear 2.5-unit entrance.
    const post=(x,z)=>{
      box(x,.35,z,.133,.95,.133,oak)
      box(x,.812,z,.165,.071,.165,0xd49c63)
    }
    function rails(x,z,w,d){
      for(const y of [.292,.62])box(x,y,z,w,.105,d,cedar)
    }
    for(let i=0;i<=8;i++){
      let x=cx-5+1.25*i
      post(x,3);if(i!==4)post(x,11)
      if(i<8){
        rails(x+.625,3,1.26,.081)
        if(i!==3&&i!==4)rails(x+.625,11,1.26,.081)
      }
    }
    for(const k of [-1,1]){
      for(let i=0;i<6;i++){
        const z=3+i*8/6
        if(i)post(cx+k*5,z)
        rails(cx+k*5,z+2/3,.081,1.347)
      }
      const x=cx+k*1.25
      box(x,.73,11,.16,1.68,.16,oak)
      box(x,1.58,11,.36,.066,.34,dark)
      glow(x,1.78,11,.223,.34,.22,yellow)
      box(x,1.98,11,.37,.075,.36,slate)
      box(x,2.07,11,.18,.109,.18,dark)
      // Gate leaves swung open, aligned with the entrance.
      for(const y of [.28,.67])box(x,y,11.57,.09,.092,1.15,cedar)
      box(x,.47,12.11,.09,.63,.092,oak)
      box(x,.474,11.56,.075,.081,1.16,oak,0,0,.342)
    }
    // Troughs, furrows, ripe grain and baled straw.
    for(const z of [5,8.45]){
      const x=X(-5.53)
      box(x,.15,z,.7,.39,2.11,oak)
      box(x,.351,z,.56,.036,1.97,0x3dbec2)
      for(let k of [-1,1]){
        box(x+k*.322,.345,z,.083,.146,2.1,cedar)
        box(x,.345,z+k*1.013,.69,.146,.083,cedar)
      }
    }
    for(let i=0;i<5;i++){
      const x=X(5.35+i*.32)
      box(x,.021,6,.285,.127,5.64,i%2?0x8b5932:0x704229)
      for(let j=0;j<24;j++){
        const z=3.37+j*.228,xx=x+.125*(rng()-.5),y=.41+rng()*.25
        box(xx,y/2,z,.045,y,.045,0xc69b35)
        part(pieces.heads,xx,y,z,.115,.196,.098,rng()<.5?0xfac348:0xe59929,.43*(rng()-.5))
      }
    }
    for(const [n,y,z] of [[5.46,.36,.46],[5.46,.36,1.37],[5.46,1.08,.91],[-5.81,.36,10.53],[-4.31,.36,11.85],[-3.02,.36,11.85]]){
      const x=X(n)
      disc(x,y,z,.443,1.19,.443,0xe8a438,pi/2)
      for(const k of [-1,1])disc(x+k*.34,y,z,.449,.066,.449,oak,pi/2)
    }
    for(let j=0;j<5;j++)disc(cx+.09*Math.sin(j*2),.008,11.1+j*.37,.78,.042,.28,j%2?0xc8a778:0xd4b97e)
  }
  batch(pieces.boards,new T.BoxGeometry())
  batch(pieces.disks,new T.CylinderGeometry(1,1,1,10))
  batch(pieces.heads,new T.OctahedronGeometry())
  const light=new T.MeshStandardMaterial({emissive:0xff811d})
  batch(pieces.windows,new T.BoxGeometry(),light)
  const smoke=mesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({color:0xddd5c6,transparent:true,opacity:.38,depthWrite:false}),16,false)
  smoke.frustumCulled=false
  function update(t,dt,hour=12,weather=0){
    let dark=clamp(.46+1.45*Math.cos(hour*pi/12))
    light.emissiveIntensity=.15+dark*(1.82+.09*Math.sin(t*4))
    smoke.material.opacity=.36-.22*dark
    const wind=weather?1.52:.73
    chimneys.forEach(([x,y,z],i)=>{
      for(let j=0;j<8;j++){
        const f=(t*.278+j/8+i*.45)%1
        o.position.set(x+wind*f*f+.09*f*Math.sin(t+f*14),y+f*2.38,z+f*.27*Math.sin(t*.67+i+f*5))
        o.rotation.set(f*4,f*5,t*.25)
        o.scale.setScalar((.076+.319*f)*(1-f**5))
        o.updateMatrix();smoke.setMatrixAt(i*8+j,o.matrix)
      }
    })
    smoke.instanceMatrix.needsUpdate=true
  }
  update(0,0,12,0)
  return {update,pens,spots}
}
