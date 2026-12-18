import * as T from 'three'
import {xyz,wrap,LOOP,POLE} from './geography.js'
import {positionOnRoute} from './society.js'

const W=1440,H=720,U=W/LOOP,TAU=Math.PI*2
const cap=n=>Math.max(0,Math.min(1,n))
const col=x=>W*.5+wrap(x)*U,row=z=>H*.5+z*U
const freight={fish:'#85eff1',timber:'#ffab79',grain:'#ffe598'}
function sheet(w=W,h=H){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 return c
}
function dot(ctx,x,y,r,c){
 ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill()
}
function repeat(x,r,draw){
 draw(x)
 if(x<r)draw(x+W)
 if(x>W-r)draw(x-W)
}
function routePath(civ,r){
 const a=civ.cities[r.from],b=civ.cities[r.to]
 return [[a.x,a.z],...r.waypoints,[b.x,b.z]]
}
// One geometry for every shipping lane and one for the fleet. Route reversal
// changes the vessel's progress but never the static course.
function fleet(space,civ){
 const ships=civ.routes.filter(r=>r.type==='ship')
 if(!ships.length)return ()=>{}
 const lines=[],marks=new Float32Array(ships.length*3)
 for(const r of ships){
  const path=routePath(civ,r)
  for(let i=1;i<path.length;i++){
   const [x,z]=path[i-1],[u,v]=path[i]
   const dx=wrap(u-x),dz=v-z,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)*510/LOOP))
   let a=xyz(x,z)
   for(let j=1;j<=n;j++){
    const b=xyz(x+dx*j/n,z+dz*j/n)
    for(const q of [a,b])lines.push(q[0]*1.006,q[1]*1.006,q[2]*1.006)
    a=b
   }
  }
 }
 const chart=new T.BufferGeometry()
 chart.setAttribute('position',new T.Float32BufferAttribute(lines,3))
 const courses=new T.LineSegments(chart,new T.LineBasicMaterial({color:0x92e6ef,transparent:true,opacity:.22,depthWrite:false}))
 courses.name='Merchant sea lanes';courses.renderOrder=1
 const moving=new T.BufferAttribute(marks,3).setUsage(T.DynamicDrawUsage)
 const points=new T.BufferGeometry().setAttribute('position',moving)
 points.boundingSphere=new T.Sphere(new T.Vector3(),1.01)
 const vessels=new T.Points(points,new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`void main(){
     vec4 p=modelViewMatrix*vec4(position,1.);
     gl_Position=projectionMatrix*p;
     gl_PointSize=clamp(10./max(.28,-p.z),2.,7.);
   }`,
   fragmentShader:`void main(){
     float r=length(gl_PointCoord-.5);
     gl_FragColor=vec4(1.,.85,.48,.88*(1.-smoothstep(.09,.5,r)));
   }`
 }))
 vessels.name='Merchant fleet';vessels.renderOrder=1
 space.globe.add(courses,vessels)
 return positions=>{
  for(let i=0;i<ships.length;i++){
   const p=positions.get(ships[i]),q=xyz(p.x,p.z)
   moving.setXYZ(i,q[0]*1.008,q[1]*1.008,q[2]*1.008)
  }
  moving.needsUpdate=true
 }
}
// Keep a one-row lookahead so relief lighting uses north/south derivatives
// across frame boundaries. Longitude wraps on both sides of the image.
function relief(geo,w,h){
 const page=sheet(w,h),ctx=page.getContext('2d',{alpha:false})
 const image=ctx.createImageData(w,h),pixels=image.data
 const cx=new Float64Array(w),cz=new Float64Array(w)
 for(let i=0;i<w;i++){
  const [a,,b]=xyz(((i+.5)/w-.5)*LOOP,0)
  cx[i]=a;cz[i]=b
 }
 let north=new Float32Array(w),middle=new Float32Array(w),south=new Float32Array(w),j=0
 function area(y,arr){
  const latitude=((y+.5)/h-.5)*Math.PI,py=-Math.sin(latitude),cos=Math.cos(latitude)
  for(let i=0;i<w;i++)arr[i]=geo.continent(cx[i]*cos,py,cz[i]*cos)
 }
 area(0,middle);north.set(middle)
 const scale=w/W
 function draw(){
  if(j<h-1)area(j+1,south);else south.set(middle)
  const lat=Math.abs((j+.5)*2/h-1)
  const y=Math.sin((.5-(j+.5)/h)*Math.PI),horizontal=Math.sqrt(1-y*y)
  for(let i=0;i<w;i++){
   const k=4*(j*w+i),e=middle[i],west=middle[i?i-1:w-1],east=middle[i===w-1?0:i+1]
   const slope=cap(.5+scale*((east-west)*1.6+(south[i]-north[i])*1.9))-.5
   const ice=cap((lat-.842-.071*e)*7.55)
   const grit=((Math.imul(i+119,j+13)*16807>>>4)&255)/255-.5
   let r,g,b
   if(e<0){
    const shelf=Math.exp(6.38*e),contour=Math.pow(Math.max(0,Math.cos(46*e)),12)
    const brush=3.7*slope+grit*3+contour*(2.8+5*shelf)
    r=6+16*shelf+brush;g=24+69*shelf+brush;b=39+67*shelf+brush
    if(Math.max(west,east,north[i],south[i])>=0){r=49;g=143;b=153}
   }else{
    const desert=cap((.61-Math.abs(y))*2.75)*cap((Math.sin((cx[i]*12+cz[i]*8)*horizontal)+Math.sin(y*16)-.23)*1.16)
    const foothills=cap(e*2.1),rock=cap((e-.38)*2.8),snow=cap((e-.79)*5)
    const beige=cap(1-16*e)
    const shading=1+.59*slope+.036*grit
    r=(124-77*foothills+77*rock+101*snow+desert*86+beige*67)*shading
    g=(158-52*foothills+6*rock+110*snow+desert*21+beige*27)*shading
    b=(104-29*foothills+16*rock+125*snow-desert*20+beige*12)*shading
    if(Math.min(west,east,north[i],south[i])<=0){r=220;g=199;b=131}
   }
   pixels[k]=r+(180-r)*ice;pixels[k+1]=g+(208-g)*ice;pixels[k+2]=b+(213-b)*ice;pixels[k+3]=255
  }
  const tmp=north;north=middle;middle=south;south=tmp;j++
 }
 return {page,advance(end){
  do{draw()}while(j<h&&performance.now()<end)
  if(j===h)ctx.putImageData(image,0,0)
  return j===h
 }}
}
function background(ctx,terrain,civ,sites){
 ctx.drawImage(terrain,0,0,W,H)
 ctx.save()
 ctx.font='500 11px Segoe UI, sans-serif'
 ctx.textBaseline='middle';ctx.lineWidth=1
 for(let i=1;i<12;i++){
  const x=i*120+.5,lon=(i-6)*30
  ctx.strokeStyle='#defcff26';ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke()
  ctx.fillStyle='#102836b9';ctx.fillText(Math.abs(lon)+'°'+(lon===0?'':lon<0?' W':' E'),x+5,12)
 }
 for(let i=1;i<6;i++){
  const y=i*120+.5,lat=90-i*30
  ctx.strokeStyle=lat===0?'#ffe6a555':'#defcff30'
  ctx.setLineDash(lat===0?[8,6]:[2,5])
  ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()
  ctx.fillStyle='#e4ffffc9';ctx.fillText(Math.abs(lat)+'°'+(lat===0?'':lat>0?' N':' S'),7,y-9)
 }
 ctx.setLineDash([])
 for(const r of civ.routes){
  const path=routePath(civ,r),ship=r.type==='ship'
  if(!ship&&r.type!=='relay')continue
  ctx.strokeStyle=ship?'#87dadd97':'#ffe39587';ctx.lineWidth=ship?1.22:.98
  ctx.setLineDash(ship?[]:[4,5])
  ctx.beginPath()
  for(let i=1;i<path.length;i++){
   const [x,z]=path[i-1],[u,v]=path[i],px=col(x),qx=px+wrap(u-x)*U
   ctx.moveTo(px,row(z));ctx.lineTo(qx,row(v))
   if(qx<0||qx>W){
    const shift=qx<0?W:-W
    ctx.moveTo(px+shift,row(z));ctx.lineTo(qx+shift,row(v))
   }
  }
  ctx.stroke()
 }
 ctx.setLineDash([])
 // Each cluster of towns occupies less than a pixel at global scale.
 // The stem and two small dots mark the roads that join the port to its towns.
 for(const s of sites){
  if(!s.city.port)continue
  repeat(s.x,10,x=>{
    ctx.strokeStyle='#13232c';ctx.lineWidth=2.2;ctx.beginPath()
    ctx.moveTo(x,s.y);ctx.lineTo(x-5,s.y+3);ctx.lineTo(x-8,s.y-1);ctx.stroke()
    dot(ctx,x-5,s.y+3,1.65,'#e8d39a');dot(ctx,x-8,s.y-1,1.55,'#e8d39a')
    dot(ctx,x,s.y,5.6,'#081e2d');dot(ctx,x,s.y,4.17,'#ffcf74');dot(ctx,x,s.y,1.9,'#512d18')
  })
 }
 const labels=[]
 ctx.font='600 15px Segoe UI, sans-serif'
 const large=sites.filter(s=>s.city.port).sort((a,b)=>b.city.pop-a.city.pop)
 for(const s of large){
  if(labels.length>=15)break
  const name=s.city.name,w=ctx.measureText(name).width,x=s.x+10,y=s.y-13
  if(x+w>W-14||y<28||y>H-25)continue
  if(labels.some(l=>Math.abs(l.y-y)<82&&x<l.x+l.w+88&&x+w>l.x-88))continue
  if(large.some(q=>q!==s&&Math.abs(q.y-y)<14&&q.x>x-8&&q.x<x+w+13))continue
  labels.push({x,y,w})
  ctx.strokeStyle='#0a1b24e6';ctx.lineWidth=4;ctx.lineJoin='round'
  ctx.strokeText(name,x,y);ctx.fillStyle='#fff2ce';ctx.fillText(name,x,y)
 }
 ctx.restore()
}

