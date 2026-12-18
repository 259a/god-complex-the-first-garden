import * as T from 'three'

// Roofless cutaways share the exterior footprint. The south wall is cut at the sill.
export function rooms(scene,sites){
 const wood=0x885840,plank=0xc9915e,walnut=0x583c32,iron=0x263746,steel=0x607587,red=0xb73d33,blue=0x236c87,
  green=0x36716a,white=0xf0f6fc,linen=0xe4d7b7,gold=0xf9b450,coal=0x16212c,ice=0xb0d3e7
 const cube=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(.5,.5,1,14)
 const matte=new T.MeshStandardMaterial({roughness:.85}),lit=new T.MeshBasicMaterial()
 const lamp=new T.PointLight(0xffd498,12,9,1.65)
 scene.add(lamp);lamp.visible=false
 const units=sites.map(({x,z,kind})=>{
  const root=new T.Group(),list=[[],[],[]],o=new T.Object3D()
  root.position.set(x,0,z-10);root.name=kind+' · ground floor';scene.add(root);root.visible=false
  const lodge=kind==='lodge',clinic=kind==='clinic',radio=kind==='radio',market=kind==='market',mill=kind==='mill'
  const trim=lodge?red:clinic?blue:market?green:radio?iron:mill?wood:red
  function b(x,y,z,w,h,d,c,shape=0,roll=0,yaw=0){
   o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(0,yaw,roll);o.updateMatrix()
   list[shape].push([o.matrix.clone(),c])
  }
  b(0,-.085,0,9,.19,6,iron)
  const tiles=clinic||market
  for(let j=0;j<12;j++)for(let i=0;i<(tiles?18:3);i++){
   const w=tiles?.5:3
   b(-4.5+w*(i+.5),.024,j*.5-2.75,w-.012,.032,.486,tiles?((i+j)%2?ice:0xa1b7bf):[wood,0x926443,0x986f4e][(2*i+j)%3])
  }
  b(0,1.46,-2.93,9,2.92,.16,lodge||mill?wood:linen)
  for(let i=0;i<10;i++)b(0,i*.275+.17,-2.835,8.85,.022,.026,lodge||mill?walnut:0xbaad91)
  b(0,2.94,-2.93,9.1,.135,.29,white)
  b(0,1.17,-2.77,8.9,.13,.12,trim)
  for(const s of [-1,1]){
   b(s*4.4,1.17,0,.2,2.34,6,trim)
   b(s*4.4,2.39,0,.29,.125,6.07,white)
   b(s*2.9,.28,2.89,3.2,.56,.22,trim)
   b(s*2.9,.6,2.89,3.24,.088,.24,white)
   b(s*1.36,.78,2.85,.139,1.56,.23,walnut)
   const X=s*2.68
   b(X,1.94,-2.74,1.94,1.49,.13,walnut)
   b(X,1.94,-2.658,1.77,1.32,.04,0x85a9c7,2)
   b(X,1.94,-2.618,.054,1.32,.05,linen);b(X,1.94,-2.61,1.77,.055,.06,linen)
   b(X,1.33,-2.59,1.77,.1,.09,white)
   b(s*1.41,2.43,-2.69,.28,.47,.245,iron);b(s*1.41,2.44,-2.54,.22,.34,.09,clinic?white:0xffc16d,2)
  }
  b(0,.053,2.33,1.89,.023,.93,iron)
  for(let j=0;j<7;j++)b(0,.068,2.01+j*.108,1.74,.008,.041,steel)
  if(lodge){
   b(0,.058,.13,4.51,.034,2.72,red)
   for(const k of [-1,1]){
    b(k*2,.078,.13,.06,.009,2.54,linen)
    b(0,.078,.13+k*1.21,4.08,.009,.057,linen)
    for(let j=-3;j<=3;j++)b(j*.47,.082,.13+k*.82,.21,.009,.21,gold,0,0,.785)
   }
   for(let i=0;i<8;i++)for(const k of [-1,1])b(k*.89,.19+i*.275,-2.41,.52,.252,.77,i%2?steel:iron)
   b(0,1.77,-2.46,1.43,.98,.65,steel)
   b(0,1.41,-2.35,2.56,.17,.98,walnut)
   b(0,.68,-2.6,1.33,1.22,.29,coal)
   for(let j=-3;j<=3;j++){
    const h=.52-.08*Math.abs(j)+.23*Math.sin(j*4)
    b(j*.161,.32+h*.5,-2.39,.15,h,.18,j%2?0xff7030:gold,2)
    b(j*.17,.41,-2.19,.045,.61,.05,iron)
   }
   b(0,.23,-2.22,2.36,.26,.78,iron)
  }
  function bed(x){
   const z=.85
   for(const k of [-1,1])for(const m of [-1,1])b(x+k*.42,.34,z+m*1.14,.087,.64,.092,steel)
   b(x,.54,z,1.015,.18,2.44,iron)
   b(x,.72,z,.98,.212,2.36,white)
   b(x,.86,z+.33,.98,.105,1.72,clinic?green:blue)
   b(x,.89,z-.84,.74,.17,.451,linen)
   b(x,.929,z+.91,.97,.038,.18,clinic?white:gold)
   if(clinic){
    b(x,.931,z+.15,.22,.04,.65,white);b(x,.931,z+.15,.64,.04,.22,white)
    b(x+.27,1.18,z-1.35,.046,2.24,.046,steel)
    b(x+.114,2.24,z-1.35,.354,.043,.04,steel)
    b(x,2,z-1.35,.23,.39,.16,ice)
   }
  }

  function rack(x){
   for(const k of [-1,1])for(const m of [-1,1])b(x+k*.39,1.07,m*2.19,.07,2.14,.08,iron)
   for(let j=0;j<4;j++){
    const y=.24+j*.51
    b(x,y,0,.92,.074,4.45,steel)
    for(let i=0;i<9;i++){
     if((i+j*5)%7===0)continue
     const Z=i*.48-1.9,c=[green,red,gold,blue,linen][(j*3+i)%5]
     if(mill)b(x,y+.177,Z,.77,.28,.39,plank)
     else{
      b(x,y+.225,Z,.384,.35,.357,clinic?white:c,1)
      b(x,y+.414,Z,.388,.052,.363,clinic?red:ice,1)
      b(x,y+.221,Z,.392,.099,.365,clinic?blue:linen,1)
     }
    }
   }
  }

  if(clinic||lodge)bed(-3.71);else rack(-3.71)
  if(clinic)bed(3.71);else rack(3.71)
  for(const k of [-1,1]){
   const X=k*2.19
   b(X,.51,-2.314,1.88,.96,.75,trim)
   b(X,1.02,-2.314,2,.112,.85,linen)
   for(let j=0;j<3;j++){
    b(X,.222+j*.293,-1.924,1.72,.247,.044,wood)
    b(X,.231+j*.293,-1.86,.42,.059,.09,iron)
   }
  }
  if(!lodge){
   b(0,.54,-2.29,2.39,.988,.83,iron)
   b(0,1.076,-2.29,2.61,.123,.94,steel)
   if(clinic){
    b(0,2,-2.7,1.18,1.19,.21,white)
    b(0,2,-2.569,.33,.91,.1,red);b(0,2,-2.563,.91,.33,.1,red)
    for(let j=-2;j<=2;j++)b(.33*j,1.31,-2.21,.257,.34,.27,j%2?white:green,1)
   }else if(mill){
    b(0,1.22,-2.22,2.13,.148,.33,plank)
    for(let j=0;j<14;j++)b(Math.cos(j*.45)*.44,1.626+Math.sin(j*.45)*.44,-2.26,.2,.21,.07,ice,0,j*.45)
    b(0,1.62,-2.199,.28,.28,.07,iron)
   }else if(market||radio){
    for(const k of radio?[-1,1]:[1]){
     const x=k*.52
     b(x,1.61,-2.36,.89,.76,.31,coal);b(x,1.62,-2.194,.74,.533,.04,0x144b51,2)
     for(let j=0;j<5;j++)b(x-.052*j,1.8-.083*j,-2.161,.58-.1*j,.022,.01,0x83ffbb,2)
     b(x,1.18,-1.95,.79,.086,.201,iron)
     if(radio)b(x,2.26,-2.455,.034,.68,.034,steel)
    }
   }else{
    for(const k of [-1,1]){
     b(k*.46,1.54,-2.34,.66,.82,.41,red)
     b(k*.46,1.972,-2.34,.38,.086,.09,iron)
     b(k*.46,1.57,-2.127,.38,.33,.027,gold)
    }
   }
  }
  list.forEach((items,j)=>{
   if(!items.length)return
   const m=new T.InstancedMesh(j===1?cylinder:cube,j===2?lit:matte,items.length)
   items.forEach(([matrix,c],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,new T.Color(c))})
   m.receiveShadow=true;root.add(m)
  })
  return root
 })
 return function update(px,pz,night){
  lamp.visible=false
  for(const g of units){
   g.visible=Math.abs(px-g.position.x)<5.15&&Math.abs(pz-g.position.z)<4
   if(g.visible){
    lamp.position.copy(g.position);lamp.position.y=3.24
    lamp.visible=true;lamp.intensity=night?22:12
   }
  }
 }
}

