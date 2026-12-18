import * as T from 'three'
// Query static walls, roofs and trees in a small neighborhood of the eye.
// Dynamic actors and ground never block the camera boom.
export function sight(){
 const cache=new WeakMap(),matrix=new T.Matrix4(),box=new T.Box3(),ray=new T.Ray(),point=new T.Vector3()
 const eligible=m=>m.isInstancedMesh&&m.frustumCulled&&!m.userData.noCollision&&m.instanceMatrix.usage!==T.DynamicDrawUsage&&m.count
 function getGrid(m){
  if(!eligible(m))return
  m.updateWorldMatrix(true,false)
  const data=cache.get(m)
  return data&&data.transform.equals(m.matrixWorld)&&data.version===m.instanceMatrix.version&&data.count===m.count?data:index(m)
 }
 const key=(x,z)=>x*1000000+z
 function index(m){
  const grid=new Map()
  grid.transform=m.matrixWorld.clone();grid.version=m.instanceMatrix.version;grid.count=m.count
  const g=m.geometry
  if(!g.boundingBox)g.computeBoundingBox()
  for(let i=0;i<m.count;i++){
   m.getMatrixAt(i,matrix);matrix.premultiply(m.matrixWorld)
   box.copy(g.boundingBox).applyMatrix4(matrix)
   let a=box.min,b=box.max
   const sx=b.x-a.x,sy=b.y-a.y,sz=b.z-a.z
   if(sx>42||sz>42||sy<.31||Math.min(sx,sz)<.13||sy<.73&&Math.max(sx,sz)<.7||Math.abs(matrix.determinant())<1e-7)continue
   const solid=box.clone()
   solid.transform=matrix.clone()
   solid.inverse=matrix.clone().invert()
   solid.dim=new T.Vector3().setFromMatrixScale(matrix)
   solid.extent=g.boundingBox.getSize(new T.Vector3()).multiply(solid.dim).multiplyScalar(.5)
   solid.center=g.boundingBox.getCenter(new T.Vector3())
   solid.box=g.type==='BoxGeometry'
   solid.round=g.type==='CylinderGeometry'
   if(g.type!=='BoxGeometry'){solid.min.lerp(box.max,.19);solid.max.lerp(box.min,.19)}
   for(let u=Math.floor((a.x-.16)/8);u<=Math.floor((b.x+.16)/8);u++)for(let v=Math.floor((a.z-.16)/8);v<=Math.floor((b.z+.16)/8);v++){
    let id=key(u,v)
    if(!grid.has(id))grid.set(id,[])
    grid.get(id).push(solid)
   }
  }
  cache.set(m,grid);return grid
 }
 let length=Infinity
 const probe=new T.Vector3()
 function overlap(b,x,y,z){
  if(b.min.y>=y+1.32||b.max.y<=y+.29||x<b.min.x-.15||x>b.max.x+.15||z<b.min.z-.15||z>b.max.z+.15)return false
  // Sample a vertical capsule in the object's coordinate frame. Keep the radius in metres.
  const e=b.extent
  for(let i=0;i<=4;i++){
   probe.set(x,y+.42+i*.19,z).applyMatrix4(b.inverse).sub(b.center).multiply(b.dim)
   let dy=Math.max(0,Math.abs(probe.y)-e.y)
   if(dy>.15)continue
   if(b.box){
    let dx=Math.max(0,Math.abs(probe.x)-e.x),dz=Math.max(0,Math.abs(probe.z)-e.z)
    if(dx*dx+dz*dz+dy*dy<.15**2)return true
   }else{
    let k=b.round?1:.77
    if((probe.x/(e.x*k+.14))**2+(probe.z/(e.z*k+.14))**2<1)return true
   }
  }
  return false
 }
 function solid(scene,x,y,z){
  if(scene.userData.buildings?.doorBlocked(x,y,z))return true
  let blocked=false,id=key(Math.floor(x/8),Math.floor(z/8))
  scene.traverseVisible(m=>{
   if(blocked||!eligible(m))return
   const cells=getGrid(m).get(id)
   if(cells)blocked=cells.some(b=>overlap(b,x,y,z))
  })
  return blocked
 }
 const temp=new T.Ray(),unit=new T.Box3(new T.Vector3(-.5,-.5,-.5),new T.Vector3(.5,.5,.5)),sample=new T.Vector3()
 function cameraBoom(scene,camera,target,dt,follow){
  const dist=target.distanceTo(camera.position)
  if(dist>25||dist<.5){length=Infinity;return}
  ray.origin.copy(target)
  const nearby=new Set()
  scene.traverseVisible(m=>{
   if(!eligible(m))return
   const grid=getGrid(m)
   if(!grid.size)return
   for(let u=Math.floor((target.x-dist)/8);u<=Math.floor((target.x+dist)/8);u++)
   for(let v=Math.floor((target.z-dist)/8);v<=Math.floor((target.z+dist)/8);v++){
    let list=grid.get(key(u,v));if(list)for(let b of list)nearby.add(b)
   }
  })
  function clearance(dir){
   ray.direction.copy(dir)
   let limit=dist
   for(let b of nearby){
    if(!follow&&!b.containsPoint(camera.position)||!ray.intersectBox(b,point))continue
    if(b.box){
     temp.copy(ray).applyMatrix4(b.inverse)
     if(unit.containsPoint(temp.origin)||!temp.intersectBox(unit,sample))continue
     point.copy(sample).applyMatrix4(b.transform)
    }else if(b.containsPoint(target))continue
    let d=point.distanceTo(target)
    if(d>.18)limit=Math.min(limit,Math.max(.3,d-.2))
   }
   return limit
  }
  const dir=camera.position.clone().sub(target).normalize()
  let limit=clearance(dir)
  if(follow&&limit<Math.min(dist,2.1)){
   const trial=dir.clone(),original=dir.clone()
   for(let turn of [.75,-.75,1.5,-1.5,2.25,-2.25,Math.PI]){
    trial.copy(original).applyAxisAngle(camera.up,turn)
    let l=clearance(trial)
    if(l>limit+.15){limit=l;dir.copy(trial);if(limit>=Math.min(3,dist))break}
   }
  }
  ray.direction.copy(dir)
  length=Math.min(limit,length+dt*9)
  ray.at(length,camera.position);camera.lookAt(target)
 }
 // Reuse the same spatial grids for swept animal paths and flock lookahead.
 const grids=[]
 cameraBoom.refresh=scene=>{
  grids.length=0
  scene.traverseVisible(o=>{if(eligible(o)){let g=getGrid(o);if(g.size)grids.push(g)}})
 }
 cameraBoom.blocked=(x,y,z,r=.22,height=.65)=>{
  const id=key(Math.floor(x/8),Math.floor(z/8))
  for(const g of grids){
   let list=g.get(id)
   if(!list)continue
   for(let b of list){
    if(b.min.y>y+height||b.max.y<y+.11||x<b.min.x-r||x>b.max.x+r||z<b.min.z-r||z>b.max.z+r)continue
    const e=b.extent
    probe.set(x,y+height*.52,z).applyMatrix4(b.inverse).sub(b.center).multiply(b.dim)
    if(Math.abs(probe.x)<e.x+r&&Math.abs(probe.z)<e.z+r&&Math.abs(probe.y)<e.y+height*.48)return true
   }
  }
  return false
 }
 cameraBoom.roof=(x,z,r=.62)=>{
  let y=-Infinity
  for(let u=Math.floor((x-r)/8);u<=Math.floor((x+r)/8);u++)for(let v=Math.floor((z-r)/8);v<=Math.floor((z+r)/8);v++){
   const id=key(u,v)
   for(const g of grids){
    let list=g.get(id);if(!list)continue
    for(let b of list)if(b.max.y>y&&x>=b.min.x-r&&x<=b.max.x+r&&z>=b.min.z-r&&z<=b.max.z+r)y=b.max.y
   }
  }
  return y
 }
 cameraBoom.solid=solid
 return cameraBoom
}
