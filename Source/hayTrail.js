import * as T from 'three'
export function hayTrail(world,state,solid,tone){
 const spots=[],due=state.trail,perks=state.perks
 function line(x,z,X,Z,n){
  for(let i=0;i<n;i++){
   const a=x+(X-x)*i/n,b=z+(Z-z)*i/n
   if(!solid(a,b)&&Math.hypot(a+18,b-.89)>2)spots.push({x:a,z:b})
  }
 }
 line(-24.5,3,24.5,3,18);line(24.5,3,24.5,-19,8)
 line(24.5,-19,-24.5,-19,18);line(-24.5,-19,-24.5,3,8)
 const o=new T.Object3D(),box=new T.BoxGeometry(),parts=[]
 for(const [color,w,h,d,x,y] of [[0xe9a735,.86,.5,.54,0,0],[0xffdf70,.81,.07,.5,0,.26],[0x87442a,.055,.55,.56,-.24,0],[0x87442a,.055,.55,.56,.24,0],[0xffed88,.13,.13,.13,0,.62]]){
  const mesh=new T.InstancedMesh(box,y>.5?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color}),spots.length)
  mesh.frustumCulled=false;world.add(mesh);parts.push({mesh,w,h,d,x,y})
 }
 const ring=new T.Mesh(new T.RingGeometry(.987,1,80),new T.MeshBasicMaterial({color:0xffed9b,transparent:true,opacity:.65,depthWrite:false}))
 ring.rotation.x=-Math.PI/2;world.add(ring)
 let chain=0,last=-10
 function update(p,t,playing){
  const radius=perks.sweep?4.5:perks.rake?2.4:1.35
  let n=0,near=false,earned=0
  for(let i=0;i<spots.length;i++){
   const {x,z}=spots[i],dist=Math.hypot(p.x-x,p.z-z)
   if(playing&&dist<radius&&p.y<1.6&&!(due[i]>t)){
    if(t-last>2.5)chain=0
    last=t;chain++;state.bales++
    earned+=(perks.press?12:perks.twine?5:2)*Math.min(4,1+Math.floor(chain/5))
    due[i]=t+32
   }
   const age=due[i]-t
   if(age>0&&age<31.68)continue
   const fly=age>0?(32-age)/.32:0
   const scale=fly?1-fly:Math.min(1,(due[i]? -age*4:1))
   if(dist<radius+4)near=true
   for(const {mesh,w,h,d,x:offset,y} of parts){
    o.position.set(x+offset+(p.x-x)*fly,.32+y+.04*Math.sin(3*t+i)+fly*1.2+Math.sin(fly*Math.PI),z+(p.z-z)*fly)
    o.rotation.set(0,0,0)
    if(y>.5)o.rotation.set(.78,t*3,.78)
    o.scale.set(w,h,d).multiplyScalar(scale);o.updateMatrix();mesh.setMatrixAt(n,o.matrix)
   }
   n++
  }
  for(const {mesh} of parts){mesh.count=n;mesh.instanceMatrix.needsUpdate=true}
  ring.visible=near;ring.position.set(p.x,.085,p.z);ring.scale.setScalar(radius)
  if(earned){state.coins+=earned;tone(390+Math.min(chain,16)*26,.12,.035)}
  return t-last<2.5?'Hay ×'+Math.min(4,1+Math.floor(chain/5))+'  ·  '+chain+' in a row':''
 }
 return {update}
}
