import * as T from 'three'
import {random} from './world.mjs'

// Bake each rigid assembly into a vertex-coloured mesh. Lit windows and
// glyphs share a single additive channel so dusk needs no extra lights.
function assembly(parent) {
  const positions=[], colors=[], glow=[], tint=new T.Color()
  const transform=new T.Object3D(), p=new T.Vector3()
  const inst=(shape,x,y,z,w,height,d,c,roll=0,yaw=0,pitch=0,light=0)=>{
    transform.position.set(x,y,z)
    transform.scale.set(w,height,d)
    transform.rotation.set(pitch,yaw,roll,'YXZ')
    transform.updateMatrix()
    tint.set(c)
    const a=shape.attributes.position,index=shape.index
    for(let i=0;i<(index?.count||a.count);i++){
      p.fromBufferAttribute(a,index?index.getX(i):i).applyMatrix4(transform.matrix)
      positions.push(p.x,p.y,p.z);colors.push(tint.r,tint.g,tint.b);glow.push(light)
    }
    shape.dispose()
  }
  const box=(...args)=>inst(new T.BoxGeometry(),...args)
  const drum=(x,y,z,top,bottom,height,c,n=10)=>inst(new T.CylinderGeometry(top,bottom,height,n),x,y,z,1,1,1,c)
  function finish(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.setAttribute('ember',new T.Float32BufferAttribute(glow,1))
    g.computeVertexNormals()
    const light={value:.55}
    const mat=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide})
    mat.onBeforeCompile=shader=>{
      shader.uniforms.lanternPower=light
      shader.vertexShader='attribute float ember; varying float glowPower;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nglowPower=ember;')
      shader.fragmentShader='uniform float lanternPower; varying float glowPower;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*lanternPower*glowPower;')
    }
    const mesh=new T.Mesh(g,mat)
    mesh.castShadow=mesh.receiveShadow=true
    parent.add(mesh);mesh.userData.light=light
    return mesh
  }
  return {box,drum,inst,finish}
}
export function models(root,h,seed,sites=[],wide=false){
  const rng=random(seed+312),PI=Math.PI
  const oak=0x613825,dark=0x352736,honey=0xf8ab3b,cream=0xffeec1,roof=0xb84022,blue=0x3a6972,stone=0x67606a
  const obstacles=[]
  for(const obj of root.children){
    if(!obj.isInstancedMesh||!obj.count||obj.geometry.type!=='BoxGeometry')continue
    const a=obj.instanceMatrix.array
    for(let i=0;i<obj.count;i++)obstacles.push([a[i*16+12],a[i*16+14]])
  }
  const reserved=[[0,1.8,2.75],[-8,2,3.55],[7,1,3.55],[0,7,3.55]]
  function site(tx,tz,width,altitude){
    let best=-Infinity,loc
    for(let j=0;j<300;j++){
      const x=tx+10*(rng()-.5),z=tz+8*(rng()-.5),y=h(x,z)
      if(y<.68||y>2.7||reserved.some(([u,v,r])=>Math.hypot(u-x,v-z)<r+width))continue
      let lo=y,hi=y
      for(let k=0;k<10;k++){
        let dh=h(x+width*Math.cos(k*PI/5),z+width*Math.sin(k*PI/5))
        lo=Math.min(lo,dh);hi=Math.max(hi,dh)
      }
      if(lo<.26||hi-lo>.88)continue
      let score=-Math.hypot(x-tx,z-tz)*.3-Math.abs(y-altitude)*1.3-(hi-lo)*3
      for(const [u,v] of obstacles)if((u-x)**2+(v-z)**2<(width+.38)**2)score-=3
      if(score>best){best=score;loc=[x,hi,z]}
    }
    if(!loc)return null
    reserved.push([loc[0],loc[2],width+.4])
    let group=new T.Group()
    group.position.set(...loc);root.add(group)
    group.rotation.y=(rng()-.5)*.85
    return group
  }
  const structures=[]
  let wheel
  const mill=site(9,6,1.02,1.9)
  if(mill){sites[0]=mill.position
    mill.rotation.y=-.38
    const {box,drum,finish}=assembly(mill)
    drum(0,-.45,0,.84,.94,1.1,stone)
    drum(0,1.22,0,.52,.76,2.4,cream)
    for(const [y,w] of [[.14,.8],[.7,.73],[1.77,.62],[2.33,.68]])drum(0,y,0,w,w,.12,oak)
    drum(0,2.72,0,.045,.78,.81,roof)
    drum(0,3.14,0,.08,.1,.18,honey)
    box(0,.4,.738,.34,.62,.1,oak)
    box(.09,.4,.81,.044,.044,.04,honey)
    for(let i=0;i<8;i++){
      const a=i*PI/4
      box(.66*Math.sin(a),1.21,.66*Math.cos(a),.18,.32,.055,dark,0,a)
      box(.69*Math.sin(a),1.21,.69*Math.cos(a),.115,.24,.05,honey,0,a,0,1)
    }
    box(0,2.1,.69,.14,.14,.63,dark)
    structures.push(finish())
    const fan=assembly(mill)
    for(let i=0;i<4;i++){
      const a=i*PI/2
      function blade(x,y,z,w,l,d,c){
        fan.box(x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a),z,w,l,d,c,a)
      }
      blade(0,.82,0,.075,1.68,.07,oak)
      blade(.18,1.06,0,.29,1.09,.035,cream)
      blade(.18,1.46,.025,.29,.12,.035,roof)
      for(let y=.54;y<1.7;y+=.26)blade(.18,y,.036,.35,.032,.031,oak)
      blade(.328,1.06,.02,.025,1.1,.04,oak)
    }
    fan.inst(new T.CylinderGeometry(.14,.21,.2,8),0,0,.08,1,1,1,honey,0,0,PI/2)
    wheel=fan.finish();wheel.position.set(0,2.1,1)
  }
  for(let i=0;i<3;i++){
    const group=site(i===2?-10:6,i===2?8:7,.87,1.4)
    if(!group)continue;sites[i+1]=group.position
    const {box,finish}=assembly(group)
    box(0,-.42,0,1.5,1.02,1.14,stone)
    box(0,.48,0,1.34,.84,.98,cream)
    box(0,.84,0,.92,.92,.975,cream,PI/4)
    for(let j of [-1,1]){
      box(j*.39,1.16,0,1.22,.125,1.38,i===1?blue:roof,-j*PI/4)
      box(j*.616,.48,.5,.09,.84,.09,oak)
      box(j*.425,.56,.51,.265,.3,.05,oak)
      box(j*.425,.56,.55,.19,.22,.04,honey,0,0,0,1.8)
      box(j*.425,.56,.58,.022,.22,.02,oak)
    }
    box(0,.9,.51,1.4,.075,.07,oak)
    box(0,.41,.523,.31,.64,.085,oak)
    box(0,1.146,.498,.15,.15,.03,honey,PI/4,0,0,1.2)
    box(.44,1.36,-.24,.21,.68,.22,stone)
    box(.44,1.68,-.24,.26,.13,.27,dark)
    structures.push(finish())
  }
  const gate=site(-6,7,1.34,1.3)
  if(gate){sites[4]=gate.position
    const {box,finish}=assembly(gate),rune=0x56ffe3
    for(let j of [-1,1]){
      box(j*.95,-.31,0,.76,1.16,.76,stone)
      for(let k=0;k<4;k++)box(j*.95,.42+k*.379,0,.49,.37,.54,k%2?0x66596a:0x4b4956)
      box(j*.95,1.82,0,.65,.2,.69,stone)
      box(j*.95,1.06,.277,.048,1.08,.04,rune,0,0,0,.7)
      box(j*.95,1.13,.29,.21,.21,.07,rune,PI/4,0,0,1.15)
      box(j*.95,1.13,.337,.105,.105,.07,dark,PI/4)
    }
    for(let i=0;i<11;i++){
      const a=PI*(i+.5)/11
      box(Math.cos(a)*.95,1.9+Math.sin(a)*.95,0,i===5?.66:.44,.277,.55,i===5?dark:stone,a)
      if(i%2)box(Math.cos(a)*.95,1.9+Math.sin(a)*.95,.286,.128,.128,.05,rune,a+PI/4,0,0,1.2)
    }
    structures.push(finish())
  }
  // Raised bow and stern, a clinker-built hull and two faceted canvas sails.
  const sail=assembly(root),{box,inst}=sail
  for(let i=-6;i<=6;i++){
    const u=i/6,d=.45*(1-u*u*.88),y=.12*u*u
    box(i*.186,y,0,.195,.42,d*2,i%2?oak:0x80502d)
    box(i*.186,.217+y,0,.19,.04,d*2,0xe4b072)
    for(let k of [-1,1])box(i*.186,.265+y,k*d,.21,.116,.065,dark)
  }
  box(0,1.37,0,.072,2.3,.072,oak)
  box(-.21,2.41,0,.42,.16,.03,roof)
  box(-.54,.62,0,1.27,.051,.055,oak)
  function canvas(a,b,c,color){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c],3))
    inst(g,0,0,0,1,1,1,color)
  }
  for(let sign of [-1,1]){
    const top=[.065*sign,sign<0?2.29:1.95,0],heel=[.065*sign,.69,0],end=[1.14*sign,.69,0],bulge=[sign*.42,1.16,.22]
    canvas(top,heel,bulge,cream);canvas(heel,end,bulge,sign<0?roof:0xd18f46);canvas(end,top,bulge,cream)
  }
  const boat=sail.finish();sites[5]=boat.position
  return function update(t,dt,night=0){
    if(wheel)wheel.rotation.z=-t*.82-.12*Math.sin(t*.78)
    for(const mesh of structures)mesh.userData.light.value=.48+night*2.1+.06*Math.sin(4*t)
    const angle=1.04+t*.041
    boat.position.set((wide?39:21.8)*Math.cos(angle),.036*Math.sin(t*2.2),(wide?27:17.45)*Math.sin(angle))
    boat.rotation.set(.08*Math.sin(t*1.8),Math.atan2(-17.45*Math.cos(angle),-21.8*Math.sin(angle)),.047*Math.sin(t*2.2),'YXZ')
  }
}
