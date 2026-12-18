import {indoor,meal} from './domestic.js'
import {instinct} from './instinct.js'
import * as T from 'three'
import {random,clamp} from './world.mjs'

// All geometry and paths use town-local metres. Keep the translation on
// the group, especially when streaming a settlement near the dateline.
export function civic(root,h,city){
 const r=random((city.seed||1)^0x51bec),pick=a=>a[Math.floor(r()*a.length)]
 const pi=Math.PI,tau=2*pi,step=pi/4,S=Math.sin,C=Math.cos
 const grade=city.pop>=3500?3:city.pop>=1050?2:city.pop>=320?1:0
 const size=[14,22,34,46][grade],outer=[30,30,43,43][grade]
 const x0=city.x,z0=city.z,y0=h(x0,z0),snow=city.biome==='polar'
 const town=new T.Group();town.position.set(x0,y0,z0);root.add(town)
 town.userData.beds=[];town.userData.entrances=[];town.userData.doors=[];town.userData.walkways=[]
 const stone=0x827a72,base=0x51494c,wood=0x613825,oak=0xa36335,ink=0x2d2a38,red=0xb93822,ivory=0xffebba,amber=0xffb531,copper=0x288b83,slate=0x354b62
 const plaster=[0xffe3a5,0xf6c06c,0xe19765,0xf3e5cb,0xdce1cb,0x98c3ad],roofs=snow?[0xc6d5d7,0xe9eff0,0xa9c2d0]:city.biome==='arid'?[0xcd602b,0x993f27,0xe59346]:[0x903028,red,0xc95f2a,slate,0x385665,0x49777b]
 const banner=pick([0xc83536,0x197b82,0x5466b0,0x984570])
 const O=new T.Object3D(),M=new T.Matrix4(),tint=new T.Color()
 const decor=[],glazing=[],floorboards=[],boards=[],round=[],roofs4=[],needles=[],globes=[],glow=[],houses=[],chimneys=[],flags=[],actors=[],walkers=[]
 town.userData.houses=houses
 const extraBeds=[],hinges=[],walking=town.userData.walkways,storey=2.29
 function orient(x=0,z=0,a=0,y=0){M.makeRotationY(a);M.setPosition(x,y,z)}
 function record(list,x,y,z,w,height,d,c,yaw=0,roll=0,pitch=0){
   O.position.set(x,y,z);O.scale.set(w,height,d);O.rotation.set(pitch,yaw,roll,'YXZ');O.updateMatrix()
   list.push([O.matrix.premultiply(M).clone(),c])
 }
 const detail=(...a)=>record(decor,...a),glass=(...a)=>record(glazing,...a),floor=(...a)=>record(floorboards,...a)
 const box=(...a)=>record(boards,...a),drum=(...a)=>record(round,...a),light=(...a)=>record(glow,...a)
 function batch(g,n,mat=new T.MeshStandardMaterial({flatShading:true}),moving=false,shadow=true){
   const mesh=new T.InstancedMesh(g,mat,n)
   mesh.castShadow=mesh.receiveShadow=shadow
   if(moving){mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;mesh.count=0}
   if(moving)mesh.userData.noCollision=true
   town.add(mesh);return mesh
 }
 function bake(g,items,mat,shadow){
   const m=batch(g,items.length,mat,false,shadow)
   for(let i=0;i<items.length;i++){const [tr,c]=items[i];m.setMatrixAt(i,tr);m.setColorAt(i,tint.set(c))}
   return m
 }
 const unitBox=()=>new T.BoxGeometry(),cylinder=()=>new T.CylinderGeometry(.5,.5,1,10)
 const poly=()=>new T.IcosahedronGeometry(.5,0)
 function pathRing(radius,width,level=0){
   const count=radius<12?36:80,len=2*radius*Math.tan(pi/count)
   for(let j=0;j<count;j++){
     const a=j*tau/count
     orient(radius*S(a),radius*C(a),a)
     box(0,.011+level,0,len+.087,.088,width,j%5?0xbca47e:0xb09877)
     for(let side of [-1,1])box(0,.053+level,side*width*.5,len+.13,.064,.165,0xdcc398)
   }
 }
 // Eight spokes are tangent to the round market square, leaving a
 // straight run for the road to the port on the east side.
 orient()
 drum(0,.019,0,24.42,.155,24.42,0xc3ae8d)
 pathRing(3.1,.65,.051);pathRing(11.98,.61,.053);pathRing(23,2.64)
 if(grade>=2)pathRing(36.4,2.26)
 for(let j=0;j<8;j++){
   const a=j*step,end=j===2&&city.port?53:outer+6
   orient(0,0,a)
   box(0,.012+.001*j,(end+11.93)*.5,3.17,.12,end-11.93,0xc3a479)
   for(let k of [-1,1])box(k*1.58,.048,(end+12)*.5,.127,.139,end-12,0xd5bb88)
   for(let z of grade>1?[13,25,38]:[13,25]){
     box(1.79,1.19,z,.108,2.49,.108,ink)
     box(1.79,.23,z,.253,.44,.253,stone)
     box(1.79,2.43,z,.45,.128,.45,ink)
     light(1.79,2.719,z,.324,.51,.324,0xffc03e)
     record(roofs4,1.79,3.117,z,.74,.324,.74,ink,pi/4)
   }
 }
 function window(x,y,z,w=.73,b=1.07,c=wood){
   box(x,y,z,w+.161,b+.16,.099,c)
   light(x,y,z+.065,w,b,.034,0xffc764)
   box(x,y,z+.101,.054,b,.049,c)
   box(x,y+.11,z+.1,w,.057,.052,c)
   box(x,y-b*.5-.112,z+.031,w+.312,.137,.23,c)
 }
 // Ground storeys are hollow. The entrance and paired ground-floor windows
 // are openings in the shell, with joined jambs and a flush stone threshold.
 function entry(front,gap,paint){
   const enter=new T.Vector3(0,0,front).applyMatrix4(M)
   town.userData.entrances.push({x:enter.x,z:enter.z,angle:Math.atan2(-M.elements[8],-M.elements[10]),width:gap})
   const half=gap/2
   for(let side of [-1,1]){
     detail(side*(half+.073),1.095,front+.035,.155,2.24,.221,wood)
     detail(side*(half+.081),.185,front+.027,.223,.351,.261,stone)
   }
   detail(0,2.202,front+.045,gap+.415,.184,.261,wood)
   detail(0,2.294,front+.083,gap+.573,.063,.374,ivory)
   detail(0,.026,front,gap+.158,.069,.603,stone)
   const hinge=new T.Vector3(-half,0,front+.126).applyMatrix4(M)
   const door={...town.userData.entrances.at(-1),open:true,set(value){this.open=Boolean(value)}}
   town.userData.doors.push(door)
   hinges.push({hinge,door,paint,gap,progress:1,yaw:Math.atan2(M.elements[8],M.elements[10])})
 }
 // All leaves and hardware are in one independently updated batch.
 // The physical passage is governed by door.open rather than the thin panels.
 let leaves,lastDoorTime
 function animateDoors(t){
   const dt=lastDoorTime===undefined?0:Math.min(.55,Math.abs(t-lastDoorTime))
   lastDoorTime=t
   let changed=false
   for(let i=0;i<hinges.length;i++){
     const item=hinges[i],target=Number(item.door.open)
     if(item.ready&&item.progress===target)continue
     const {hinge,gap,paint,yaw}=item
     item.progress+=clamp(target-item.progress,-dt*2.55,dt*2.55)
     const v=item.progress
     orient(hinge.x,hinge.z,yaw-pi*.5*v*v*(3-2*v))
     let n=i*11
     function panel(x,y,z,w,b,d,c){
       O.position.set(x,y,z);O.rotation.set(0,0,0);O.scale.set(w,b,d);O.updateMatrix()
       leaves.setMatrixAt(n,O.matrix.premultiply(M))
       if(!item.ready)leaves.setColorAt(n,tint.set(c))
       n++
     }
     panel(gap*.5,1.087,0,gap-.024,2.048,.103,paint)
     for(const k of [-1,1]){
       for(let y of [.379,1.757])panel(gap*.5,y,k*.064,gap*.91,.073,.041,ink)
       for(let x of [.184,.816])panel(gap*x,1.069,k*.063,.073,1.332,.032,wood)
       panel(gap*.89,1.038,k*.11,.104,.113,.133,amber)
     }
     item.ready=true;changed=true
   }
   if(changed){leaves.instanceMatrix.needsUpdate=true;leaves.instanceColor.needsUpdate=true}
 }
 function casement(x,y,z,w,b,frameColor,tint=0x92c1cb){
   glass(x,y,z,w,b,.043,tint)
   for(let side of [-1,1]){
     detail(x+side*w*.5,y,z,.088,b+.106,.338,frameColor)
     detail(x,y+side*b*.5,z,w+.169,.092,.347,frameColor)
   }
   detail(x,y,z,.052,b,.167,frameColor)
   detail(x,y+.061,z,w,.054,.165,frameColor)
   detail(x,y-b*.5-.067,z+.034,w+.306,.079,.494,frameColor)
 }
 function shell(w,depth,height,wall,gap,wx,ww,wy,wh,frameColor,ground){
   const front=depth*.5,t=.278,half=gap*.5,pier1=wx-ww*.5,pier2=wx+ww*.5
   floor(0,-.058,0,w+.029,.198,depth+.039,ground)
   box(0,height*.5,-front+t*.5,w,height,t,wall)
   if(gap!==1.66)box(0,height-.091,0,w,.175,depth,wall)
   for(let k of [-1,1]){
     box(k*(w-t)*.5,height*.5,0,t,height,depth,wall)
     box(k*(half+pier1)*.5,height*.5,front-t*.5,pier1-half,height,t,wall)
     box(k*(pier2+w*.5)*.5,height*.5,front-t*.5,w*.5-pier2,height,t,wall)
     const low=wy-wh*.5,high=wy+wh*.5
     box(k*wx,low*.5,front-t*.5,ww,low,t,wall)
     box(k*wx,(height+high)*.5,front-t*.5,ww,height-high,t,wall)
     casement(k*wx,wy,front-t*.5,ww,wh,frameColor,ground===stone?0x65b4d1:0x8ab6c0)
     detail(k*(w*.5+half)*.5,.159,front,(w-gap)*.5,.251,.129,stone)
     detail(k*(w*.5-t-.04),.164,0,.092,.242,depth-.56,frameColor)
     detail(k*(w*.5-t-.037),height-.246,0,.086,.164,depth-.56,frameColor)
   }
   box(0,(height+2.15)/2,front-t*.5,gap,height-2.15,t,wall)
   detail(0,.183,-front+t,w-.49,.258,.118,frameColor)
 }
 function rug(x,z,w,d,c){
   detail(x,.057,z,w,.026,d,c)
   for(let k of [-1,1]){
     detail(x+k*(w*.5-.091),.076,z,.047,.012,d-.081,ivory)
     detail(x,.076,z+k*(d*.5-.108),w-.198,.012,.058,amber)
   }
 }
 function lantern(x,y,z){
   detail(x,y+.159,z,.217,.058,.216,ink)
   detail(x,y-.153,z,.21,.053,.216,ink)
   light(x,y,z,.152,.258,.149,0xffbd52)
 }
 function books(x,y,z,n){
   for(let j=0;j<n;j++){
     const b=.201+.117*((j+2)%4)/3
     detail(x+j*.106,y+b*.5,z,.097,b,.179,[slate,amber,red,ivory,oak,copper][j%6])
     detail(x+j*.106,y+.061,z+.095,.086,.014,.012,ivory)
   }
 }
 function bookcase(x,z,w){
   box(x,.998,z,w,1.925,.324,wood)
   for(let n=0;n<4;n++){
     detail(x,.282+n*.422,z+.231,w+.027,.057,.255,oak)
     books(x-w*.446,.315+n*.422,z+.228,Math.floor(w*8))
   }
 }
 function localPoint(x,y,z,relativeAngle=0){
   const p=new T.Vector3(x,y,z).applyMatrix4(M)
   return {x:p.x,y:p.y,z:p.z,angle:Math.atan2(M.elements[8],M.elements[10])+relativeAngle}
 }
 function bedAt(x,back,trim,index,house,level){
   const quilt=[0x2e7d79,red,slate,0xab7029][(index+level)%4]
   const bed=localPoint(x,.632,back+1.086)
   bed.angle=house.a;bed.house=index-1;bed.level=level
   if(level)extraBeds.push(bed)
   else town.userData.beds.push(bed)
   box(x,.246,back+1.086,1.274,.452,2.092,trim)
   box(x,.585,back+.104,1.346,1.068,.167,wood)
   detail(x,.486,back+1.119,1.24,.162,1.983,ivory)
   detail(x,.638,back+.421,.851,.168,.404,0xfff4d1)
   detail(x,.568,back+1.421,1.286,.09,1.363,quilt)
   for(let j=0;j<3;j++)detail(x,.622,back+1.712+j*.127,1.271,.019,.057,j%2?amber:ivory)
 }
 function room(w,depth,trim,index){
   const x=-w*.5+1.088,back=-depth*.5+.28,house=houses[index-1]
   const quilt=[0x2e7d79,red,slate,0xab7029][index%4]
   bedAt(x,back,trim,index,house,0)
   rug(0,.043,1.237,depth*.601,quilt)
   box(-.168,.328,back+.29,.882,.573,.548,wood)
   detail(-.168,.625,back+.29,.918,.087,.594,oak)
   detail(-.168,.53,back+.58,.125,.14,.062,amber)
   detail(0,1.453,back+.054,1.286,.849,.106,trim)
   detail(0,1.453,back+.112,1.147,.717,.024,0x7bafbd)
   detail(-.273,1.427,back+.133,.239,.239,.021,amber,0,.785)
   detail(.126,1.339,back+.138,.324,.324,.023,slate,0,.785)
   detail(0,1.183,back+.153,1.148,.186,.037,0x316a4b)
   const tx=-w*.5+.934,tz=depth*.5-1.175
   house.table=localPoint(tx,.884,tz,-pi/2)
   house.table.stand=localPoint(tx+.817,0,tz,-pi/2)
   box(tx,.436,tz,.367,.799,.736,wood)
   box(tx,.813,tz,.901,.116,1.258,oak)
   detail(tx,.881,tz-.052,.383,.019,.372,ivory,0,.216)
   detail(tx-.035,.899,tz-.052,.022,.012,.356,ink,0,.216)
   lantern(tx,.999,tz-.449)
   drum(tx+.095,.948,tz+.451,.172,.154,.171,stone)
   const sx=.986,sz=back+.417
   house.stove=localPoint(sx,1.023,sz,pi)
   house.stove.stand=localPoint(sx,0,sz+.807,pi)
   box(sx,.416,sz,.754,.767,.716,base)
   detail(sx,.453,sz+.374,.486,.378,.053,ink)
   light(sx,.45,sz+.403,.273,.177,.016,0xff7621)
   detail(sx,.804,sz,.813,.076,.758,ink)
   drum(sx,.942,sz,.421,.196,.421,stone)
   drum(sx,1.044,sz,.371,.024,.371,0xa4571d)
   detail(sx-.682,1.49,sz-.278,.89,.065,.253,oak)
   for(let j=0;j<3;j++){
    const px=sx-.989+j*.27,high=.17+(index+j)%3*.041
    detail(px,1.52+high*.5,sz-.26,.183,high,.169,[copper,red,ivory][j])
    detail(px,1.539+high,sz-.26,.151,.042,.132,wood)
    detail(px,1.614,sz-.169,.094,.067,.014,amber)
   }
   detail(sx+.253,1.511,sz-.264,.126,1.389,.134,ink)
   if(house.floors===1)bookcase(w*.5-.969,-.352,1.183)
   detail(-.43,2.134,0,w-1.837,.123,.157,trim)
   detail(0,1.981,0,.047,.249,.041,ink)
   lantern(0,1.789,0)
 }
 function upperHouse(house,face,timber,index){
   const {w,d,front,floors,yaw}=house
   const inside=w/2-.278,end=front-.278,sw=1.193,sx=inside-sw/2
   const run=end*2-1.627,stepDepth=run/12,stepRise=storey/12,land=.8135
   function deck(x,y,z,width,depth,c,thickness){
     const center=localPoint(x,y,z)
     walking.push({x:center.x,y:center.y,z:center.z,angle:yaw,w:width,d:depth})
     floor(x,y-thickness*.5,z,width,thickness,depth,c)
   }
   for(let n=1;n<floors;n++){
     const level=n*storey,baseY=level-storey
     orient(house.x,house.z,yaw)
     // The same stairwell continues up the next level. Crossing from
     // the top landing to the next flight takes the clear central aisle.
     const bottom=localPoint(sx,baseY,end-land*.5,pi)
     const top=localPoint(sx,level,-end+land*.5,pi)
     const steps=[]
     for(let j=0;j<12;j++){
       const z=run*.5-(j+.5)*stepDepth,y=baseY+stepRise*(j+1)
       deck(sx,y,z,sw,stepDepth,timber,stepRise)
       detail(sx,y-.004,z+stepDepth*.43,sw,.018,.038,oak)
       steps.push(localPoint(sx,y,z,pi))
       if(j%3===1)detail(inside-.046,y+.337,z,.066,.677,.073,timber)
     }
     detail(inside-.082,baseY+storey*.5+.773,0,.077,.08,Math.hypot(run,storey),oak,0,0,Math.atan2(storey,run))
     house.stairs.push({bottom,top,steps})
     deck(-sw/2,level,0,inside*2-sw,end*2,0xb07c51,.116)
     for(let k of [-1,1])deck(sx,level,k*(end-land*.5),sw,land,0xb07c51,.116)
     orient(house.x,house.z,yaw,level)
     house.center.push(localPoint(0,0,0,pi))
     // Graded floor perimeter and a guard rail along the open well.
     const rail=inside-sw
     detail(rail,.781,0,.077,.089,run-.039,timber)
     for(let j=0;j<7;j++)detail(rail,.388,(j/6-.5)*(run-.087),.055,.774,.068,oak)
     for(const k of [-1,1]){
       box(k*(w/2-.139),storey*.5,0,.278,storey,d,face)
       const wx=w*.244,ww=.863
       for(const frontSign of [-1,1]){
         const z=frontSign*(front-.139)
         box(k*(w*.5+wx+ww*.5)*.5,storey*.5,z,w*.5-wx-ww*.5,storey,.278,face)
         box(k*wx,.397,z,ww,.794,.278,face)
         box(k*wx,2.102,z,ww,.376,.278,face)
         casement(k*wx,1.354,z,ww,1.121,timber)
       }
       box(0,storey*.5,k*(front-.139),w*.488-.863,storey,.278,face)
     }
     bedAt(-w*.5+1.088,-end,timber,index,house,n)
     rug(-.194,.082,1.046,d*.51,n===1?slate:banner)
     const bureau=-w*.5+1.048
     box(bureau,.477,end-.559,1.261,.912,.714,wood)
     detail(bureau,.962,end-.559,1.328,.078,.788,oak)
     for(let k=0;k<3;k++){
       detail(bureau,.213+k*.279,end-.936,1.127,.245,.063,oak)
       detail(bureau,.213+k*.279,end-.987,.117,.071,.056,amber)
     }
     lantern(bureau-.398,1.163,end-.586)
     books(bureau-.132,1.003,end-.538,5)
     detail(0,1.49,-end+.034,.712,.912,.072,timber)
     detail(0,1.49,-end+.079,.619,.821,.04,n===1?copper:red)
     detail(0,1.49,-end+.115,.281,.281,.048,amber,0,pi/4)
   }
   orient(house.x,house.z,yaw)
   detail(0,storey*floors,0,w-.469,.112,d-.47,oak)
 }
 function vestibule(front,back,gap,colour,paint){
   const width=3.21
   for(let k of [-1,1]){
     box(k*(width+gap)*.25,1.112,front-.129,(width-gap)/2,2.224,.258,colour)
     box(k*(width*.5-.135),1.112,(front+back)*.5,.27,2.224,front-back,colour)
     detail(k*(gap*.5+.213),1.36,front+.094,.122,.512,.181,wood)
     lantern(k*(gap*.5+.213),1.407,front+.233)
   }
   floor(0,-.059,(front+back)*.5,width,.194,front-back,stone)
   entry(front,gap,paint)
 }
 function gable(w,d,y,rise,roof,face){
   // Stacked timber gables face the street. Keep the roof pitches steep
   // enough to silhouette the alternating chimneys from a distance.
   const width=w+.69,l=Math.hypot(width*.5,rise),a=Math.atan2(rise,width*.5)
   for(let j=0;j<7;j++)box(0,y+(j+.5)*rise/7,0,w*(1-j/7),rise/7+.012,d,face)
   for(let k of [-1,1]){
     box(k*width*.25,y+rise*.5,0,l+.09,.157,d+.793,roof,0,-k*a)
     box(k*width*.25,y+rise*.5,d*.5+.413,l+.13,.174,.138,wood,0,-k*a)
   }
   box(0,y+rise,0,.195,.212,d+.91,wood)
 }
 function bannerPole(x,y,z,c){
   box(x,y,z,.085,2.94,.085,ink)
   const v=new T.Vector3(x,y+1.046,z).applyMatrix4(M)
   flags.push({x:v.x,y:v.y,z:v.z,c})
   record(globes,x,y+1.54,z,.219,.246,.229,amber)
 }
 function tree(x,z,m){
   orient(x,z)
   drum(0,.875*m,0,.243*m,1.79*m,.243*m,wood)
   if(city.biome==='alpine'||snow||r()<.51){
     for(let n=0;n<3;n++){
       const w=m*(2.52-n*.522)
       record(needles,0,m*(1.872+n*.918),0,w,2.74*m,w,snow&&n===2?0xc5d9d5:pick([0x175447,0x216557,0x397953]))
     }
   }else{
     const c=pick([0x74a331,0xe6a131,0x548735,0xd56521])
     record(globes,0,m*2.16,0,m*2.474,m*2.633,m*2.404,c)
     record(globes,m*.591,m*1.931,m*.514,m*1.719,m*1.93,m*1.944,c)
   }
 }
 function home(a,radius,w){
   const x=radius*S(a),z=radius*C(a),floors=1+(r()<.54+grade*.095?1:0)+(grade>=2&&r()<.382?1:0)
   const y=floors*2.29+.216,d=4.86+r()*1.04,front=d/2,face=pick(plaster),roof=pick(roofs),timber=pick([wood,oak,0x4c3939])
   orient(x,z,a+pi)
   const house={a,radius,front,x,z,yaw:a+pi,w,d,floors,doorIndex:houses.length+2,bedIndex:houses.length,beds:[houses.length],stairs:[],center:[localPoint(0,0,0,pi)]}
   houses.push(house)
   shell(w,d,storey,face,1.66,w*.297,.813,1.39,1.052,timber,0xaa7549)
   // Window boxes planted to match each household's colours.
   const gardenX=(houses.length%2?1:-1)*w*.297
   detail(gardenX,.69,front+.192,1.13,.216,.378,timber)
   detail(gardenX,.807,front+.192,1.07,.035,.317,0x4e3426)
   for(let j=-2;j<=2;j++){
     const stem=.184+.044*S(j*7+houses.length),u=gardenX+j*.207
     detail(u,.814+stem*.5,front+.196,.035,stem,.046,0x476927)
     detail(u+.038,.869,front+.212,.137,.06,.096,0x779538,0,.49)
     detail(u,.829+stem,front+.196,.119,.098,.108,[red,amber,ivory][(houses.length+j+3)%3],0,.33*j)
   }
   room(w,d,timber,houses.length)
   upperHouse(house,face,timber,houses.length)

   for(let k of [-1,1]){
     box(k*(w/2-.068),y*.5,front,.166,y,.183,timber)
     box(k*(w/2-.068),y*.5,-front,.166,y,.183,timber)

     if(floors>1)box(k*(w*.432),3.49,front+.053,.135,2.28,.121,timber,0,-k*.331)
   }
   for(let j=1;j<=floors;j++)for(let k of [-1,1]){
     detail(0,j*storey+.096,k*front,w+.237,.178,.23,timber)
     detail(k*w*.5,j*storey+.096,0,.23,.178,d+.229,timber)
   }
   entry(front,1.66,pick([slate,oak,red,0x517156]))
   gable(w,d,y,1.88+r()*.92,roof,face)
   window(0,y+.796,front,.594,.697,timber)
   if(floors>=2&&r()<.62){
     box(0,2.629,front+.388,w*.75,.164,.931,timber)
     box(0,3.358,front+.811,w*.755,.112,.119,wood)
     for(let j=-3;j<=3;j++)box(j*w*.119,2.98,front+.811,.087,.71,.084,timber)
   }
   const cx=w*.311,top=y+2.433
   box(cx,top-1.274,-.739,.619,2.581,.619,0xa14530)
   box(cx,top,-.739,.754,.193,.754,base)
   const chimney=new T.Vector3(cx,top+.1,-.739).applyMatrix4(M)
   if(r()<.49)chimneys.push(chimney)
 }
 // The guildhall, clock belfry and chapel occupy the two northern blocks.
 const clockAngle=step*4.5,clockX=S(clockAngle)*16.76,clockZ=C(clockAngle)*16.76
 orient(clockX,clockZ,clockAngle+pi)
 shell(8.38,5.6,6.31,0xf2c16a,2.016,2.82,1.197,1.896,1.68,slate,0xc09361)
 rug(0,.644,1.64,3.84,banner)
 for(let k of [-1,1]){
   bookcase(k*2.79,-2.323,1.773)
   box(k*3.712,2.893,.098,.357,5.726,.379,oak)
   box(k*2.503,1.271,-.323,.165,2.5,.174,wood)
   detail(k*2.5,2.652,-.323,.055,2.695,.055,wood)
   lantern(k*2.5,1.626,-.323)
   box(k*2.612,.367,1.613,1.517,.568,.52,wood)
   detail(k*2.612,.664,1.613,1.623,.118,.603,oak)
   detail(k*2.612,.933,1.873,1.583,.482,.109,wood)
   detail(k*1.59,4.69,-2.458,.811,2.18,.087,banner)
   detail(k*1.59,4.729,-2.401,.379,.379,.042,amber,0,pi/4)
 }
 box(0,.492,-1.112,3.68,.944,.827,wood)
 detail(0,1.017,-1.112,3.876,.154,.993,oak)
 detail(0,.556,-.677,1.254,.64,.062,banner)
 detail(0,.563,-.636,.306,.306,.025,amber,0,pi/4)
 lantern(-1.486,1.271,-1.14);books(.513,1.102,-1.118,7)
 detail(-.292,1.117,-1.079,.639,.04,.499,ivory,0,.171)
 for(let j=0;j<3;j++)detail(0,5.82,-1.646+j*1.712,7.92,.334,.299,wood)
 gable(8.38,5.6,6.27,2.68,red,ivory)
 for(let k of [-1,1]){
   for(let j=0;j<2;j++){
     if(j)window(k*2.82,1.896+j*2.811,2.849,1.117,1.68,slate)
     box(k*(j?3.96:1.76),3.16,2.994,.289,6.192,.342,ivory)
   }
   box(k*2.75,3.472,3.155,2.725,.207,.639,ivory)
 }
 box(0,7.417,2.06,3.224,10.396,3.192,ivory)
 for(let j=1;j<4;j++)box(0,[.444,6.31,8.66,12.217][j],2.06,3.62,.274,3.61,stone)
 vestibule(3.661,2.8,2.016,ivory,0x87351d)
 window(0,4.36,3.703,.994,1.688,wood)
 for(let k of [-1,1]){
   box(k*1.512,6.015,3.657,.158,11.951,.167,stone)
   box(k*1.041,7.312,3.919,.571,1.959,.091,banner)
   for(let b of [-1,1])box(k*1.161,13.25,2.06+b*1.137,.201,2.05,.208,wood)
 }
 drum(0,13.217,2.06,1.25,1.316,1.225,amber)
 box(0,14.15,2.06,3.562,.256,3.562,oak)
 record(roofs4,0,16.19,2.06,5.716,4.15,5.716,copper,pi/4)
 bannerPole(0,18.737,2.06,banner)
 drum(0,10.39,3.761,2.779,.27,2.779,ink,0,0,pi/2)
 drum(0,10.39,3.929,2.472,.091,2.472,ivory,0,0,pi/2)
 for(let j=0;j<12;j++)box(S(j*pi/6)*1.016,10.39+C(j*pi/6)*1.016,4.016,.072,.231,.084,wood,0,-j*pi/6)
 const clockPos=M.clone()
 orient(S(3.5*step)*16.96,C(3.5*step)*16.96,3.5*step+pi)
 shell(6.85,6.141,7.001,0xc1b29e,1.946,2.391,1.02,3.918,3.775,base,stone)
 rug(0,.561,1.39,4.731,0x923235)
 box(0,.49,-2.086,2.11,.998,.728,ivory)
 detail(0,1.044,-2.086,2.233,.157,.781,stone)
 detail(0,.618,-1.69,1.073,.799,.081,banner)
 detail(0,3.861,-2.706,1.981,4.298,.121,base)
 light(0,3.861,-2.629,1.763,4.071,.053,0x427fcf)
 for(let j=0;j<5;j++)light(0,2.266+j*.798,-2.578,.53,.53,.052,j%2?0xc94239:0x51bea6,0,pi/4)
 detail(0,3.841,-2.523,.091,4.074,.073,amber)
 for(let k of [-1,1]){
   for(let j=0;j<3;j++){
     const z=-.792+j*1.138
     box(k*1.871,.308,z,1.763,.477,.428,wood)
     detail(k*1.871,.579,z,1.84,.093,.516,oak)
     box(k*1.871,.843,z+.229,1.786,.51,.093,wood)
     detail(k*1.871,1.124,z+.229,1.858,.084,.108,oak)
     box(k*2.979,3.256,z-.379,.23,6.496,.211,base)
     detail(k*1.631,5.849,z-.379,3.37,.171,.168,wood,0,-k*.485)
   }
   lantern(k*.873,1.299,-2.135)
   for(let n of [-1,1])light(k*3.119,3.513,n*1.33,.071,2.669,.697,n===1?0x46a8b7:0x718bd9)
 }
 for(let j=0;j<6;j++){
   const a=j*pi/3
   detail(.876*S(a),4.925,.876*C(a),.034,3.851,.033,ink)
   lantern(.876*S(a),2.989,.876*C(a))
 }
 gable(6.85,6.141,6.982,3.771,slate,0xcabda6)
 for(let k of [-1,1]){

   for(let j=-1;j<=1;j++){
     box(k*3.49,3.46,j*2.81,.42,7.09,.41,base)
     light(k*3.465,4.06,j*1.675,.09,3.457,.818,0xffb752)
   }
 }
 box(0,7.58,1.794,3.21,10.72,3.63,0xe4d0a5)
 for(let j of [6.223,10.12,12.853])box(0,j,1.794,3.7,.261,3.995,stone)
 for(let k of [-1,1])window(k*.659,11.475,3.645,.573,1.853,base)
 vestibule(3.613,3.07,1.946,0xe4d0a5,oak)
 drum(0,6.902,3.689,2.286,.139,2.286,base,0,0,pi/2)
 light(0,6.916,3.776,1.286,1.286,.134,0x6bdaff,0,pi/4)
 record(needles,0,17.372,1.8,5.54,9.02,5.54,slate)
 box(0,22.152,1.8,.134,1.793,.14,amber);box(0,22.426,1.8,.95,.132,.14,amber)
 // Compact inner district, then stagger the two outer bands.
 for(let j=0;j<8;j++)if(j!==3&&j!==4)home(step*(j+.5),16.931,6.02+r()*.47)
 const sites=[]
 for(let j=0;j<8;j++)for(let k of [.318,.682])sites.push({a:step*(j+k),rad:29.67})
 for(let j=sites.length-1;j>0;j--){const k=Math.floor(r()*(j+1));[sites[j],sites[k]]=[sites[k],sites[j]]}
 if(grade>1)for(let j=0;j<8;j++)for(let k of [.199,.5,.801])sites.push({a:step*(j+k),rad:43.116})
 for(const site of sites){
   if(houses.length<size)home(site.a,site.rad,5.322+r()*1.088)
   else tree(S(site.a)*site.rad,C(site.a)*site.rad,1.03+r()*.733)
 }
 for(let j=0;j<8;j++)for(let k=0;k<4;k++){
   const a=step*(j+.149+r()*.696),d=outer+4.65+r()*1.86
   tree(S(a)*d,C(a)*d,.724+r()*.945)
 }
 // Market stalls face inward. Their displays reflect the town's supplies.
 const stalls=[]
 for(let n=0;n<6;n++){
   let a=step*([.5,1.5,2.5,5.5,6.5,7.5][n])
   stalls.push(a)
   orient(S(a)*8.9,C(a)*8.9,a+pi)
   const c=[red,copper,banner,0xde8217,0x596ebe,0x788e37][n]
   box(0,.415,.512,3.66,.847,1.041,oak)
   box(0,.916,.512,3.88,.104,1.19,wood)
   for(let k of [-1,1]){
     for(let b of [-1,1])box(k*1.674,1.347,b*1.066,.132,2.826,.14,wood)
     for(let j=-4;j<=4;j++){
       box(j*.461,2.717,k*.639,.471,.095,1.497,j%2?ivory:c,0,0,k*.463)
       box(j*.461,2.297,k*1.301,.472,.279,.086,j%2?ivory:c)
     }
   }
   const item=['grain','fish','timber'][n%3],count=Math.min(16,Math.max(0,Math.ceil((city.goods?.[item]??24)*.5)))
   for(let j=0;j<count;j++){
     if(item==='timber')box(j%8*.416-1.462,1.089+.173*(j>>3),.552,.317,.163,1,j%2?wood:oak)
     else record(globes,j%8*.414-1.444,1.089,.267+.492*(j>>3),.37,item==='fish'?.197:.352,.451,item==='fish'?0x75c4dc:j%2?0xf39f22:0x9eb237)
   }
   light(1.552,2.004,1.132,.189,.316,.185,amber)
 }
 orient()
 drum(0,.307,0,5.069,.624,5.069,stone)
 drum(0,.641,0,4.496,.103,4.496,0x49a9c8)
 drum(0,1.32,0,.765,1.786,.765,0xd7c2a6)
 drum(0,2.14,0,2.521,.367,2.521,stone)
 drum(0,2.33,0,2.259,.124,2.259,0x71d0d9)
 drum(0,2.777,0,.411,.948,.411,base)
 record(globes,0,3.534,0,.987,1.575,.987,amber)
 for(let bed of extraBeds){
   houses[bed.house].beds.push(town.userData.beds.length)
   town.userData.beds.push(bed)
 }
 leaves=batch(unitBox(),hinges.length*11,undefined,true)
 leaves.userData.noCollision=true
 animateDoors(0)
 // Static instances share buffers by silhouette instead of by house.
 bake(unitBox(),boards);bake(cylinder(),round)
 bake(new T.ConeGeometry(.5,1,4),roofs4);bake(new T.ConeGeometry(.5,1,8),needles);bake(poly(),globes)
 const panes=new T.MeshStandardMaterial({emissive:0xffa442})
 bake(unitBox(),glow,panes,false).userData.noCollision=true
 bake(unitBox(),decor).userData.noCollision=true
 const glassMaterial=new T.MeshStandardMaterial({transparent:true,opacity:.21,roughness:.18,depthWrite:false,emissive:0xffa750})
 bake(unitBox(),glazing,glassMaterial,false).userData.noCollision=true
 const timberFloor=new T.MeshStandardMaterial({roughness:.83})
 timberFloor.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec2 boardUV;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nboardUV=uv;')
   shader.fragmentShader='varying vec2 boardUV;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     vec2 q=boardUV*vec2(3.,17.);
     float strip=floor(q.y),v=fract(q.y),u=fract(q.x+.32*strip);
     float grain=sin(43.*v+4.*sin(q.x*6.+strip)+3.*v);
     diffuseColor.rgb*=.88+.08*cos(strip*43.)+.027*grain;
     diffuseColor.rgb*=.76+.24*smoothstep(.003,.039,min(min(v,1.-v),min(u,1.-u)*5.));
   `)
 }
 bake(unitBox(),floorboards,timberFloor,false).userData.noCollision=true
 const core=size
 const relatives=(city.households||[]).flatMap((head,i)=>head.kin.filter(k=>k.age>=6).map(k=>({head,i,k})))
 const crowdSize=core+relatives.length,B=batch(unitBox(),crowdSize*70+64,undefined,true),D=batch(cylinder(),crowdSize*14+24,undefined,true)
 const drops=batch(poly(),72+crowdSize*3+chimneys.length*4,new T.MeshBasicMaterial({transparent:true,opacity:.66,depthWrite:false}),true,false)
 function part(mesh,x,y,z,w,b,d,c,yaw=0,roll=0,pitch=0){
   O.position.set(x,y,z);O.scale.set(w,b,d);O.rotation.set(pitch,yaw,roll,'YXZ');O.updateMatrix()
   mesh.setMatrixAt(mesh.count,O.matrix.premultiply(M));mesh.setColorAt(mesh.count++,tint.set(c))
 }
 const names=['Amel','Beren','Cora','Davin','Elka','Finn','Gia','Helm','Iris','Jules','Kira','Lars','Mira','Nils','Ola','Pavel','Quinn','Rosa','Sven','Thea','Una','Vale','Wren']
 const jobs=['Baker','Weaver','Courier','Mason','Merchant','Carpenter','Florist','Guard','Potter','Fiddler','Herbalist',city.port?'Dockhand':'Forester']
 const work=['Selling bread','Trading linen','Delivering mail','Repairing masonry','Haggling over prices','Carving a beam','Arranging flowers','Guarding the square','Packing pottery','Playing a tune','Sorting herbs',city.port?'Checking the quay':'Counting logs']
 const dark=0x292334
 const places=['The bakers’ row','Linen market','The courier post','Masons’ yard','The exchange','Carpenters’ market','Flower market','The town gate','Potters’ row','The fountain square','Herb market',city.port?'The east quay':'The timber yard']
 const style=random((city.seed||1)^0xa4b7),choice=a=>a[Math.floor(style()*a.length)]
 const hairColors=[0x302123,0x6d3929,0xaf5831,0x381e18,0xd9a054,0x50433f,0xb3a18b]
 const accents=[0xfac152,0x8e2c27,0x729788,0x3d4653,0xeed7ab,0x883054]
 const bodyMatrix=new T.Matrix4(),headMatrix=new T.Matrix4()
 // Each local bone is a box whose long axis joins two points in the gait plane.
 function limb(x,y,z,Y,Z,w,d,c){
   const dy=Y-y,dz=Z-z
   part(B,x,(y+Y)*.5,(z+Z)*.5,w,Math.sqrt(dy*dy+dz*dz)+.024,d,c,0,0,Math.atan2(dz,dy))
 }
 // Walk to the nearest street, then follow its spoke and the inner arcade.
 // Routes are measured in metres so walkers keep pace around corners.
 for(let i=0;i<crowdSize;i++){
   const relative=relatives[i-core],home=houses[(relative?.i??i)%houses.length],job=(relative?.i??i)%jobs.length,skin=pick([0xf2bb8f,0xe19867,0x985633,0xbd754c]),coat=pick([red,banner,copper,0xd79c24,0x4b668a,0xb45b6e,0x48914b])
   let surname=pick(['Voss','Meyer','Brill','Glen','Wolff','Thorn','Novak','Olsen','Roux','Leif'])
   const first=names[i%names.length];if(actors.some(p=>p.name===first+' '+surname))surname+='sen'
   const actor={x:x0,y:y0,z:z0,angle:0,kind:jobs[job],name:first+' '+surname,eyeHeight:1.177,activity:'Opening shop',energy:98}
   if(city.households?.[i]){actor.family=city.households[i];actor.name=actor.family.name}
   Object.assign(actor,{personId:'city:'+city.id+':'+i,cityId:city.id,homeTown:city.name,destination:places[job],inPOV:false})
   if(relative){
    actor.kin=relative.k;actor.household=relative.head
    actor.kind=relative.k.role;actor.name=relative.k.name
    actor.personId='kin:'+city.id+':'+relative.head.id+':'+relative.k.name
   }
   actors.push(actor)
   const path=[],radius=home.radius>38?36.4:home.radius>25?23:11.74,street=Math.round(home.a/step)*step,lane=r()*1.34-.67
   let length=0
   function add(a,d,off=0){
     const x=d*S(a)+off*C(a),z=d*C(a)-off*S(a),tail=path.at(-1)
     if(tail)length+=Math.hypot(x-tail.x,z-tail.z)
     path.push({x,z,length})
   }
   function arc(a,b,d){
     let diff=Math.atan2(S(b-a),C(b-a)),n=Math.ceil(Math.abs(diff)*d/1.68)
     for(let j=1;j<=n;j++)add(a+diff*j/n,d)
   }
   // Begin indoors, then line up with the open jamb before joining the street.
   add(home.a,home.radius+.073,i<houses.length?.283:-.327)
   add(home.a,home.radius-home.front+.54)
   add(home.a,home.radius-home.front-.764)
   add(home.a,radius);arc(home.a,street,radius);add(street,11.6,lane)
   const ring=4.384+r()*1.476,stand=stalls[(i*5+Math.floor(i/6))%6]
   add(street,ring,lane)
   const remote=job===11||job===7||job===2
   const aim=remote?(job===11?pi/2:Math.floor(r()*8)*step):stand
   arc(street,aim,ring)
   add(aim,remote?(job===11?outer+3:22+12*r()):6.781,r()*1.742-.871)
   walkers.push({actor,home,relative,path,length,job,skin,coat,aim,hair:choice(hairColors),style:i%6,trim:choice(accents),trousers:choice([0x52434b,0x443635,0x3e514a,0x44526c]),scale:.94+style()*.114,offset:r()*99,pace:1.186+r()*.452,dwell:7+r()*16,shift:r()*1.6})
 }
 function person(w,t,hour){
   const {actor:a,path,length,job,skin,coat,aim,pace,offset,dwell,shift}=w
   const open=hour>=5+shift&&hour<20+shift,nightWatch=job===7
   const member=a.kin,head=a.household
   if(member){
    if(!head.kin.includes(member)){a.active=false;return}
    a.kind=member.role;a.stress=clamp(66-head.happiness*.34-member.bond*.32,0,100)
    a.emotion=a.stress>42?'Worried':member.bond>68?'Affectionate':'Content'
   }
   const urge=a.family?null:instinct(a,t,0,member?member.bond*.01:.45)
   const speed=pace*(a.family?.energy<26?.77:1)*(member?.role==='Elder'?.72:1)*(urge?.[3]!=null?.92+urge[3]*.16:1)
   const duration=length/pace,period=duration*2+dwell+6
   const household=a.family||head
   const mealTime=household&&meal(hour,household.id%12)
   const phase=(t+offset)%period,onDuty=mealTime?false:a.family?a.family.working:member?
    hour>7&&hour<(member.role==='Child'?18:20)&&!(urge[2]>.67||urge[4]>.64&&!head.working):open||nightWatch
   const dt=t-w.lastT
   const homePose=(!w.dist||!Number.isFinite(dt)||dt>3)&&(!onDuty||w.inside)?indoor(w,hour,t,dt,{...path[0],y:0,angle:w.home.a},town.userData,onDuty):null
   if(homePose){w.dist=0;w.velocity=0;w.wait=0;w.inward=false}
   const door=town.userData.doors[w.home.doorIndex]
   if(door&&Math.hypot(a.x-x0-door.x,a.z-z0-door.z)<.88&&w.velocity)door.set(true)
   // Reconstruct the route on arrival or a time jump. Otherwise keep momentum through shift changes.
   if(!Number.isFinite(dt)||dt<0||dt>3){
    w.dist=onDuty?clamp((phase>duration+dwell?duration*2+dwell-phase:phase)*pace,0,length):0
    w.inward=onDuty&&phase>duration+dwell
    w.wait=onDuty?Math.max(0,w.dist===length?duration+dwell-phase:w.dist===0?period-phase:0):0
    w.velocity=0
   }else if(!homePose){
    if(!onDuty){w.inward=true;w.wait=0}
    else if(!w.wasOn&&w.dist<.01)w.inward=false
    w.wait=Math.max(0,w.wait-dt)
    const left=w.inward?w.dist:length-w.dist
    const wanted=w.wait?0:Math.min(speed,Math.sqrt(4.8*left))*(w.inward?-1:1)
    w.velocity+=clamp(wanted-w.velocity,-2.4*dt,2.4*dt)
    w.dist=clamp(w.dist+dt*w.velocity,0,length)
    if(w.inward&&w.dist<.004){w.dist=0;w.velocity=0;if(onDuty){w.inward=false;w.wait=6}}
    else if(!w.inward&&length-w.dist<.004){w.dist=length;w.inward=true;w.velocity=0;w.wait=dwell}
   }
   w.lastT=t;w.wasOn=onDuty
   const distance=w.dist,active=onDuty||distance>.001
   let j=1;while(j<path.length-1&&path[j].length<distance)j++
   const p=path[j-1],b=path[j],u=(distance-p.length)/Math.max(.0001,b.length-p.length)
   const x=p.x+(b.x-p.x)*u,z=p.z+(b.z-p.z)*u
   const walking=distance>.001&&distance<length-.001,working=distance>=length-.001
   const returning=w.inward&&!working
   // Anticipate the corner and turn shoulders smoothly as the foot crosses it.
   const heading=(u,v)=>Math.atan2(v.x-u.x,v.z-u.z)
   const turn=(u,v,f)=>u+Math.atan2(S(v-u),C(v-u))*f
   let direction=heading(p,b)
   if(j>1)direction=turn(direction,heading(path[j-2],p),.5*clamp(1-(distance-p.length)/.419))
   if(j<path.length-1)direction=turn(direction,heading(b,path[j+1]),.5*clamp(1-(b.length-distance)/.419))
   let angle=direction+(returning?pi:0)
   if(working||length-distance<.42)angle=turn(angle,aim,clamp(1-(length-distance)/.42))
   if(!walking&&!working)angle=heading(path[0],path[1])
   if(dt>=0&&dt<1)angle=turn(a.angle,angle,1-Math.exp(-dt*11))
   const sideStep=member?(.23+.06*(offset%4))*(member.role==='Spouse'?1:-1):0
   a.x=x0+x+sideStep*C(angle);a.z=z0+z-sideStep*S(angle);a.y=y0+.108;a.angle=angle
   if(a.family)a.name=a.family.name
   a.energy=a.family?a.family.energy:active?Math.round(98-46*((hour+24-5-shift)%24)/24):98
   a.activity=!active?(a.family?.activity||'Resting at home'):working?work[job]:returning?'Returning home':'Heading to work'
   a.reason=active?(working?'On duty in '+city.name:returning?'The errand is complete':'Starting a shift'):'Shops are closed'
   a.destination=!active||returning&&!working?'Home in '+city.name:places[job]
   if(member){
    a.reason=member.role+' in '+head.name.split(' ')[1]+' household'
    a.destination=returning||!active?'Home in '+city.name:places[job]
    a.activity=!active?'At home with family':returning?'Walking home':!working?'Visiting the market':member.role==='Apprentice'?'Learning from '+head.name:member.role==='Child'?'Watching the stalls':'Helping the household'
   }
   const {hair,trim,trousers}=w,scale=w.scale*(member?clamp(.55+member.age*.024,.64,1):1)
   a.portrait??={skin,coat,hair,trim,style:w.style,beard:w.style===2||w.style===5}
   const cooking=homePose?.task==='cook',eating=homePose?.task==='eat',sleeping=homePose?.task==='sleep'
   if(homePose){
    a.x=x0+homePose.x;a.z=z0+homePose.z;a.y=y0+.075+homePose.y
    a.angle=homePose.angle??w.home.a;angle=a.angle
    a.activity=homePose.activity;a.destination='Home in '+city.name
    a.reason=household?'The '+household.name.split(' ').at(-1)+' household':'At home'
   }
   a.atHome=!!homePose
   if(a.chatUntil>t&&!sleeping){a.activity='Talking with Rowan';angle=a.angle=a.chatAngle??angle}

   const stride=homePose?.moving?1:walking?clamp(Math.min(distance,length-distance)/.334):0
   const gaitPhase=homePose?.moving?t*7+offset:(distance*(returning?-1:1))*tau/1.027+offset
   const pulse=t*.935+offset,breath=.0095*S(pulse*2.57),gait=S(gaitPhase)*stride
   const hip=sleeping?.566:.588-.043*gait*gait
   const toolBeat=working?S(t*3.5+offset):0,lean=working&&(job===3||job===5||job===8)?.133+.077*toolBeat:0
   const chest=hip+.224+breath,neck=chest+.205,headY=neck+.15-(sleeping?.036:0)
   a.eyeHeight=(headY+.024)*scale

   orient(a.x-x0,a.z-z0,angle+.043*gait,a.y-y0)
   if(sleeping){
     if(homePose.mat){
      part(B,0,-.146,0,.568,.079,1.57,0x9f462f)
      part(B,0,-.108,.558,.455,.113,.28,ivory)
     }
     M.multiply(new T.Matrix4().makeRotationY(pi)).multiply(new T.Matrix4().makeRotationX(-pi/2)).multiply(new T.Matrix4().makeTranslation(0,-.625,0))
     a.eyeHeight=.18
   }
   M.scale(O.scale.setScalar(scale));bodyMatrix.copy(M)
   // Fitted tunic, contrasting collar, belt clasp and job-specific layering.
   part(B,0,chest,lean*.53,.372,.393,.243,coat,0,.032*gait,lean)
   part(B,0,hip+.033,0,.385,.133,.273,trousers)
   part(B,0,hip+.071,0,.394,.069,.284,wood)
   part(B,0,hip+.071,.154,.084,.051,.026,amber)
   part(B,0,neck-.036,lean*.81,.337,.061,.266,trim)
   part(D,0,neck+.037,lean*.82,.135,.109,.137,skin)
   if([0,3,5,6,8,10].includes(job)){
     const apron=job===0||job===6?ivory:job===8?0xab5935:oak
     part(B,0,chest-.026,.137+lean*.538,.232,.286,.042,apron,0,0,lean)
     part(B,0,hip-.018,.151,.352,.199,.051,apron)
     part(B,0,hip+.012,.182,.192,.075,.018,trim)
   }else{
     part(B,0,chest,.142+lean*.5,.043,.23,.027,trim)
     for(let k of [-1,1])part(B,k*.119,chest+.127,.138,.096,.105,.039,ivory,0,k*.49)
   }
   for(let side of [-1,1]){
     const dx=.099*side,footZ=sleeping?0:side*gait*.242
     const swing=Math.max(0,side*C(gaitPhase))*stride
     const footY=.102+swing*swing*.128
     const rise=hip-footY,len=Math.hypot(rise,footZ)
     const bend=Math.sqrt(Math.max(.0003,.258*.258-len*len*.25))/Math.max(.1,len)
     const kneeY=(hip+footY)*.5+footZ*bend,kneeZ=footZ*.5+rise*bend
     limb(dx,hip,0,kneeY,kneeZ,.139,.145,trousers)
     limb(dx,kneeY,kneeZ,footY,footZ,.116,.124,trousers)
     limb(dx,footY,footZ,footY*.59+kneeY*.41,footZ*.59+kneeZ*.41,.131,.137,wood)
     part(B,dx,footY-.035,footZ+.046,.139,.115,.226,wood,0,0,.186*swing)
     part(B,dx,footY-.084,footZ+.046,.142,.032,.23,dark)
   }
   // Head, hair and hats turn independently of the shoulders.
   if(!a.inPOV){
   const glance=(sleeping?0:.108*S(pulse*1.397)+.082*S(pulse*.53))
   headMatrix.makeRotationY(glance)
   headMatrix.setPosition(0,headY,lean+.013)
   M.multiply(headMatrix)
   part(B,0,0,0,.263,.264,.241,skin)
   part(B,0,-.103,.021,.21,.093,.194,skin)
   part(B,0,.069,-.062,.292,.163,.172,hair)
   part(B,-.024,.113,.047,.245,.066,.158,hair,0,-.07)
   part(B,0,-.018,.137,.038,.051,.047,skin)
   part(B,0,-.079,.124,.081,.013,.011,0x8c4438)
   const blink=sleeping||(pulse%4.09)<.123
   for(let k of [-1,1]){
     part(B,k*.144,-.011,-.007,.041,.074,.057,skin)
     part(B,k*.061,.022,.126,.03,blink?.006:.034,.013,dark)
     part(B,k*.065,.062,.126,.058,.011,.012,hair,0,k*.103)
     if(w.style===1||w.style===4)part(B,k*.136,-.037,-.044,.044,.231,.124,hair)
   }
   if(w.style===2||w.style===5){
     part(B,0,-.127,.042,.253,.091,.22,hair)
     part(B,0,-.062,.136,.141,.034,.026,hair)
   }
   if(w.style===4)part(D,0,.022,-.187,.148,.142,.149,hair)
   if(w.style===1)part(B,0,-.115,-.139,.152,.238,.092,hair,0,0,.184)
   if(!sleeping){
     if(job===0){
       part(D,0,.147,0,.329,.104,.309,ivory)
       part(D,0,.228,-.021,.391,.091,.357,ivory)
     }else if(job===7){
       part(D,0,.135,0,.358,.165,.351,slate)
       part(D,0,.086,0,.393,.037,.39,stone)
       part(B,0,.243,0,.064,.098,.168,red)
     }else if(job===11||job===10||job===6){
       part(D,0,.148,0,.527,.042,.481,brassColor(job))
       part(D,0,.202,-.023,.296,.105,.288,oak)
       part(D,0,.179,-.023,.309,.042,.298,trim)
     }else if(w.style%3!==1){
       part(D,0,.148,-.021,.33,.088,.322,coat)
       part(D,-.021,.193,-.044,.244,.069,.254,trim)
     }
   }
   M.copy(bodyMatrix)
   }
   // Upper arms counter-swing against the feet. Work poses drive the wrist,
   // with the held prop attached to that same point on each frame.
   for(let side of [-1,1]){
     const dx=side*.237,shoulder=chest+.119
     let upper=-side*gait*.553-.146,lower=upper+.425
     if(sleeping){upper=.12;lower=.19}
     else if(cooking){upper=.87+.24*S(t*4);lower=1.81+.18*C(t*4)}
     else if(eating){upper=.87;lower=side>0?2.21+.63*S(t*3):1.87}
     else if(a.chatUntil>t){upper=.51;lower=1.65+.54*S(t*4)}
     else if(job===7&&side===1){upper=.251;lower=1.65}
     else if(working){
       const beat=side>0?toolBeat:S(t*2.68+offset+.831)
       upper=.466+.242*beat;lower=1.366+.226*beat
       if(side>0&&(job===3||job===5)){upper=.817+.521*beat;lower=upper+.725}
       if(job===9){upper=.96+.184*beat;lower=1.724+.179*beat}
     }
     const sy=shoulder,sz=lean*.72,ey=sy-.242*C(upper),ez=sz+.242*S(upper)
     const wy=ey-.209*C(lower),wz=ez+.209*S(lower)
     limb(dx,sy,sz,ey,ez,.122,.136,coat)
     limb(dx,ey,ez,wy,wz,.099,.114,coat)
     limb(dx,wy,wz,wy+.041*C(lower),wz-.041*S(lower),.115,.121,trim)
     part(B,dx,wy,wz,.099,.102,.101,skin)
     if(sleeping||side<0)continue
     if(cooking){
       part(B,dx,wy+.096,wz,.039,.485,.032,oak,.24*S(t*4))
       part(D,dx,wy-.096,wz,.104,.06,.088,wood)
       for(let n=0;n<3;n++){
        const u=(t*.6+n/3)%1
        part(drops,0,1.09+.45*u,.62+.035*C(t*3),.067,.084,.075,ivory)
       }
       continue
     }
     if(eating){
       part(D,-.135,.947,.37,.33,.101,.33,ivory)
       part(D,-.135,1.002,.37,.282,.015,.282,0xbb5e27)
       part(B,dx,wy,wz,.042,.123,.034,wood)
       continue
     }
     if(job===7){
       part(B,dx+.058,wy+.145,wz,.04,1.674,.04,wood)
       part(B,dx+.058,wy+1.032,wz,.139,.241,.083,slate,0,.173)
     }else if((job===3||job===5)&&working){
       const endY=wy+.281*S(toolBeat+.32),endZ=wz+.266*C(toolBeat+.32)
       limb(dx,wy,wz,endY,endZ,.051,.056,oak)
       part(B,dx,endY,endZ,.197,.108,.106,stone)
     }else if(working&&(job===6||job===10)){
       for(let n=-1;n<=1;n++){
         part(B,dx+n*.039,wy+.097,wz,.026,.253,.031,0x527640,0,-n*.261)
         part(D,dx+n*.069,wy+.233,wz,.105,.079,.096,job===6?(n?red:amber):0x99b534)
       }
     }else if(working&&job===8){
       part(D,dx,wy+.093,wz,.188,.21,.185,0xbc4f2a)
       part(D,dx,wy+.216,wz,.124,.062,.123,oak)
     }else if(working&&job===9){
       part(B,-.048,chest+.055,.341,.481,.133,.187,oak,0,.376)
       part(B,.087,wy,wz,.651,.021,.027,ivory,0,-.49-.296*toolBeat)
     }else if(working&&job===0){
       part(D,0,wy+.042,wz,.479,.049,.271,oak)
       part(D,0,wy+.121,wz,.341,.144,.159,amber)
     }else if(working)part(B,dx,wy+.064,wz,.165,.059,.186,job===2?ivory:trim)
   }
   if(!sleeping&&(job===11||job===2||job===4)){
     part(B,0,chest,-.188,.352,.322,.152,wood)
     part(B,0,chest+.084,-.277,.36,.112,.043,oak)
     part(B,0,chest+.041,-.307,.054,.052,.029,amber)
   }
 }
 function brassColor(job){return job===11?amber:0xc48a32}
 function update(t,hour=12){
   animateDoors(t)
   B.count=D.count=drops.count=0
   glassMaterial.emissiveIntensity=.016+.93*clamp(.4+1.64*C(hour*pi/12))
   panes.emissiveIntensity=.082+1.763*clamp(.4+1.64*C(hour*pi/12))
   M.copy(clockPos)
   for(let n=0;n<2;n++){
     const angle=hour*pi/(n?6:.5),l=n?.59:.924
     part(B,.5*l*S(angle),10.39+.5*l*C(angle),4.128+.039*n,.084,l,.066,ink,0,-angle)
   }
   orient()
   for(let f of flags)for(let j=0;j<6;j++)part(B,f.x+.154+j*.283,f.y+.07*S(t*3-j),f.z+.22*S(t*4-j*.7),.32,.783,.076,j===4?ivory:f.c)
   for(let p of chimneys)for(let j=0;j<4;j++){
     const u=(t*.229+j/4+p.x+60)%1,m=(.199+.73*u)*(1-u**6)
     part(drops,p.x+1.63*u*u,p.y+u*3.369,p.z+.213*S(u*4+t),m,m*.957,m,0xc8c0b5,t+u)
   }
   for(let k=0;k<8;k++)for(let j=0;j<9;j++){
     const u=(t*.95+j/9)%1,d=1.097+u*.847
     part(drops,S(k*step)*d,2.373+.479*u-2.179*u*u,C(k*step)*d,.102,.154,.093,0x91e7f8)
   }
   for(let w of walkers)person(w,t,hour)
   for(let mesh of [B,D,drops]){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true}
 }
 update(0,12)
 return {actors,update}
}







