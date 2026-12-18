import {opening,portal} from './landmarks.js'
import {offshore} from './offshore.js'
import * as T from 'three'
import {TILE,LOOP,normalize,wrap,coords,distance} from './geography.js'
import {random,clamp} from './world.mjs'
import {outpost} from './outpost.js'
const palettes={
 forest:[0x86a851,0x6b984b,0x153f33,0x376744,0xe78d2f],
 polar:[0xecf4f7,0xbad1df,0x54737b,0xacc9c2,0xf5ffff],
 tropical:[0x88bb50,0x669c45,0x1b684b,0x39a161,0xc3c43b],
 alpine:[0x82965d,0x829971,0x1b4640,0x345d50,0x528060],
 arid:[0xc69a58,0xd6aa71,0x707842,0x849046,0xc3753f]}
export function releaseGroup(g){
 g.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();o.material?.dispose()})
 g.removeFromParent()}
export function frontier(world,geography,homeSea){
 world.userData.floorPads=new Set()
 const {height:h,climate,seed}=geography
 const tiles=new Map(),detail=new Map(),root=new T.Group(),L=TILE
 world.add(root)
 const seaMat=homeSea.material,sky=skyline(root,geography,seaMat),wind={value:0}
 function tile(i,j,close){
 let x=i*L,z=j*L,biome=climate(x+64,z+64),pal=palettes[biome]
 const mouth=geography.opening?.(i,j)
 let N=32,d=L/N,total=(N+1)**2
 let points=new Float32Array(total*3),shelf=new Float32Array(total),land=[],water=[],hi=-Infinity
 for(let k=0;k<total;k++){
 let u=k%(N+1),v=k/(N+1)|0,X=x+u*d,Z=z+v*d,Y=Math.abs(X)<108&&Math.abs(Z)<108?-40:h(X,Z)
 hi=Math.max(hi,Y);points[k*3]=X;points[k*3+1]=Y;points[k*3+2]=Z
 shelf[k]=clamp((Y+6)/6)
 if(u===N||v===N)continue
 let t=k+N+1
 if(Math.abs(X+d/2)>171||Math.abs(Z+d/2)>143)water.push(k,t,k+1,k+1,t,t+1)
 }
 let group=new T.Group();root.add(group);group.position.set(x,0,z)
 if(hi>-.65){
 let color=new T.Color(),colors=new Float32Array(total*3)
 for(let k=0;k<total;k++){
 let X=points[k*3],Y=points[k*3+1],Z=points[k*3+2]
 let slope=Math.abs((k%(N+1)===N?h(X+d,Z):points[(k+1)*3+1])-Y)+Math.abs((k>=N*(N+1)?h(X,Z+d):points[(k+N+1)*3+1])-Y)
 let zone=climate(X,Z),local=palettes[zone]
 let c=Y<1.7?0xf1cd8b:Y>63?0xe9eef0:slope>7?zone==='arid'?0x9a5f3a:0x807d71:Y>45?0x928570:Math.sin(X*.08+Z*.13)+Math.sin(Z*.18)>.4?local[1]:local[0]
 color.set(c).multiplyScalar(.93+.066*Math.sin(X*17+Z*29)).toArray(colors,k*3)
 if(k%(N+1)===N||k>=N*(N+1))continue
 if(mouth){
  const u=X+2-mouth.x,v=Z+2-mouth.z
  if(u*mouth.dx+v*mouth.dz===2&&Math.abs(u*mouth.dz-v*mouth.dx)===2)continue
 }
 let q=k+N+1
 if(Math.max(Y,points[k*3+4],points[q*3+1],points[q*3+4])>-.7)land.push(k,q,k+1,k+1,q,q+1)
 }
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(points.slice(),3));g.translate(-x,0,-z);g.setAttribute('color',new T.BufferAttribute(colors,3));g.setIndex(land);g.computeVertexNormals()
 let m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,flatShading:true}));m.userData.earth=true;m.receiveShadow=true;m.castShadow=true;group.add(m)}
 const bottom=points.slice()
 if(water.length){
 let g=new T.BufferGeometry()
 for(let k=0;k<total;k++)points[k*3+1]=0
 g.setAttribute('position',new T.BufferAttribute(points,3));g.translate(-x,0,-z);g.setAttribute('shelf',new T.BufferAttribute(shelf,1));g.setIndex(water)
 let m=new T.Mesh(g,seaMat);m.userData.sea=true;group.add(m)}
 return {x,z,biome,pal,group,hi,surface(X,Z){
 const u=(X-x)/4,v=(Z-z)/4,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=(i+33*j)*3+1
 return a+b<=1?bottom[k]*(1-a-b)+bottom[k+3]*a+bottom[k+99]*b:bottom[k+102]*(a+b-1)+bottom[k+99]*(1-a)+bottom[k+3]*(1-b)
 }}
 }
 function decorate(Ti,close){
 const {x,z,biome,pal}=Ti
 let [X,Z]=normalize(x+64,z+64)
 let seedTile=(seed^Math.imul(X,71237)^Math.imul(Z,153781))>>>0,r=random(seedTile)
 let group=new T.Group();root.add(group)
 if(close&&h(x+64,z+64)<-10&&Math.max(Math.abs(x+64),Math.abs(z+64))>200){
 let animate=offshore(group,h,x+64,z+64,seedTile)
 if(animate&&Ti.hi<.8)return {group,animate,close}}
 const mouth=opening(geography,x/L,z/L)
 if(mouth)portal(group,mouth)
 let site=null,animate=null
 if(Math.max(Math.abs(x+64),Math.abs(z+64))>210&&!mouth&&!geography.hamlet?.(x+64,z+64)&&r()<.47&&biome!=='polar'){
 for(let k=0;k<18;k++){
 let a=x+31+r()*66,b=z+31+r()*66,y=h(a,b)
 if(!geography.flow?.(a,b)&&!geography.nearby?.(a,b)&&y>2&&y<48&&[h(a+8,b),h(a-8,b),h(a,b+8),h(a,b-8)].every(q=>Math.abs(q-y)<3.7)){
 site={x:a,z:b,y};animate=outpost(group,h,a,b,seedTile,biome);site.pad=group.children.find(o=>o.userData.floorPad)?.userData.floorPad;if(site.pad)world.userData.floorPads.add(site.pad);break}
 }}
 let trees=[],broad=[],gold=[],rocks=[],grass=[],trunks=[]
 let tint=new T.Color(),obj=new T.Object3D()
 for(let k=0;k<340;k++){
 let X=x+r()*L,Z=z+r()*L,Y=Ti.surface(X,Z)
 const bank=geography.flow?.(X,Z)
 if(bank){
  const setback=Math.abs(bank.offset)-bank.width
  if(Y>=bank.level+.15&&setback>1.2&&Y-bank.level<22){
   if(setback>8&&k%3===0){
    const s=.62+.76*r()
    trees.push([X,Y-.12,Z,s,s,s,Y>64?0xcfe4ee:0xeaffec])
    if(close)trunks.push([X,Y+.82*s,Z,.2*s,2.3*s,.2*s,0x694527])
   }else if(close&&k%4===0){
    const s=.16+.37*r()
    rocks.push([X,Y-.11,Z,s*1.39,s*.8,s,Y>65?0x899093:0x817565])
   }
  }
  continue
 }
 if(geography.hamlet?.(X,Z)||mouth&&Math.hypot(X-mouth.x,Z-mouth.z)<8||geography.zone?.(X,Z)||Math.max(Math.abs(X),Math.abs(Z))<157||Y<.8||site&&Math.hypot(X-site.x,Z-site.z)<22)continue
 let scale=.55+r()**2*1.55
 if(k%6===0||Y>57||biome==='polar'||biome==='arid'&&r()<.77){
 if(r()<.52&&close)rocks.push([X,Y-.45*scale,Z,1.1*scale,scale*1.4,scale,Y>58?0xf8ffff:biome==='arid'?0xac6646:0x837e70])
 }else if(Math.sin(X*.059)+Math.sin(Z*.12)+r()>.29){

 if(close)trunks.push([X,Y+.89*scale,Z,.202*scale,2.36*scale,.202*scale,0x694527])
 const code=(Math.imul(k+1,0x9e3779b1)^seedTile)>>>0
 const broadleaf=biome==='tropical'||biome==='arid'||biome==='forest'&&code%5<2
 const list=broadleaf?(close&&biome==='forest'&&code%17===1?gold:broad):trees
 const q=.85+.29*(code%13)/12
 list.push([X,Y,Z,scale*q,scale,scale*q,[0xffedc0,0xe1fcda,0xd7f1fa,0xe9fce0][code%4]])
 }else if(close)grass.push([X,Y+.18,Z,.41,1.18,.4,k%5?pal[3]:0xf6ce73])
 }
 // Rounded cobbles and reed beds follow the wet margin. Above the tree line
 // the sheltered banks have scree rather than dense meadow grass.
 if(close&&geography.waters?.(x+64,z+64,96).length){
  const pick=random(seedTile^0x691f)
  for(let k=0;k<1200;k++){
   const X=x+.5+pick()*127,Z=z+.5+pick()*127,bank=geography.flow(X,Z)
   if(!bank||bank.level<1)continue
   const margin=Math.abs(bank.offset)-bank.width
   if(margin<-.85||margin>2.5)continue
   const Y=Ti.surface(X,Z),pool=bank.level-Y
   if(pool>.42||pool< -1.7)continue
   if(bank.level<61&&bank.fall<.2&&Math.sin(X*.61+Z*.23)>.1){
    for(let i=0;i<6;i++){
     const length=.47+.51*pick()
     grass.push([X+pick()*.4-.2,Y+.28*length,Z+pick()*.4-.2,.05,length,.086,i%2?0xb2a848:0x708536])
    }
   }else{
    const s=.07+.29*pick()
    rocks.push([X,Y,Z,s*1.2,s*.77,s,[0x576068,0x706356,0x9a9384,0x565354][k%4]])
   }
  }
 }
 function batch(lines,g,canopy=false){
 if(!lines.length){g.dispose();return}
 let mat=new T.MeshStandardMaterial({flatShading:true,vertexColors:canopy})
 if(close&&canopy)mat.onBeforeCompile=shader=>{
 shader.uniforms.breeze=wind
 shader.vertexShader='uniform float breeze;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat w=sin(instanceMatrix[3].x*.17+instanceMatrix[3].z*.11+breeze*1.23); transformed.x+=.0055*position.y*position.y*w;')
 }
 let m=new T.InstancedMesh(g,mat,lines.length)
 m.userData.noCollision=lines===grass||canopy
 m.position.set(x,0,z);lines.forEach(([X,y,Z,w,b,d,c],k)=>{obj.position.set(X-x,y,Z-z);obj.scale.set(w,b,d);obj.rotation.y=r()*6.28;obj.updateMatrix();m.setMatrixAt(k,obj.matrix);m.setColorAt(k,tint.set(c))})
 m.receiveShadow=m.castShadow=close;group.add(m)}
 if(trunks.length)batch(trunks,new T.CylinderGeometry(.57,1,1,7))
 if(rocks.length)batch(rocks,new T.DodecahedronGeometry(1))
 if(trees.length)batch(trees,treeShape('spruce',close),true)
 if(broad.length)batch(broad,treeShape(biome==='tropical'?'palm':'oak',close),true)
 if(gold.length)batch(gold,treeShape('amber',close),true)
 if(grass.length)batch(grass,new T.ConeGeometry(1,1,4))
 return {group,animate,site,close,mouth}
 }
 function unload(v){v.group.traverse(m=>{if(m.userData.sea)m.material=null});releaseGroup(v.group)}
 let lastI,lastJ,lastRadius,queue=[]
 function update(x,z,zoom,t,hour){
 let i=Math.floor(x/L),j=Math.floor(z/L),radius=3
 wind.value=t
 if(i!==lastI||j!==lastJ||radius!==lastRadius){
 let all=!Number.isFinite(lastI)||Math.abs(lastI-i)>2||Math.abs(lastJ-j)>2
 lastI=i;lastJ=j;lastRadius=radius
 sky.update(i*L+64,j*L+64)
 queue=[]
 let keep=new Set(),near=new Set()
 for(let u=-radius;u<=radius;u++)for(let v=-radius;v<=radius;v++){
 let k=(i+u)+','+(j+v),d=Math.max(Math.abs(u),Math.abs(v))
 if(d>radius)continue
 keep.add(k);near.add(k)
 if(!tiles.has(k)||!detail.has(k)||detail.get(k).close!==(d<=1))queue.push({k,i:i+u,j:j+v,d})
 }
 for(let [k,o] of tiles)if(!keep.has(k)){unload(o);tiles.delete(k)}
 for(let [k,o] of detail)if(!near.has(k)){if(o.site?.pad)world.userData.floorPads.delete(o.site.pad);releaseGroup(o.group);detail.delete(k)}
 queue.sort((a,b)=>a.d-b.d)
 if(all)while(queue.length&&queue[0].d<=2)load()
 }
 function load(){let q=queue.shift(),k=q.k
 let item=tiles.get(k)
 if(!item){item=tile(q.i,q.j);tiles.set(k,item)}
 if(detail.has(k)){let o=detail.get(k);if(o.site?.pad)world.userData.floorPads.delete(o.site.pad);releaseGroup(o.group)}
 detail.set(k,decorate(item,q.d<=1))}
 for(let k=0;k<4&&queue.length;k++)load()
 sky.structures(x,z)
 for(let o of detail.values())if(typeof o.animate==='function')o.animate(t,hour)
 }
 return {update,root,dispose(){world.userData.floorPads.clear();for(let o of tiles.values())unload(o);root.traverse(m=>{if(m.userData.sea)m.material=null});releaseGroup(root)},entrance(p){for(let {mouth:q} of detail.values())if(q&&Math.abs(q.y-p.y)<2.9&&Math.hypot(p.x-q.x,p.z-q.z)<4.3&&(p.x-q.x)*q.dx+(p.z-q.z)*q.dz<.15)return q},get sites(){return [...detail.values()].map(o=>o.site).filter(Boolean)},get count(){return tiles.size}}
}

