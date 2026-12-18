import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Build the parts once. Each independent joint costs one draw per species.
export function wildlife(root,h){
  const {sin,cos,atan2,exp,min,max,hypot,PI}=Math
  const groups=[], poses=new Map()
  const dark=0x302334, cream=0xfff3cb, pale=0xfffdeb
  function batch(shapes,n=180){
    const parts=shapes.map(([type,c,x,y,z,w,l,d,rx=0,rz=0])=>{
      let g=type==='point'?new T.ConeGeometry(1,1,5):type==='bar'?new T.CylinderGeometry(.72,1,1,5):type==='box'?new T.BoxGeometry(1,1,1):new T.IcosahedronGeometry(1,0)
      if(g.index)g=g.toNonIndexed()
      g.deleteAttribute('uv')
      g.scale(w,l,d).rotateX(rx).rotateZ(rz).translate(x,y,z)
      const colors=new Float32Array(g.attributes.position.count*3)
      new T.Color(c).toArray(colors)
      for(let i=3;i<colors.length;i++)colors[i]=colors[i%3]
      g.setAttribute('color',new T.BufferAttribute(colors,3))
      return g
    })
    const mesh=new T.InstancedMesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.93}),n)
    parts.forEach(g=>g.dispose())
    mesh.castShadow=mesh.receiveShadow=true
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    root.add(mesh);groups.push(mesh)
    return mesh
  }
  function creature(fox){
    const coat=fox?0xf65a19:0xfff2cd, flank=fox?0xff9a36:0xc9a876
    const torso=[['o',coat,0,0,0,.202,.195,.409],['o',cream,0,-.052,.107,.163,.15,.26],['o',coat,0,.045,.19,.178,.182,.193]]
    const face=[
      ['o',coat,0,.135,.075,.135,.206,.15,.46],
      ['o',cream,0,.087,.136,.127,.182,.109,.44],
      ['o',coat,0,.239,.165,.182,.166,.189],
      ['o',cream,0,.204,.276,.124,.092,.137],
      ['o',dark,0,.233,.381,.055,.044,.046]]
    for(let side of [-1,1]){
      face.push(['o',dark,side*.115,.266,.268,.034,.041,.032],
                ['point',fox?dark:flank,side*.132,.4,.105,.093,.225,.078,-.23,-side*.34],
                ['point',fox?0xff9654:cream,side*.132,.393,.129,.072,.158,.068,-.23,-side*.34])
      if(!fox)face.push(['bar',dark,side*.075,.448,.159,.025,.247,.027,-.38,-side*.23],['point',dark,side*.103,.609,.136,.031,.2,.032,.26,-side*.23],['point',dark,side*.137,.528,.163,.023,.166,.024,.41,-side*.65])
      if(!fox)for(let i=0;i<3;i++)torso.push(['o',flank,side*(.141-i*.017),.073+(i%2)*.027,-.08-i*.065,.026,.032,.033])
    }
    const tail=fox?[['o',coat,0,.012,-.157,.115,.125,.26],['point',pale,0,.018,-.404,.106,.277,.107,-PI/2]]:[['o',pale,0,.035,-.059,.083,.117,.093,-.53]]
    return {body:batch(torso),head:batch(face),tail:batch(tail),thigh:batch([['bar',coat,0,.5,0,.062,1,.068]],720)}
  }
  const kinds=[creature(false),creature(true)]
  const shins=batch([['bar',dark,0,.5,0,.037,1,.038],['box',dark,0,.895,.013,.081,.21,.095]],720)
  const marker=new T.Mesh(new T.RingGeometry(.57,.613,40),new T.MeshBasicMaterial({color:0xffef8e,side:T.DoubleSide,depthTest:false,transparent:true,opacity:.9,depthWrite:false}))
  marker.rotation.x=-PI/2;marker.renderOrder=8;root.add(marker)
  const base=new T.Matrix4(),part=new T.Matrix4(),scale=new T.Vector3(),feet=new Float32Array(4)
  function joint(mesh,x,y,z,angle=0,stretch=1){
    part.makeRotationX(angle)
    if(stretch!==1)part.scale(scale.set(1,stretch,1))
    part.setPosition(x,y,z).premultiply(base)
    mesh.setMatrixAt(mesh.count++,part)
  }
  function leg(mesh,x,y,z,dy,dz){
    joint(mesh,x,y,z,atan2(dz,dy),hypot(dy,dz))
  }
  const sides=[-1,1], TAU=PI*2
  let last
  return function animate(herd,t,dt,selectedId){
    dt=min(.18,max(0,dt??(t-last||0)))
    if(last===t)dt=0
    last=t
    const ease=1-exp(-10*dt),decay=exp(-23*dt)
    for(const mesh of groups)mesh.count=0
    marker.visible=false
    for(const b of herd){
      let q=poses.get(b.id)
      if(!q){
        q={x:b.x,z:b.z,a:b.a,dx:0,dz:0,stride:b.id,pace:0,e:b.e,bite:0,nod:0}
        poses.set(b.id,q)
      }
      q.t=t
      const oldX=q.x,oldZ=q.z
      // Exact critically damped springs absorb discrete simulation steps.
      const x0=q.x-b.x,z0=q.z-b.z,ax=q.dx+23*x0,az=q.dz+23*z0
      q.x=b.x+(x0+ax*dt)*decay;q.z=b.z+(z0+az*dt)*decay
      q.dx=(q.dx-23*ax*dt)*decay;q.dz=(q.dz-23*az*dt)*decay
      const travel=hypot(q.x-oldX,q.z-oldZ)
      q.a+=atan2(sin(b.a-q.a),cos(b.a-q.a))*ease
      const u=sin(q.a),v=cos(q.a),m=.57+.43*min(1,b.age/8)
      q.stride=(q.stride+travel*8.45/m)%TAU
      q.pace+=(min(1,travel/max(.00001,dt)) - q.pace)*ease
      q.bite=b.e>q.e+.3?.83:max(0,q.bite-dt)
      q.e=b.e
      const idle=sin(t*1.45+b.id*44)>.44&&q.pace<.06
      q.nod+=((q.bite>0||idle?1:0)-q.nod)*ease
      const model=kinds[b.k],phase=q.stride,clock=4*t+b.id
      let mean=0,j=0
      for(const z of sides)for(const x of sides){
        const X=x*.112*m,Z=z*.202*m
        const y=h(q.x+X*v+Z*u,q.z+Z*v-X*u)
        feet[j++]=y;mean+=y*.25
      }
      const pitch=max(-.49,min(.49,atan2(feet[0]+feet[1]-feet[2]-feet[3],.81*m)))
      const bob=.004*sin(clock)+.022*q.pace*sin(2*phase)
      const center=mean+m*((b.k?.334:.379)+bob)
      base.makeRotationY(q.a).scale(scale.setScalar(m)).setPosition(q.x,center,q.z)
      joint(model.body,0,0,0,pitch)
      joint(model.head,0,.055-.19*sin(pitch),.188,.63*pitch+1.67*q.nod+.048*sin(clock)+.045*q.pace*sin(phase))
      joint(model.tail,0,.034+.28*sin(pitch),-.283,pitch+.25+.23*sin(clock*1.91)+.14*q.pace*cos(phase))
      j=0
      for(const side of sides)for(const flank of sides){
        const x=.112*flank,z=.202*side,y=-.027-z*sin(pitch)
        const swing=side*flank*q.pace, footY=(feet[j++]-center)/m+.019+.103*max(0,swing*sin(phase))
        const step=-.138*swing*cos(phase)
        const kneeY=(footY+y)*.5, kneeZ=step*.54-side*(.03+.045*max(0,swing*sin(phase)))
        leg(model.thigh,x,y,z,kneeY-y,kneeZ)
        leg(shins,x,kneeY,z+kneeZ,footY-kneeY,step-kneeZ)
      }
      if(b.id===selectedId){
        marker.visible=true;marker.position.set(q.x,mean+.1,q.z)
        marker.scale.setScalar(.94+.07*sin(t*5))
      }
    }
    for(const [id,q] of poses)if(q.t!==t)poses.delete(id)
    for(const mesh of groups){
      mesh.instanceMatrix.clearUpdateRanges()
      if(mesh.count)mesh.instanceMatrix.addUpdateRange(0,mesh.count*16)
      mesh.instanceMatrix.needsUpdate=true
    }
  }
}
