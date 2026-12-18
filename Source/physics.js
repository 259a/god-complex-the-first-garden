import * as T from 'three'
import {random,clamp} from './world.mjs'

// Visual particles use a private random stream and never affect evolution.
export function physics(root,h,seed){
  const rand=random(seed^0x44ac36),tau=Math.PI*2
  // Sample a small local collision mesh once. Match the displaced triangle spacing.
  const heights=new Float32Array(161*129)
  for(let i=0;i<heights.length;i++)heights[i]=Math.max(0,h((i%161)*.25-20,(i/161|0)*.25-16))
  function floor(x,z){
    const a=clamp(x*4+80,0,159.999),b=clamp(z*4+64,0,127.999)
    const i=(a|0)+(b|0)*161,u=a%1,v=b%1
    return (heights[i]*(1-u)+heights[i+1]*u)*(1-v)+(heights[i+161]*(1-u)+heights[i+162]*u)*v
  }
  function batch(geometry,material,count){
    const m=new T.InstancedMesh(geometry,material,count)
    m.count=0;m.frustumCulled=false
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    root.add(m)
    return m
  }
  const rocks=batch(new T.DodecahedronGeometry(1),new T.MeshStandardMaterial({flatShading:true}),150)
  rocks.castShadow=rocks.receiveShadow=true
  const glow=batch(new T.PlaneGeometry(),new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,
    vertexShader:`varying vec2 uv0; varying vec3 tint;
      void main(){
        tint=instanceColor; uv0=uv;
        vec4 p=modelViewMatrix*instanceMatrix[3];
        p.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`varying vec2 uv0; varying vec3 tint;
      void main(){
        float d=length(uv0*2.-1.);
        float core=1.-smoothstep(.05,.31,d);
        gl_FragColor=vec4(tint+core*.35,core+.48*pow(max(0.,1.-d),3.));
        #include <colorspace_fragment>
      }`
  }),1400)
  glow.renderOrder=3
  const obj=new T.Object3D(),mat=new T.Matrix4(),color=new T.Color()
  glow.setColorAt(0,color)
  function spark(x,y,z,size,c,stretch=1){
    mat.makeScale(size,size*stretch,1).setPosition(x,y,z)
    glow.setMatrixAt(glow.count,mat)
    glow.setColorAt(glow.count++,color.setHex(c))
  }
  const debris=[],magic=[],flakes=[]
  const palette=[0,0x89ef2f,0xffa12b,0x43cfff,0xdf47ff,0xff4110]
  function burst(x,z,tool){
    if(!tool)return
    const y=floor(x,z)+.32
    for(let i=0;i<65;i++){
      const a=i*2.39996,k=rand(),v=1+rand()*3.5
      magic.push({x,y,z,a,v,d:tool===2?4*rand():.1,vy:2+rand()*5,
        life:.55+k*.95,age:0,tool,c:i%5?palette[tool]:0xffe9ba})
    }
    if(magic.length>520)magic.splice(0,magic.length-520)
    if(tool!==5)return
    for(let i=0;i<30;i++){
      const a=tau*rand(),v=1+rand()*3.5
      debris.push({x,y,z,vx:Math.cos(a)*v,vz:Math.sin(a)*v,vy:2+rand()*6.5,
        size:.07+rand()*.17,angle:a,spin:(rand()-.5)*24,rest:false,life:4+rand()*3,
        c:[0x5d504b,0x817064,0x343440,0x8e674e][i%4]})
    }
    if(debris.length>150)debris.splice(0,debris.length-150)
  }
  function collide(p,dt){
    p.vy-=15*dt;p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt;p.angle+=p.spin*dt
    const b=floor(p.x,p.z)
    if(p.y>b+p.size*.68)return
    if(b===0){p.life=0;return}
    p.y=b+p.size*.68
    // Resolve the incoming speed along the terrain normal, then apply friction.
    const nx=(floor(p.x-.15,p.z)-floor(p.x+.15,p.z))/.3
    const nz=(floor(p.x,p.z-.15)-floor(p.x,p.z+.15))/.3
    const impulse=1.37*Math.min(0,p.vx*nx+p.vy+p.vz*nz)/(1+nx*nx+nz*nz)
    p.vx=(p.vx-impulse*nx)*.73;p.vz=(p.vz-impulse*nz)*.73;p.vy-=impulse;p.spin*=.69
    if(p.vx*p.vx+p.vz*p.vz+p.vy*p.vy<.54)p.rest=true
  }
  // Narrow swirls of air travel in short groups just above the island.
  const streams=Array.from({length:8},()=>({z:rand()*26-13,phase:rand()*48,speed:2+rand()*2.2}))
  const linePos=new T.BufferAttribute(new Float32Array(8*12*6),3).setUsage(T.DynamicDrawUsage)
  const air=new T.LineSegments(new T.BufferGeometry().setAttribute('position',linePos),
    new T.LineBasicMaterial({transparent:true,opacity:.17,color:0xf3ffff,depthWrite:false}))
  air.frustumCulled=false;root.add(air)
  function update(t,dt,weather){
    dt=clamp(dt,0,.8)
    const gust=1.1+.6*Math.sin(t*.91)+.45*Math.sin(t*1.83)
    const storm=Math.sign(weather)
    rocks.count=glow.count=0
    for(let i=debris.length-1;i>=0;i--){
      const p=debris[i];p.life-=dt
      for(let d=dt;d>0&&!p.rest&&p.life>0;d-=1/60)collide(p,Math.min(d,1/60))
      if(p.life<=0){debris.splice(i,1);continue}
      obj.position.set(p.x,p.y,p.z);obj.rotation.set(p.angle,p.angle*.73,p.angle*.3)
      obj.scale.set(1,.75,.82).multiplyScalar(p.size*clamp(p.life*2));obj.updateMatrix()
      rocks.setMatrixAt(rocks.count,obj.matrix);rocks.setColorAt(rocks.count++,color.setHex(p.c))
    }
    for(let i=magic.length-1;i>=0;i--){
      const p=magic[i];p.age+=dt
      const f=p.age/p.life
      if(f>=1){magic.splice(i,1);continue}
      const a=p.a+f*(p.tool===4?5:1.1)
      const d=p.tool===2?p.d*(1-f):p.v*(1-(1-f)**2)*.81
      const x=p.x+Math.cos(a)*d,z=p.z+Math.sin(a)*d
      const y=Math.max(floor(x,z)+.15,p.y+p.vy*p.age-(p.tool===5?6:3)*p.age*p.age)
      spark(x,y,z,(.21+.37*(1-f))*clamp((1-f)*4),p.c,1.5)
    }
    const count=storm>0?780:storm<0?325:0
    if(flakes.length>count)flakes.length=count
    for(let i=0;i<count;i++){
      let p=flakes[i]
      if(!p||p.y<floor(p.x,p.z)||p.x>21||p.y>12){
        const x=rand()*41-21,z=rand()*31-15,land=floor(x,z)
        flakes[i]=p={x,z,y:storm>0?(p?11:land+rand()*(11-land)):land+.2+(p?0:rand()*5),
          v:1+rand()*1.6,size:.14+rand()*.21}
      }
      p.x+=(gust+.64*Math.sin(t*2+p.z))*dt;p.z+=dt*.38*Math.cos(i+t)
      p.y+=dt*p.v*(storm>0?-1:.62)
      spark(p.x,p.y,p.z,p.size*(storm>0?1:.71+.29*Math.sin(t*6+i)),storm>0?0xceeaff:0xff590b,1.3)
    }
    for(let m of [rocks,glow])if(m.count){m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true}
    let j=0
    for(const w of streams){
      const offset=(w.phase+t*w.speed)%48
      const length=clamp(Math.sin(offset*Math.PI/48)*2)*2.8
      if(length<.08)continue
      const x0=offset-24,z0=w.z+Math.sin(t+w.phase)
      const y0=floor(x0,z0)+.92+.33*Math.sin(w.phase+t*1.6)
      for(let k=0;k<=12;k++){
        const x=x0+length*(k/12-.5),z=z0+.22*Math.sin(k*.31+t)
        const y=y0+.12*Math.sin(k*.48+t*2)
        linePos.setXYZ(j++,x,y,z)
        if(k>0&&k<12)linePos.setXYZ(j++,x,y,z)
      }
    }
    air.geometry.setDrawRange(0,j);linePos.needsUpdate=true
  }
  return {update,burst}
}

