// Index only nearby structures; retain full object-space precision at the date line.
export function buildings(world){
 const towns=[],doors=[],seen=new WeakMap()
 const inside=(f,x,z)=>{
  const u=x-f.x,v=z-f.z
  return Math.abs(f.c*u-f.s*v)<=f.w+.007&&Math.abs(f.s*u+f.c*v)<=f.d+.007
 }
 function register(group){
  const {walkways=[],doors=[],houses=[]}=group.userData
  group.updateWorldMatrix(true,false)
  const e=group.matrixWorld.elements
  const town={x:e[12],y:e[13],z:e[14],group,doors,houses,grid:new Map()}
  for(const f of walkways){
   const area={...f,w:f.w/2,d:f.d/2,c:Math.cos(f.angle),s:Math.sin(f.angle)}
   const size=Math.hypot(area.w,area.d)+.02
   for(let i=Math.floor((area.x-size)/3);i<=Math.floor((area.x+size)/3);i++)for(let j=Math.floor((area.z-size)/3);j<=Math.floor((area.z+size)/3);j++){
    let k=i*10000+j
    if(!town.grid.has(k))town.grid.set(k,[])
    town.grid.get(k).push(area)
   }
  }
  seen.set(group,town)
  return town
 }
 function refresh(x,z,dt){
  towns.length=doors.length=0
  world.traverseVisible(o=>{
   if(!o.userData.doors&&!o.userData.walkways)return
   const q=seen.get(o)||register(o)
   if(Math.hypot(x-q.x,z-q.z)>95)return
   towns.push(q)
   for(const d of q.doors){
    if(d.animate)d.animate(dt)
    if(Math.hypot(x-q.x-d.x,z-q.z-d.z)<8)doors.push({d,x:q.x+d.x,y:q.y+(d.y||0),z:q.z+d.z})
   }
  })
 }
 function level(x,z,y,base){
  for(const q of towns){
   const u=x-q.x,v=z-q.z
   const parts=q.grid.get(Math.floor(u/3)*10000+Math.floor(v/3))
   if(parts)for(const f of parts){
    const h=q.y+f.y
    if(h>base&&h<=y+.385&&inside(f,u,v))base=h
   }
  }
  return base
 }
 function doorBlocked(x,y,z){
  for(const b of doors){
   if(b.d.open||y>b.y+1.96||y<b.y-1.3)continue
   let u=x-b.x,v=z-b.z,c=Math.cos(b.d.angle),s=Math.sin(b.d.angle)
   if(Math.abs(u*c-v*s)<(b.d.width||1.7)*.5+.1&&Math.abs(u*s+v*c)<.205)return true
  }
  return false
 }
 function nearby(p){
  let best=2.28,choice=null
  for(const b of doors){
   const d=Math.hypot(b.x-p.x,b.z-p.z)
   if(d<best&&Math.abs(p.y-b.y)<1.1){best=d;choice=b.d}
  }
  return choice
 }
 function interior(p){
  if(!p)return null
  for(const q of towns){
   for(const house of q.houses){
    let dx=p.x-q.x-house.x,dz=p.z-q.z-house.z,c=Math.cos(house.yaw),s=Math.sin(house.yaw)
    if(Math.abs(dx*c-dz*s)<house.w/2&&Math.abs(dx*s+dz*c)<house.d/2)return {house,base:q.y}
   }
  }
 }
 return world.userData.buildings={refresh,level,doorBlocked,nearby,interior}
}
