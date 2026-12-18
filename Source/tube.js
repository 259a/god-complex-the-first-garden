import * as T from 'three'
const {sin,cos,PI}=Math
export function innerTube(root){
 const boat=new T.Group(),float=new T.Group()
 boat.name='Daybreak · pocket float';boat.visible=false
 root.add(boat);boat.add(float)
 const paint=(color,roughness=.53)=>new T.MeshStandardMaterial({color,roughness})
 const ink=paint(0x123841),gold=paint(0xffbc38),rope=paint(0xffe6b6),red=paint(0xdf4929)
 function add(geometry,material,x=0,y=0,z=0,parent=float){
  const m=new T.Mesh(geometry,material)
  m.position.set(x,y,z);parent.add(m);m.userData.noCollision=true
  m.castShadow=m.receiveShadow=true
  return m
 }
 const hull=new T.TorusGeometry(.54,.19,16,96).toNonIndexed()
 const colors=[],c=new T.Color()
 for(let i=0;i<hull.attributes.position.count;i+=3){
  const k=(i/3>>1)%96%24
  c.set(k<2||k===8?0xffc044:k<8?0xffedc1:0x0f98a3)
  for(let n=0;n<3;n++)colors.push(c.r,c.g,c.b)
 }
 hull.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const ring=add(hull,new T.MeshStandardMaterial({vertexColors:true,roughness:.27}))
 ring.rotation.x=-PI/2
 add(new T.TorusGeometry(.729,.009,6,72),ink).rotation.x=-PI/2
 add(new T.CylinderGeometry(.411,.38,.036,36),ink,0,-.033,0)
 const tube=(points,r,m,closed=false)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),closed),closed?64:12,r,6,closed),m)
 const line=[]
 for(let n=0;n<32;n++){
  let a=n*PI/16,d=.714+.038*sin(a*4)**2
  line.push([d*sin(a),.088-.077*sin(a*4)**2,d*cos(a)])
  if(n%4===0)add(new T.SphereGeometry(.036,8,6),gold,...line.at(-1))
 }
 tube(line,.013,rope,true)
 for(let k of [-1,1]){
  tube([[k*.514,.167,-.117],[k*.51,.242,-.07],[k*.51,.242,.099],[k*.514,.167,.15]],.025,ink)
 }
 const x=.405,z=-.385
 add(new T.CylinderGeometry(.067,.101,.15,12),ink,x,.21,z)
 add(new T.CylinderGeometry(.014,.025,1.46,10),rope,x,.956,z)
 add(new T.SphereGeometry(.045,12,8),gold,x,1.705,z)
 // Two-sided swallowtail with a sunburst woven into the cloth.
 const flag=new T.BufferGeometry(),verts=[],tints=[],uv=[]
 const N=28,M=16
 function vertex(i,j){
  const u=i/N,v=j/M,dx=u-.36,dy=v-.5
  const radius=Math.hypot(dx*1.5,dy)
  c.set(i===0||j===0||j===M?0xffb43b:radius<.148?0xfff3c6:radius<.24+.054*cos(8*Math.atan2(dy,dx*1.5))?0xffb430:0xe02422)
  verts.push(0,0,0);uv.push(u,v);tints.push(c.r,c.g,c.b)
 }
 for(let i=0;i<N;i++)for(let j=0;j<M;j++){
  vertex(i,j);vertex(i+1,j);vertex(i+1,j+1)
  vertex(i,j);vertex(i+1,j+1);vertex(i,j+1)
 }
 flag.setAttribute('position',new T.Float32BufferAttribute(verts,3).setUsage(T.DynamicDrawUsage))
 flag.setAttribute('color',new T.Float32BufferAttribute(tints,3))
 const cloth=add(flag,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),x,1.65,z)
 cloth.frustumCulled=false
 add(new T.CylinderGeometry(.024,.024,.085,8),red,x,1.146,z)
 const foam=new T.MeshBasicMaterial({color:0xe4ffff,transparent:true,opacity:.68,depthWrite:false})
 const ripples=new T.InstancedMesh(new T.SphereGeometry(1,7,4),foam,44),o=new T.Object3D()
 boat.add(ripples);ripples.frustumCulled=false;ripples.userData.noCollision=true
 const seat={tube:true,y:.13,z:-.061,boots:[],hands:[]}
 for(const side of [-1,1]){
  seat.boots.push(new T.Vector3(side*.159,.256,.555))
  seat.hands.push(new T.Vector3())
 }
 function draw(t,pace,turn,p,river){
  const ocean=sin(.58*p.x+.34*p.z+t*1.2)*.104+sin(p.z*.94-t*1.44+p.x*.18)*.076
  const y=(river?.level||0)-p.y+.071+(river?.level>.3?.032*sin(2.5*t):ocean*.67)
  boat.position.y=y
  const roll=.042*sin(t*2.56)+.09*Math.max(-1,Math.min(1,turn))
  float.rotation.set(.038*cos(1.84*t)+pace*.047,0,roll)
  for(let i=0;i<2;i++){
   const k=i*2-1,a=t*4.2+i*PI
   seat.hands[i].set(k*(.51+pace*(.11+.052*cos(a))),.24+pace*.128*(cos(a)-.46),.033+pace*.26*sin(a))
  }
  const pos=flag.attributes.position
  for(let i=0;i<pos.count;i++){
   const u=uv[2*i],v=uv[2*i+1],d=u*(.67-.21*(1-Math.abs(v*2-1))),wave=sin(10*d-t*(5+3*pace)+v*.67)
   pos.setXYZ(i,d*(.91-.22*pace),-.412*v+u*(.046*wave-.054+.04*pace),d*(-.36-.57*pace)+u*.089*wave)
  }
  pos.needsUpdate=true
  for(let i=0;i<44;i++){
   const age=(t*(.57+.32*pace)+i*.618)%1,k=i%2?1:-1
   const size=(.016+.034*pace)*sin(age*PI)
   o.position.set(k*(.63+age*(.29+.37*pace)+.043*sin(i*34)), -.047+.025*sin(i+t*5),.23-age*(.89+1.65*pace))
   o.scale.set(size,.013,size*1.74);o.updateMatrix();ripples.setMatrixAt(i,o.matrix)
  }
  ripples.instanceMatrix.needsUpdate=true
  return {seat,y,roll}
 }
 return {boat,draw}
}
