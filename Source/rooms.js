import * as T from 'three'
// Local coordinates, front towards +Z. Non-overlapping wall panels leave an open portal.
export function room(root,box,x,y,z,yaw,w,h,d,paint,barn=false){
 const oak=0x61422c,wood=0xb17748,cream=0xffedc4,iron=0x34323a,brick=0xaf4731
 const front=d/2,half=w/2,door=Math.min(1.42,w*.39),top=Math.min(h,2.04)
 const post=.14,wing=(w-door)/2
 const transform=(u,v)=>({x:x+u*Math.cos(yaw)+v*Math.sin(yaw),z:z+v*Math.cos(yaw)-u*Math.sin(yaw)})
 box(0,h/2,-front+.085,w,h,.17,paint)
 for(let k of [-1,1]){
  box(k*(half-.087),h/2,0,.174,h,d,paint)
  box(k*(half-wing/2),h/2,front-.09,wing,h,.18,paint)
  box(k*(door/2+.045),top/2,front,.092,top,.19,oak)
 }
 if(h>top)box(0,(top+h)/2,front-.09,door,h-top,.18,paint)
 box(0,top-.042,front,door+.19,.09,.21,oak)
 const entry=transform(0,front)
 let swing=Math.PI*.5
 const panel=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.8}),8)
 panel.userData.noCollision=true;panel.castShadow=true;panel.frustumCulled=false
 const pivot=transform(door*.5,front)
 panel.position.set(pivot.x,y,pivot.z);panel.rotation.y=yaw-swing
 let i=0
 const plank=(u,v,q,a,b,c,col)=>{
  const m=new T.Matrix4().makeScale(a,b,c);m.setPosition(u,v,q)
  panel.setMatrixAt(i,m);panel.setColorAt(i++,new T.Color(col))
 }
 for(let j=0;j<4;j++)plank(-(j+.5)*door/4,top*.475,0,door*.247,top*.95,.078,j%2?wood:0x8b4d2c)
 for(let j of [.19,.76])plank(-door*.49,top*j,0,door*.93,.076,.105,iron)
 plank(-door*.82,top*.46,0,.112,.108,.214,0xd9a13c)
 plank(-door*.79,top*.46,0,.217,.042,.237,0xf6c064)
 root.add(panel)
 const latch={...entry,y,width:door,angle:yaw,open:true,set(on){this.open=!!on},animate(dt){
   let target=this.open?Math.PI*.5:0
   swing+=(target-swing)*(1-Math.exp(-dt*10))
   panel.rotation.y=yaw-swing
 }}
 ;(root.userData.doors??=[]).push(latch)
 const count=Math.ceil(w/.27)
 for(let i=0;i<count;i++)box((i+.5)*w/count-half,.022,0,w/count-.006,.046,d,i%2?0x995938:0xa56944)
 if(barn){
  for(const k of [-1,1]){
   box(k*(half-.46),.53,-.25,.13,1.06,1.74,oak)
   for(let i=0;i<3;i++){
    box(k*(half-.52),.246+i*.41,-.68,.638,.4,.74,0xe1a530)
    for(let n of [-1,1])box(k*(half-.52),.246+i*.41,-.68+n*.19,.65,.406,.034,oak)
   }
   box(k*(half-.56),.24,.49,.54,.36,.57,wood)
   box(k*(half-.56),.43,.49,.42,.025,.45,0x4c8187)
  }
  return
 }
 const bx=-half+.64,bz=-front+1.07,bw=Math.min(.9,w*.29),len=Math.min(d-.3,1.92)
 for(let k of [-1,1])for(let n of [-1,1])box(bx+k*bw*.4,.185,bz+n*len*.43,.075,.34,.073,oak)
 box(bx,.296,bz,bw,.145,len,oak)
 box(bx,.431,bz,bw*.976,.147,len*.977,cream)
 box(bx,.522,bz+len*.121,bw,.086,len*.69,brick)
 box(bx,.57,bz-len*.322,bw*.76,.131,.36,cream)
 box(bx,.588,bz-len*.505,bw+.03,.562,.072,wood)
 for(let i=0;i<3;i++)box(bx,.571,bz+len*(.25+.055*i),bw,.018,.042,i===1?wood:cream)
 ;(root.userData.beds??=[]).push({...transform(bx,bz),y:y+.56,angle:yaw+Math.PI})
 const tx=half-.56,tz=-front+.62
 for(let k of [-1,1])for(let n of [-1,1])box(tx+k*.288,.364,tz+n*.21,.064,.706,.068,oak)
 box(tx,.734,tz,.739,.092,.582,wood)
 box(tx,.803,tz,.32,.039,.24,cream)
 box(tx+.225,.879,tz,.093,.211,.093,0xf5b845)
 box(tx+.225,1.012,tz,.041,.088,.041,cream)
 box(tx,.447,tz+.588,.395,.079,.342,oak)
 for(let k of [-1,1])box(tx+k*.153,.248,tz+.588,.058,.46,.302,wood)
 box(tx,1.2,-front+.279,.87,.068,.22,oak)
 for(let i=0;i<5;i++)box(tx-.28+i*.104,1.361,-front+.289,.084,.233,.131,[0x628b74,0x8a3731,0xdfac52][i%3])
 box(0,.056,.022,Math.min(1.04,w*.26),.018,d*.56,0x2c807e)
}
export function floorAt(scene,x,z,y){
 const pads=scene.userData.floorPads
 if(!pads)return y
 for(let pad of pads){
  if(Math.abs(x-pad.x)>25||Math.abs(z-pad.z)>25)continue
  for(let f of pad.areas){
   let dx=x-f.x,dz=z-f.z
   if(Math.abs(dx*f.c-dz*f.s)<f.w&&Math.abs(dx*f.s+dz*f.c)<f.d)y=Math.max(y,f.y)
  }
 }
 return y
}
export function bedNear(scene,p){
 let best=1.72,result=null
 scene.traverseVisible(m=>{
  if(!m.userData.beds)return
  m.updateWorldMatrix(true,false)
  let e=m.matrixWorld.elements
  for(let b of m.userData.beds){
   let x=e[12]+e[0]*b.x+e[8]*b.z,z=e[14]+e[2]*b.x+e[10]*b.z,y=e[13]+b.y
   let d=Math.hypot(x-p.x,z-p.z)
   if(d<best&&Math.abs(y-p.y)<1.1){best=d;result={x,y,z,angle:b.angle+Math.atan2(e[8],e[0])}}
  }
 })
 return result
}