// A camera-centred, stitched terrain clipmap outside the seven full-detail
// tiles. Its topology never changes. The innermost edges match each 4 m
// sample of the near tiles, and shared boundaries fan into coarser cells.
function skyline(parent,geo,sea){
 const node=new T.Group();node.name='Distant horizon';parent.add(node)
 const points=[],index=[],lookup=new Map(),samples=new Map()
 function point(x,z){
  const key=x*8193+z
  if(lookup.has(key))return lookup.get(key)
  let n=points.length/3;lookup.set(key,n);points.push(x,0,z);return n
 }
 function band(inner,outer,d,edge){
  for(let x=-outer;x<outer;x+=d)for(let z=-outer;z<outer;z+=d){
   if(x>=-inner&&x<inner&&z>=-inner&&z<inner)continue
   const a=point(x,z),b=point(x,z+d),c=point(x+d,z+d),e=point(x+d,z)
   // Split just the edge adjoining the finer level. No hanging T-junctions.
   if(x===inner&&z>=-inner&&z<inner){
    for(let t=0;t<d;t+=edge)index.push(point(x,z+t),point(x,z+t+edge),e)
   }else if(z===inner&&x>=-inner&&x<inner){
    for(let t=0;t<d;t+=edge)index.push(point(x+t,z),b,point(x+t+edge,z))
   }else index.push(a,b,e)
   if(x+d===-inner&&z>=-inner&&z<inner){
    for(let t=0;t<d;t+=edge)index.push(b,point(x+d,z+t+edge),point(x+d,z+t))
   }else if(z+d===-inner&&x>=-inner&&x<inner){
    for(let t=0;t<d;t+=edge)index.push(point(x+t,z+d),point(x+t+edge,z+d),e)
   }else index.push(b,c,e)
  }
 }
 band(448,768,16,4);band(768,1280,32,16);band(1280,1920,64,32)
 const p=new T.Float32BufferAttribute(points,3),cols=new T.Float32BufferAttribute(new Float32Array(points.length),3)
 const bathy=new T.Float32BufferAttribute(new Float32Array(p.count),1)
 function make(pos,material){
  const g=new T.BufferGeometry().setAttribute('position',pos)
  g.setIndex(index);g.boundingSphere=new T.Sphere(new T.Vector3(),2740)
  const mesh=new T.Mesh(g,material);mesh.userData.noCollision=true;node.add(mesh);return mesh
 }
 const rock=make(p,new T.MeshLambertMaterial({vertexColors:true,flatShading:true}))
 rock.geometry.setAttribute('color',cols)
 const water=make(p.clone(),sea);water.geometry.setAttribute('shelf',bathy);water.userData.sea=true
 function shapes(g,cap){
   const m=new T.InstancedMesh(g,new T.MeshLambertMaterial({flatShading:true}),cap)
   m.userData.noCollision=true;m.count=0;m.boundingSphere=new T.Sphere(new T.Vector3(),2050)
   m.instanceMatrix.setUsage(T.DynamicDrawUsage);node.add(m);return m
 }
 const canopies=shapes(new T.ConeGeometry(1,1,4),11000)
 const walls=shapes(new T.BoxGeometry(),2600),roofs=shapes(new T.ConeGeometry(.735,1,4).rotateY(Math.PI/4),2600)
 const o=new T.Object3D(),tint=new T.Color(),citySet=new Set()
 function instance(m,x,y,z,w,b,d,c,yaw=0){
  if(m.count>=m.instanceMatrix.count)return
  o.position.set(x,y,z);o.rotation.y=yaw;o.scale.set(w,b,d);o.updateMatrix()
  m.setMatrixAt(m.count,o.matrix);m.setColorAt(m.count++,tint.set(c))
 }
 const spots=new Map(),climates=new Map()
 let epoch=0
 function update(cx,cz){
  epoch++;node.position.set(cx,0,cz)
  canopies.count=0;citySet.clear()
  let land=false,wet=false
  for(let k=0;k<p.count;k++){
    const x=p.getX(k),z=p.getZ(k),X=x+cx,Z=z+cz
    const id=X*8388608+Z
    let entry=samples.get(id)
    if(!entry){
      const y=Math.abs(X)<108&&Math.abs(Z)<108?-40:geo.height(X,Z)
      const region=Math.floor(X/256)*65536+Math.floor(Z/256)
      if(!climates.has(region))climates.set(region,geo.climate(X,Z))
      const biome=climates.get(region),pal=palettes[biome]
      const grove=Math.sin(X*.059)+Math.sin(Z*.12)+.46*Math.sin(.21*X-.17*Z)>.24
      const rgb=y<1.7?0xf1cd8b:y>63?0xe9eef0:y>44?0x928570:grove?pal[1]:pal[0]
      const leaf=y>1.9&&y<53&&grove&&biome!=='polar'&&biome!=='arid'&&!geo.zone?.(X,Z)&&!geo.flow?.(X,Z)?pal[2]:0
      entry={y,rgb,leaf,hash:(Math.imul(X,27077)^Math.imul(Z,1034657)^geo.seed)>>>0}
      samples.set(id,entry)
    }
    entry.used=epoch
    let {y,rgb,leaf,hash}=entry
    land=land||y>-.8;wet=wet||y<2
    p.setY(k,y);bathy.setX(k,clamp((y+6)/6))
    tint.set(rgb).multiplyScalar(.88+(hash%201)*.00087);tint.toArray(cols.array,k*3)
    if(leaf&&Math.abs(x)<1344&&Math.abs(z)<1344){
     const size=1.1+(hash%107)*.011
     instance(canopies,x,y+size*.83,z,size*1.48,3.78*size,size*1.65,leaf,hash%7)
     if(hash%3===2)instance(canopies,x+3.1,y+size*.61,z-2.4,size*1.36,3.1*size,size*1.27,palettes.forest[3])
    }
  }
  for(const [key,item] of samples)if(item.used!==epoch)samples.delete(key)
  if(climates.size>400)climates.clear()
  rock.visible=land;water.visible=wet
  if(land){p.needsUpdate=cols.needsUpdate=true;rock.geometry.computeVertexNormals()}
  if(wet)bathy.needsUpdate=true
  canopies.instanceMatrix.needsUpdate=true
  if(canopies.instanceColor)canopies.instanceColor.needsUpdate=true
  // A compact silhouette retains the skyline of towns outside actor range.
  if(geo.nearby)for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
   const list=geo.nearby(cx+i*512,cz+j*512)
   if(list)for(let c of list)if(Math.hypot(c.x-cx,c.z-cz)<1650)citySet.add(c)
  }
  spots.clear()
  // Match the deterministic outpost seed used by frontier.decorate.
  for(let i=-9;i<=9;i++)for(let j=-9;j<=9;j++){
   if(Math.max(Math.abs(i),Math.abs(j))<=3)continue
   let a=cx+i*128,b=cz+j*128
   if(Math.max(Math.abs(a),Math.abs(b))<211)continue
   const [X,Z]=normalize(a,b),s=(geo.seed^Math.imul(X,71237)^Math.imul(Z,153781))>>>0
   const r=random(s)
   if(geo.hamlet?.(a,b)||opening(geo,Math.floor(a/128),Math.floor(b/128))||r()>=.47||geo.climate(a,b)==='polar'||geo.height(a,b)<-10)continue
   for(let t=0;t<18;t++){
    const x=a-33+66*r(),z=b-33+66*r(),y=geo.height(x,z)
    if(!geo.flow?.(x,z)&&!geo.nearby?.(x,z)&&y>2&&y<48&&[geo.height(x+8,z),geo.height(x-8,z),geo.height(x,z+8),geo.height(x,z-8)].every(v=>Math.abs(v-y)<3.7)){
     spots.set(s,{x,z,y,seed:s});break
    }
   }
  }
  lastX=lastZ=Infinity
 }
 let lastX=Infinity,lastZ=Infinity
 function structures(x,z){
  if(Math.abs(x-lastX)+Math.abs(z-lastZ)<10)return
  lastX=x;lastZ=z
  walls.count=roofs.count=0
  function silhouette(c,count,y,spread){
   const r=random(c.seed),offset=r()*6.28
   for(let i=0;i<count;i++){
     let a=offset+2*Math.PI*i/count,d=spread*(.63+.37*r())
     const u=c.x-node.position.x+Math.sin(a)*d,v=c.z-node.position.z+Math.cos(a)*d
     const w=4.2+1.4*r(),b=i?3+2.8*r():9
     instance(walls,u,y+b*.5-1.35,v,w,b+2.7,w,i%3?0xdfb690:0xf5ddad,a)
     instance(roofs,u,y+b+.81,v,w+.4,2.11,w+.4,i%4?0xaf4d39:0x375c71,a)
   }
  }
  for(const c of citySet)if(Math.hypot(c.x-x,c.z-z)>376)silhouette(c,c.pop>=1500?28:13,3.2,c.pop>=1500?39:27)
  for(const c of spots.values())silhouette(c,8,c.y,16)
  for(const m of [walls,roofs]){
   m.instanceMatrix.needsUpdate=true
   if(m.instanceColor)m.instanceColor.needsUpdate=true
  }
 }
 return {update,structures}
}
// Bake branching trees once per tile and species. Per-tree matrices vary
// height, canopy spread, orientation and tint without extra draw calls.
function treeShape(kind,close){
 const vertices=[],colors=[],indices=[],o=new T.Object3D(),tint=new T.Color(),p=new T.Vector3()
 function add(g,x,y,z,w,b,d,c,roll=0,yaw=0,pitch=0){
  o.position.set(x,y,z);o.rotation.set(pitch,yaw,roll,'YXZ');o.scale.set(w,b,d);o.updateMatrix()
  const idx=vertices.length/3,attr=g.attributes.position
  tint.set(c)
  for(let i=0;i<attr.count;i++){
   p.fromBufferAttribute(attr,i).applyMatrix4(o.matrix)
   vertices.push(p.x,p.y,p.z);colors.push(tint.r,tint.g,tint.b)
  }
  for(let i=0;i<(g.index?.count||attr.count);i++)indices.push(idx+(g.index?g.index.getX(i):i))
  g.dispose()
 }
 const spruce=kind==='spruce',palm=kind==='palm',oak=kind==='oak'
 if(!close){
  if(spruce)add(new T.ConeGeometry(1,1,5),0,2.5,0,1.42,5.32,1.42,0x246451)
  else add(new T.IcosahedronGeometry(1),0,2.79,0,1.59,1.54,1.57,palm?0x28815c:0x52833e)
  if(!spruce)add(new T.CylinderGeometry(.11,.198,2.9,4,1,true),0,1.18,0,1,1,1,0x623f2c)
 }else if(spruce){
  for(let l=0;l<3;l++){
   const radius=1.422-l*.358
   add(new T.ConeGeometry(1,1,7),0,1.96+l*1.029,0,radius,2.36-l*.048,radius,[0x154534,0x246451,0x317752][l],0,l*1.51)
  }
  for(let k=0;k<5;k++){
   const a=k*2.398
   add(new T.CylinderGeometry(.029,.076,1.17,3,1,true),Math.cos(a)*.49,.991+k*.148,-Math.sin(a)*.49,1,1,1,0x684933,-1.12,a)
   add(new T.ConeGeometry(1,1,4),Math.cos(a)*1.02,1.181+k*.15,-Math.sin(a)*1.02,.502,.97,.68,0x24543a,.22,a)
  }
 }else if(palm){
  add(new T.CylinderGeometry(.118,.139,1.53,6),0,2.52,0,1,1,1,0x836039)
  for(let k=0;k<9;k++){
   let a=k*2.398,h=k%3*.139
   add(new T.OctahedronGeometry(1),Math.cos(a)*.774,3.31+h,-Math.sin(a)*.774,1.12,.161,.401,k%2?0x26835c:0x4a9b41,.27-h,a)
   add(new T.OctahedronGeometry(1),Math.cos(a)*1.68,3.207+h,-Math.sin(a)*1.68,.69,.098,.337,k%2?0x278b61:0x5b9a3a,-.64,a)
  }
 }else{
  for(let j=0;j<4;j++){
   const a=j*2.398,dx=Math.cos(a),dz=-Math.sin(a),l=j*.24
   add(new T.CylinderGeometry(.055,.128,1.62,5,1,true),dx*.538,1.62+l,dz*.538,1,1,1,0x67442c,-.762,a)
   add(new T.IcosahedronGeometry(1),dx*1.061,2.393+l,dz*1.061,1.02,.894,1.039,(oak?[0x48742d,0x5e8635,0x759d39,0x86a943]:[0xbd5d18,0xda8028,0xe89c32,0xb76926])[j],.2,a)
  }
  add(new T.IcosahedronGeometry(1),0,3.515,0,1.322,1.136,1.337,oak?0x79a53d:0xec9f2e)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();return g
}
