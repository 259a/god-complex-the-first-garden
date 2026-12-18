import * as T from 'three'
import {random} from './world.mjs'

const ink=0x203040,metal=0x536476,glass=0x28405a,snow=0xeef7ff,drift=0xc9dfed
const facades=[0x99534c,0x3a5363,0x5b7067,0xb38a68,0x645560,0x657b95,0xa1614e,0x426461]
const signal=[0xff735d,0x7befff,0xffd977,0xc2f68b,0xffa287,0xf7b3ff]
const letters={A:'25755',B:'65656',C:'34443',D:'65556',E:'74647',F:'74644',G:'34453',H:'55755',I:'72227',L:'44447',M:'57755',N:'57775',O:'25552',P:'65644',R:'65655',S:'74317',T:'72222',U:'55557',W:'55775',K:'55655',Y:'55222',X:'55255'}
const signs=['DINER','HOTEL','BANK','CAFE','FOOD','OPEN','RENT','FILM','DRUGS','TAXI','BAR','POST','DELI','CLUB','AUTO']

// Each block has one batch of solid parts, one for illuminated glass, and
// a replacement foundation when the building falls on the camera ray.
export function cityBlocks(scene,blocks){
 const box=new T.BoxGeometry(),lit=new T.MeshBasicMaterial(),solid=new T.MeshStandardMaterial({roughness:.86})
 const color=new T.Color(),o=new T.Object3D(),city=new T.Group()
 city.name='Coldwater streets';scene.add(city)
 const models=blocks.map(({x,z,w,d,h,id},index)=>{
  const seed=((x*10000+z*79+index*1231)|0)^902338
  const rng=random(seed),pick=a=>a[Math.floor(rng()*a.length)]
  const face=pick(facades),neon=pick(signal),office=rng()<.34,balcony=!office&&rng()<.48
  const dark=rng()<.25,accent=pick([0x934e43,0x2e7269,0x435e72,0x9f373a,0xa88343])
  const group=new T.Group(),cut=new T.Group(),batches=[[],[],[]]
  group.name='Parcel '+(id??index);group.position.set(x,0,z);cut.position.copy(group.position)
  const b=(u,y,v,W,H,D,c,batch=0,rz=0,rx=0)=>{
   o.scale.set(W,H,D);o.position.set(u,y,v);o.rotation.set(rx,0,rz);o.updateMatrix()
   batches[batch].push([o.matrix.clone(),c])
  }
  const A=w/2,B=d/2,F=B-.47,Y=h-.36
  b(0,.16,0,w,.32,d,metal,2)
  b(0,.31,0,w-.42,.08,d-.42,ink,2)
  for(const k of [-1,1]){
   b(k*(A-.15),.38,0,.24,.12,d,drift,2)
   b(0,.38,k*(B-.15),w,.12,.24,drift,2)
  }
  b(0,.4,B-.19,1.76,.15,.26,accent,2)
  b(0,Y*.5,-.09,w-.48,Y,d-.76,face)
  b(0,.34,-.09,w-.24,.68,d-.55,ink)
  b(0,1.65,F+.025,w-.71,2.87,.14,ink)
  // Divided storefront, doors, striped awning and an individually lit marquee.
  const panes=Math.max(5,2*Math.floor((w-1)/3.4)+1),step=(w-.96)/panes
  for(let j=0;j<panes;j++){
   const u=(j-(panes-1)/2)*step,door=j===(panes-1)/2
   if(door){
    b(0,1.28,F+.115,step-.14,2.54,.08,accent)
    b(0,1.46,F+.18,step-.35,1.91,.07,ink)
    b(.3,1.16,F+.25,.06,.38,.05,snow)
    b(0,.066,F+.23,step+.2,.135,.46,drift)
   }else{
    const on=!dark&&rng()<.38
    b(u,1.5,F+.12,step-.15,1.95,.06,on?0xffb566:glass,+on)
    if(rng()<.26){
     for(const k of [-1,1])b(u,1.46+.29*k,F+.23,step,.18,.087,0x876348,0,k*.26)
    }else b(u,2.01,F+.18,step-.04,.059,.063,metal)
   }
  }
  b(0,2.8,F+.19,w-.51,.27,.54,accent)
  b(0,2.98,F+.19,w-.53,.11,.54,snow)
  if(!office)for(let j=0;j<Math.floor(w);j++)b((j+.5-Math.floor(w)/2)*(w-.55)/Math.floor(w),2.73,F+.46,(w-.55)/Math.floor(w),.18,.03,j%2?accent:drift)
  const word=pick(signs),pitch=.137
  b(0,3.49,F+.12,(word.length*4+2)*pitch,.93,.23,ink)
  b(0,4,F+.12,(word.length*4+2)*pitch,.1,.25,snow)
  for(let j=0;j<word.length;j++)for(let v=0;v<5;v++){
   const mask=+letters[word[j]][v]
   for(let u=0;u<3;u++)if(mask&(4>>u))
    b((4*j+u-word.length*2+1)*pitch,3.48+(2-v)*pitch,F+.26,pitch*.92,pitch*.91,.046,neon,1)
  }
  const levels=Math.max(1,Math.floor((Y-3.7)/2.56)),rise=(Y-3.84)/levels
  const n=Math.max(3,Math.floor((w-.7)/2.08)),stride=(w-.73)/n
  const m=Math.floor((d-.35)/2.5),side=(d-1)/m
  for(let i=0;i<levels;i++){
   const y=3.84+rise*(i+.5),H=Math.min(rise*.62,2.28)
   b(0,y-rise*.5,-.09,w-.34,office?.19:.088,d-.63,office?metal:ink)
   for(let j=0;j<n;j++){
    const u=(j-(n-1)/2)*stride,W=stride*(office?.91:.6)
    const bright=rng()<(dark?.025:.19)
    b(u,y,F+.027,W+.14,H+.14,.105,ink)
    b(u,y,F+.098,W,H,.053,bright?pick([0xffcb87,0xffe8b8,0xb0ecff]):glass,+bright)
    if(!office){
     b(u,y+.21,F+.14,W,.067,.052,metal)
     b(u,y-H/2-.046,F+.15,W+.24,.09,.32,snow)
    }
   }
   for(const k of [-1,1])for(let j=0;j<m;j++){
    const bright=!dark&&rng()<.12
    b(k*(A-.226),y,(j-(m-1)/2)*side-.09,.071,H,side*.53,bright?0xffd8a3:glass,+bright)
   }
   if(balcony){
    const bx=-A+2.5,by=y-rise*.5
    b(bx,by,F+.25,3.88,.16,.63,ink)
    b(bx,by+.85,F+.54,3.88,.082,.073,ink)
    for(let j=-4;j<=4;j++)b(bx+j*.47,by+.43,F+.54,.054,.88,.06,ink)
    if(i<levels-1){
     const angle=(i%2?1:-1)*Math.atan2(rise,2.75)
     b(bx,by+rise*.5,F+.47,Math.hypot(rise,2.75),.15,.22,metal,0,angle)
     for(let j=-3;j<=3;j++)b(bx+j*.35,by+rise*.5+j*.35*Math.tan(angle),F+.49,.34,.063,.34,ink)
    }
   }
  }
  // Snow parapets, air handlers, skylights, chimneys and signal masts.
  b(0,Y,0,w,.31,d,ink)
  b(0,Y+.2,0,w,.18,d,drift)
  for(const k of [-1,1]){
   b(k*(A-.14),h,0,.28,.4,d,snow)
   b(0,h,k*(B-.14),w,.4,.28,snow)
  }
  for(const k of [-1,1]){
   const u=k*w*.223,v=k*d*.19
   if(k===1&&rng()<.45){
    b(u,h+.156,v,w*.32,.42,d*.26,metal)
    for(let j=-1;j<=1;j++)b(u+j*w*.093,h+.381,v,w*.079,.054,d*.218,glass)
   }else{
    b(u,h+.59,v,2.42,1.34,1.73,metal)
    for(let j=0;j<5;j++)b(u,h+.23+j*.147,v+.878,1.92,.074,.079,ink)
    b(u,h+1.32,v,2.5,.2,1.81,snow)
    for(let j=0;j<2;j++)b(u+.48-j*.86,h+.1,v-1.33,.17,.27,.98,metal)
   }
  }
  if(rng()<.5){
   const ax=A-1.14,az=1.06-B
   b(ax,h+1.71,az,.097,3.5,.097,metal)
   for(let j=0;j<4;j++)b(ax,h+2.33+j*.29,az,1.93-j*.32,.064,.065,ink)
   b(ax,h+3.51,az,.15,.17,.15,0xff3620,1)
  }
  batches.forEach((list,k)=>{
   const mesh=new T.InstancedMesh(box,k===1?lit:solid,list.length)
   list.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.set(c))})
   mesh.castShadow=k===0;mesh.receiveShadow=k!==1
   mesh.computeBoundingSphere()
   ;(k===2?cut:group).add(mesh)
  })
  cut.visible=false;city.add(group,cut)
  return {x,z,A,B,h,group,cut}
 })
 return function update(px,pz){
  for(const {x,z,A,B,h,group,cut} of models){
   // Project the player's head-to-feet silhouette along the orthographic ray.
   const near=z-B-pz,far=z+B-pz,margin=cut.visible?1.22:.9
   const hide=Math.abs(px-x)<A+margin&&far>-.12&&near<39&&near*34/39<h+1.56+margin
   group.visible=!hide;cut.visible=hide
  }
 }
}