export function atlasworld(space,geo,civ){
 const canvas=sheet(),ctx=canvas.getContext('2d',{alpha:false}),base=sheet(),bg=base.getContext('2d',{alpha:false})
 canvas.setAttribute('aria-label','World atlas. Select a settlement to inspect it.')
 canvas.style.cursor='crosshair'
 const sites=civ.cities.map(city=>({city,x:col(city.x),y:row(city.z)}))
 const active=civ.routes.filter(r=>r.type!=='road')
 const travel=new Map(),moveFleet=fleet(space,civ)
 let last=-Infinity,selection=null,dirty=true
 const preview=relief(geo,288,144);preview.advance(Infinity)
 background(bg,preview.page,civ,sites)
 let survey=relief(geo,W,H)
 function paint(){
  ctx.drawImage(base,0,0)
  for(const r of active){
   const p=travel.get(r)
   if(!p)continue
   const y=row(p.z)
   repeat(col(p.x),4,x=>{
    dot(ctx,x,y,3.2,'#0a2336dc')
    dot(ctx,x,y,r.cargo>0?2.32:1.55,freight[r.resource]||'#e7ffff')
   })
  }
  const s=selection==null?null:sites.find(site=>site.city.id===selection)
  if(!s)return
  ctx.save();ctx.lineWidth=2.8;ctx.strokeStyle='#ffe59b'
  repeat(s.x,16,x=>{
   ctx.beginPath();ctx.arc(x,s.y,12,0,TAU);ctx.stroke()
   dot(ctx,x,s.y,5.5,'#fff4c6');dot(ctx,x,s.y,2.8,'#132d35')
  })
  ctx.font='600 19px Segoe UI, sans-serif'
  const text=s.city.name+'  ·  '+s.city.pop.toLocaleString('en-US')
  const w=ctx.measureText(text).width+24
  const left=Math.max(3,Math.min(W-w-3,s.x-w*.5)),top=s.y>66?s.y-59:s.y+22
  ctx.fillStyle='#081f2df5';ctx.beginPath();ctx.roundRect(left,top,w,33,4);ctx.fill()
  ctx.strokeStyle='#f8cc7e';ctx.lineWidth=1.3;ctx.stroke()
  ctx.fillStyle='#fff1cc';ctx.textBaseline='middle';ctx.fillText(text,left+12,top+16)
  ctx.restore()
 }
 function update(t,selectedCityId){
  if(survey&&survey.advance(performance.now()+3.5)){
    background(bg,survey.page,civ,sites);survey=null;dirty=true
  }
  // The simulation owns route progress. Reopening the chart never resets it.
  const now=performance.now()
  if(!dirty&&selection===selectedCityId&&now-last<1000)return
  last=now;selection=selectedCityId;dirty=false
  for(const r of active)travel.set(r,positionOnRoute(civ,r))
  moveFleet(travel);paint()
 }
 function pick(event){
  const bounds=canvas.getBoundingClientRect()
  if(!bounds.width||!bounds.height)return null
  const x=(event.clientX-bounds.left)/bounds.width*W,y=(event.clientY-bounds.top)/bounds.height*H
  let id=null,best=Infinity
  for(const s of sites){
    const dx=Math.abs(s.x-x),d=Math.min(dx,W-dx)**2+(s.y-y)**2
    if(d<best){best=d;id=s.city.id}
  }
  return id
 }
 update(0,null)
 return {canvas,update,pick}
}
