import * as T from 'three'

// Baked solid and lit batches, independent of the canvas, so landmarks work offline.
const snow=0xf6fbff,ice=0xb3cddd,ink=0x233647,red=0xad3432,scarlet=0xff5039,brass=0xffb959,
 cedar=0x713d2d,honey=0xc7854c,sage=0x34716a,steel=0x617787,cream=0xffebc1
const cube=new T.BoxGeometry(),rod=new T.CylinderGeometry(.5,.5,1,10),cap=new T.ConeGeometry(.5,1,8),
 rock=new T.DodecahedronGeometry(.5),fir=new T.ConeGeometry(.5,1,7)
function kit(name){
 const root=new T.Group(),parts=[[],[]],o=new T.Object3D()
 root.name=name
 function add(g,x,y,z,w,h,d,c,r=0,p=0,a=0,lit=false){
  o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(p,a,r,'YXZ');o.updateMatrix()
  parts[+lit].push([g,o.matrix.clone(),c])
 }
 const shape=g=>(...args)=>add(g,...args)
 function finish(){
  for(const [i,list] of parts.entries()){
   if(!list.length)continue
   const positions=[],colors=[],normals=[],idx=[],v=new T.Vector3(),n=new T.Matrix3(),col=new T.Color()
   for(const [g,m,c] of list){
    const start=positions.length/3
    col.set(c);n.getNormalMatrix(m)
    for(let j=0;j<g.attributes.position.count;j++){
     v.fromBufferAttribute(g.attributes.position,j).applyMatrix4(m);positions.push(v.x,v.y,v.z)
     v.fromBufferAttribute(g.attributes.normal,j).applyNormalMatrix(n);normals.push(v.x,v.y,v.z)
     colors.push(col.r,col.g,col.b)
    }
    const ids=g.index?.array
    for(let j=0;j<(ids?.length??g.attributes.position.count);j++)idx.push(start+(ids?ids[j]:j))
   }
   const geo=new T.BufferGeometry()
   for(const [key,data] of [['position',positions],['normal',normals],['color',colors]])geo.setAttribute(key,new T.Float32BufferAttribute(data,3))
   geo.setIndex(idx)
   const mesh=new T.Mesh(geo,i?new T.MeshBasicMaterial({vertexColors:true}):new T.MeshStandardMaterial({flatShading:true,vertexColors:true,roughness:.87}))
   mesh.castShadow=mesh.receiveShadow=!i
   root.add(mesh)
  }
  return root
 }
 return {b:shape(cube),round:shape(rod),stone:shape(rock),cone:shape(cap),needles:shape(fir),
  glow:(x,y,z,w,h,d,c)=>add(cube,x,y,z,w,h,d,c,0,0,0,true),finish}
}
const pines=[]
export function pine(index=0){
 const v=Math.abs(index|0)%12
 if(pines[v])return pines[v].clone()
 const {round,needles,finish}=kit('Snow fir '+v),h=4+v*.35,w=h*(.39+.03*(v%3))
 round(0,h*.3,0,.07*h,.6*h,.07*h,cedar)
 for(let j=0;j<5;j++){
  const width=w*(1-j*.157),top=h*(.49+j*.1275),height=h*.36,angle=j*1.52+v
  needles(0,top-height*.5,0,width,height,width,j%2?0x235152:0x174446,0,0,angle)
  needles(0,top-height*.385,0,width*.87,height*.77,width*.87,j<2?ice:snow,0,0,angle)
 }
 pines[v]=finish()
 return pines[v].clone()
}
const font={A:'25755',C:'34443',D:'65556',E:'74647',F:'74644',G:'34553',I:'72227',L:'44447',M:'57755',N:'57775',O:'25552',R:'65655',S:'74317',T:'72222',U:'55557',W:'55775',K:'55655',P:'65644'}
export function building(kind){
 const {b,round,stone,cone,glow,finish}=kit(kind)
 const lodge=kind==='lodge',mill=kind==='mill',gas=kind==='station',radio=kind==='radio',shop=kind==='market',clinic=kind==='clinic'
 const wall=lodge?cedar:mill?red:gas?cream:radio?steel:shop?sage:ice
 const trim=mill||lodge?honey:clinic||gas?red:cream
 const h=lodge?4.35:mill?4:clinic?4.8:gas?3.25:3.7
 const x=mill||radio?-1:0,w=mill||radio?6.2:8.35,z=gas?0:lodge?1.65:2.02
 const depth=z+2.64,mid=z-depth/2
 function sign(word,X,Y,Z,col,bg,scale=.11){
  const width=(word.length*4+2)*scale
  b(X,Y,Z,width+.13,scale*8+.13,.17,ink)
  b(X,Y,Z+.06,width,scale*8,.12,bg)
  b(X,Y+scale*4+.075,Z,width+.18,.095,.24,snow)
  for(let k=0;k<word.length;k++)for(let j=0;j<5;j++)for(let i=0;i<3;i++){
   if((+font[word[k]][j])&(4>>i))glow(X+scale*(4*k+i-2*word.length+1),Y+scale*(2-j),Z+.13,scale*.94,scale*.94,.035,col)
  }
 }
 function window(X,Y,Z,W,H,dark=false){
  b(X,Y,Z,W+.19,H+.19,.16,trim)
  if(dark)b(X,Y,Z+.09,W,H,.05,ink)
  else glow(X,Y,Z+.09,W,H,.05,clinic?0xc7ffff:0xffba60)
  b(X,Y,Z+.144,W,.062,.05,ink);b(X,Y,Z+.144,.06,H,.05,ink)
  b(X,Y-H/2-.08,Z+.1,W+.27,.095,.35,snow)
  if(dark)for(const k of [-1,1])b(X,Y+k*.22,Z+.21,W+.26,.18,.07,cedar,k*.18)
 }
 b(x,h/2,mid,w,h,depth,wall)
 b(x,.21,mid,w+.12,.42,depth+.12,steel)
 for(let i=1;i<Math.floor(h/.31);i++)b(x,i*.31,mid,w+.04,.037,depth+.04,lodge?0x502e26:wall)
 for(const k of [-1,1]){
  const side=x+k*w/2
  for(const j of [-1,1])b(side,h/2,mid+j*depth/2,.18,h,.19,trim)
  for(let i=0;i<2;i++){
   const a=mid+(i-.5)*depth*.46
   b(side,1.74,a,.12,1.42,.96,ink)
   if(i===0)glow(side+k*.065,1.74,a,.06,1.23,.81,brass)
   b(side+k*.11,1.76,a,.07,.073,.94,trim)
   b(side+k*.11,1.02,a,.21,.11,1.09,snow)
  }
  window(x+k*w*.306,1.65,z,w*.204,1.26,k===1&&!gas)
  if(clinic||lodge)window(x+k*w*.306,h-.93,z,w*.18,.9,k<0)
 }
 b(x,1.2,z,1.48,2.4,.29,ink);b(x,1.16,z+.15,1.2,2.26,.1,lodge?red:sage)
 glow(x,1.73,z+.21,.87,.67,.04,brass);b(x,1.74,z+.26,.058,.74,.04,ink)
 b(x+.41,1,z+.27,.093,.24,.12,brass)
 for(let i=0;i<2;i++)b(x,.063+i*.12,z+.43-i*.15,2.1-i*.22,.13,.78-i*.21,i?snow:steel)
 if(lodge||mill){
  const rise=lodge?1.91:1.43,slope=Math.atan2(rise,w/2)
  for(let j=0;j<18;j++)b(x,h+rise*(j+.5)/18,mid,w*(1-j/18),rise/18+.01,depth,wall)
  for(const k of [-1,1]){
   const len=Math.hypot(w/2,rise)+.49
   b(x+k*w*.25,h+rise/2,mid,len,.24,depth+.54,ink,-k*slope)
   b(x+k*w*.25,h+rise/2+.18,mid,len,.22,depth+.57,snow,-k*slope)
   b(x+k*w*.25,h+rise/2, z+.3,len,.17,.15,trim,-k*slope)
  }
  window(x,h+.44,z,1.08,.65)
  b(x-1.57,h+1.33,-1,.72,3,.76,cedar)
  b(x-1.57,h+2.87,-1,.92,.21,.96,ink)
  b(x-1.57,h+3,-1,.94,.11,.98,snow)
 }else{
  b(x,h,mid,w+.45,.35,depth+.47,trim)
  b(x,h+.26,mid,w+.47,.2,depth+.49,snow)
  b(x-2,h+.68,-1.5,1.7,.74,1.09,steel)
  for(let j=0;j<5;j++)b(x-2,h+.47+.096*j,-.935,1.53,.043,.065,ink)
  b(x-2,h+1.09,-1.5,1.73,.12,1.16,snow)
 }
 if(lodge){
  for(const i of [-3.7,-1.65,1.65,3.7])b(i,1.34,2.72,.21,2.68,.22,honey)
  for(const k of [-1,1])for(const j of [0,1])b(k*2.67,.49+j*.42,2.73,2.07,.13,.15,honey)
  b(0,2.72,2.27,8.48,.19,1.4,ink,0,.13)
  b(0,2.88,2.27,8.49,.14,1.4,snow,0,.13)
  sign('LODGE',0,3.23,2.86,cream,cedar)
 }
 if(clinic){
  sign('CLINIC',0,4.61,2.33,cream,red)
  for(const j of [0,1])glow(0,3.25,2.29,j?.33:1.22,j?1.22:.33,.14,scarlet)
  for(const k of [-1,1])b(k*1.38,.55,2.72,.16,1.1,.16,red)
 }
 if(shop){
  for(let j=-7;j<=7;j++){
   const c=j%2?red:cream
   b(j*.54,2.72,2.45,.54,.13,1.08,c,0,.3)
   b(j*.54,2.44,2.94,.54,.22,.1,c)
  }
  sign('MARKET',0,3.63,2.32,brass,ink,.14)
 }
 if(gas){
  for(const k of [-1,1]){
   const a=k*2.63
   b(a,1.47,1.43,.22,2.94,.22,red)
   b(a,.65,2.18,.83,1.3,.62,red)
   b(a,1.33,2.18,.89,.72,.66,cream)
   glow(a,1.38,2.52,.57,.29,.035,0x60e9cc)
   for(const j of [-1,1])b(a+.62+j*.12,.98,2.26,.075,.83,.08,ink,.13*j)
   b(a,1.74,2.18,.93,.13,.71,snow)
   glow(a,2.83,1.93,1.55,.09,.28,cream)
  }
  b(0,3.07,1.51,8.71,.33,2.91,red)
  b(0,3.33,1.51,8.76,.2,2.93,snow)
  sign('FUEL',0,3.55,2.9,cream,red,.15)
 }
 if(mill){
  round(3.26,2.47,-1.14,2.34,4.94,2.34,steel)
  for(let i=0;i<9;i++)round(3.26,.47+i*.53,-1.14,2.39,.059,2.39,ink)
  cone(3.26,5.37,-1.14,2.48,1,2.48,snow)
  for(let i=0;i<3;i++)for(let j=0;j<3-i;j++){
   const a=2.67+j*.58+i*.29
   round(a,.35+i*.51,1.55,.58,2.45,.58,cedar,0,Math.PI/2)
   round(a,.35+i*.51,2.79,.48,.05,.48,honey,0,Math.PI/2)
  }
  sign('MILL',x,3.14,2.25,cream,ink)
 }
 if(radio){
  for(const i of [-1,1])for(const j of [-1,1]){
   b(3+i*.64,4,j*.64, .128,8.07,.13,red,i*.083,-j*.083)
   for(let k=0;k<5;k++){
    const w=1.94-k*.274
    b(3,k*1.5,j*w*.5,w,.092,.1,cream)
    b(3,.75+k*1.5,j*(w-.14)*.5,.065,Math.hypot(1.5,w-.14),.08,steel,i*Math.atan((w-.14)/1.5),-j*.09)
   }
  }
  round(3,8.95,0,.089,2.63,.089,ink)
  glow(3,10.3,0,.23,.32,.23,scarlet)
  for(let j=0;j<4;j++)b(3,8.35+j*.45,0,2.1-j*.28,.05,.08,cream)
  sign('RADIO',x,3.23,2.34,brass,ink)
 }
 for(let j=0;j<9;j++){
  const a=x+Math.sin(j*19.41)*w*.46
  if(Math.abs(a-x)>1.2)stone(a,.038,z+.23,1.1,.66,.84,snow,.12)
 }
 return finish()
}
