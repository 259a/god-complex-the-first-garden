import * as T from 'three'
export function tracks(world){
 const size=96,stamp=new T.InstancedMesh(new T.CircleGeometry(1,12).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x321c10,transparent:true,opacity:.46,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),size*3)
 stamp.userData.noCollision=true;stamp.frustumCulled=false;stamp.count=0;world.add(stamp)
 const o=new T.Object3D(),ray=new T.Raycaster(undefined,new T.Vector3(0,-1,0),0,.83),up=new T.Vector3(0,1,0),marks=[]
 let x=Infinity,z=0,side=1
 return function update(p,t,riding){
  if(!p)x=Infinity
  const d=p?Math.hypot(x-p.x,z-p.z):0
  if(d>(riding?.78:.43)){
   side*=-1;x=p.x;z=p.z
   if(d<3&&p.y>.01){
    let a=p.angle,u=x+side*Math.cos(a)*(riding?.21:.095),v=z-side*Math.sin(a)*(riding?.21:.095)
    ray.ray.origin.set(u,p.y+.52,v)
    const land=[]
    world.traverseVisible(m=>{if(m.userData.earth||m.userData.paving)land.push(m)})
    const hit=ray.intersectObjects(land,false)[0]
    if(hit&&Math.abs(p.y-hit.point.y)<.2){
     const n=hit.face.normal.clone().transformDirection(hit.object.matrixWorld)
     if(n.y<0)n.negate()
     const q=new T.Quaternion().setFromUnitVectors(up,n).multiply(new T.Quaternion().setFromAxisAngle(up,a))
     marks.push({point:hit.point.addScaledVector(n,.012),q,t,riding,paved:hit.object.userData.paving})
     if(marks.length>size)marks.shift()
    }
   }
  }
  stamp.count=0
  while(marks.length&&t-marks[0].t>65)marks.shift()
  for(const m of marks){
   const s=Math.min(1,Math.max(0,(65-t+m.t)/16))*(m.paved?.6:1)
   o.quaternion.copy(m.q)
   for(const [dx,dz,w,l] of m.riding?[[0,.045,.086,.049],[-.055,-.018,.032,.067],[.055,-.018,.032,.067]]:[[0,.045,.055,.068],[0,-.064,.043,.039],[0,.11,.045,.018]]){
    o.position.set(dx,0,dz).applyQuaternion(m.q).add(m.point)
    o.scale.set(w*s,1,l*s);o.updateMatrix();stamp.setMatrixAt(stamp.count++,o.matrix)
   }
  }
  stamp.instanceMatrix.needsUpdate=true
 }
}
