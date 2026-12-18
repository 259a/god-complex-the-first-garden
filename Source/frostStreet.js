import * as T from 'three'

const {PI,cos,sin,hypot}=Math
const iron=0x324453,ink=0x1c2631,chrome=0x64788c,red=0xbb3930,cream=0xffebca,orange=0xffa138
const snow=0xeaf5fa,ice=0xb9d3e1,glass=0x254657,blue=0x26537b,green=0x396657
// Furniture and car batches have a shared world frame. No per-object animation loop.
export function street(scene,cars,lights){
 const root=new T.Group(),frame=new T.Matrix4(),obj=new T.Object3D(),tint=new T.Color()
 root.name='Evacuation route';scene.add(root)
 const sets=[[],[],[],[],[],[],[]]
 function place({x,z,a=0}){frame.makeRotationY(a);frame.setPosition(x,0,z)}
 function part(i,x,y,z,w,h,d,c,p=0,yaw=0,r=0){
  obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(p,yaw,r,'YXZ');obj.updateMatrix()
  sets[i].push([obj.matrix.clone().premultiply(frame),c])
 }
 const box=(...a)=>part(0,...a),rod=(...a)=>part(1,...a),drift=(...a)=>part(2,...a)
 const bulb=(...a)=>part(3,...a),halo=(...a)=>part(4,...a),pool=(...a)=>part(5,...a)
 cars.forEach((car,i)=>{
  place(car)
  const k=(car.kind??i)%6,van=k===1||k===4,taxi=k===2,patrol=k===3
  const paint=[0x914434,0xc3bba7,0xde9127,0x314966,0x718477,0x437481][k]
  const front=k===0||k===4,roof=van?2.17:1.57
  box(0,.521,0,1.75,.416,4.154,iron)
  box(0,.818,0,1.859,.477,4.159,paint)
  box(0,.524,-2.101,1.92,.202,.171,chrome)
  box(0,.52,2.127,1.933,.187,.174,iron,0,front?.084:0,front?.088:0)
  box(0,.839,2.092,1.038,.259,.063,ink)
  for(const y of [.793,.891])box(0,y,2.131,.914,.028,.026,chrome)
  box(0,.752,-2.107,.476,.163,.051,cream)
  if(van){
   box(0,1.59,-.51,1.804,1.156,3.014,paint)
   box(0,1.628,.58,1.829,.738,1.025,glass)
   box(0,1.619,1.09,1.69,.847,.19,glass,-.16)
   box(0,1.566,-2.032,.037,1.097,.059,chrome)
   for(const s of [-1,1]){
    box(.444*s,1.726,-2.043,.709,.466,.037,glass)
    box(.914*s,1.189,-1.05,.022,.195,1.886,k===1?red:orange)
    if(k===1){
     box(.917*s,1.669,-1.073,.035,.67,.206,red)
     box(.917*s,1.669,-1.073,.035,.206,.67,red)
    }
   }
  }else{
   box(0,1.306,-.18,1.619,.534,2.138,glass)
   box(0,1.319,.951,1.571,.637,.209,glass,-.548)
   box(0,1.317,-1.294,1.592,.598,.163,glass,.441)
   for(const s of [-1,1]){
    box(s*.812,1.308,-.177,.052,.562,.124,paint)
    box(s*.837,1.318,.945,.055,.647,.082,paint,-.55)
    box(s*.832,1.316,-1.282,.058,.622,.166,paint,.443)
   }
   box(0,1.062,-1.732,1.797,.118,.635,snow)
  }
  box(0,roof,van?-.486:-.18,1.772,.11,van?3.152:2.068,paint)
  box(0,roof+.077,van?-.499:-.176,1.752,.116,van?3.132:1.996,snow)
  if(patrol||k===1){
   box(0,roof+.152,.379,1.268,.094,.247,ink)
   for(const s of [-1,1])box(.41*s,roof+.254,.379,.459,.127,.226,s<0?red:blue)
  }
  if(taxi)box(0,roof+.2,0,.584,.187,.225,orange)
  if(front){
   box(0,1.304,1.649,1.59,.087,1.008,paint,-.49)
   box(.11,1.356,1.649,1.28,.037,.688,snow,-.49)
  }else box(-.059,1.092,1.634,1.694,.106,.721,snow)
  for(const s of [-1,1]){
   box(.749*s,.837,2.111,.287,.192,.052,front&&s>0?ink:cream)
   box(.763*s,.832,-2.105,.269,.186,.052,red)
   box(.944*s,.946,-.392,.046,.05,.23,chrome)
   box(.96*s,1.164,.694,.151,.123,.157,paint)
   for(const z of [1.342,-1.344]){
    rod(.888*s,.369,z,.735,.215,.735,ink,0,0,PI/2)
    rod(.997*s,.369,z,.385,.047,.385,chrome,0,0,PI/2)
    rod(1.025*s,.369,z,.167,.024,.167,iron,0,0,PI/2)
   }
   drift(.79*s,.096,-1.32+s*.334,.769,.485,1.818,ice)
  }
  drift(.48,.074,1.911,1.437,.599,.991,snow)
  if(i%3===1)for(let j=0;j<3;j++)part(6,-.21,1.36+j*.12,1.62,.026,.29,.025,ice,.05,.11,j*.99)
 })
 lights.forEach((l,i)=>{
  place(l)
  const broken=i%11===6
  rod(0,.353,0,.383,.79,.383,iron)
  rod(0,2.597,0,.153,5.16,.153,chrome)
  rod(0,.733,0,.416,.094,.416,orange)
  box(0,5.239,.669,.143,.141,1.609,iron)
  box(0,5.323,.669,.141,.049,1.601,snow)
  box(0,4.854,.379,.095,.095,1.073,chrome,-.786)
  box(0,5.107,1.321,.623,.235,.981,iron)
  box(0,5.26,1.321,.633,.094,.976,snow)
  if(!broken){
   bulb(0,4.987,1.321,.551,.089,.82,0xffdf94)
   halo(0,4.86,1.321,3.07,3.07,1,0xffba6b)
   pool(0,.054,1.321,9.5,9.5,1,0xffb667,-PI/2)
  }
  drift(.147,.088,-.054,1.127,.431,.869,snow)
  switch(i%5){
   case 0:
    box(0,3.227,.121,1.67,.602,.126,green)
    box(0,3.562,.121,1.7,.091,.145,snow)
    box(0,3.237,.198,1.08,.075,.025,cream)
    for(const k of [-1,1])box(.441,3.237+k*.088,.198,.268,.062,.024,cream,0,0,-k*.751)
    break
   case 1:
    rod(.863,.401,0,.351,.783,.351,red)
    rod(.863,.745,0,.429,.094,.429,iron)
    rod(.863,.845,0,.34,.167,.34,snow)
    rod(.863,.515,0,.18,.593,.18,red,0,0,PI/2)
    rod(.863,.415,.166,.199,.143,.199,chrome,PI/2)
    break
   case 2:
    box(.989,.677,0,.111,1.333,.11,iron)
    box(.989,1.285,0,.701,.793,.571,blue)
    box(.989,1.402,.298,.516,.092,.049,ink)
    box(.989,1.714,0,.721,.16,.59,snow)
    box(.989,1.163,.296,.229,.133,.036,cream)
    break
   case 3:
    box(-1.21,.568,0,1.483,.989,.924,green)
    box(-1.21,1.135,0,1.598,.139,.996,iron)
    box(-1.21,1.235,0,1.528,.105,.995,snow)
    for(const k of [-1,1])rod(-1.21+k*.599,.135,0,.262,.831,.262,ink,PI/2)
    box(-1.21,.708,.467,.321,.193,.052,orange)
    break
   case 4:
    box(0,2.928,.163,.817,.82,.091,orange,0,0,PI/4)
    box(0,3.042,.227,.111,.364,.036,ink)
    box(0,2.709,.227,.106,.1,.036,ink)
  }
 })
 frame.identity()
 // Connect adjacent poles on straight stretches, without cutting across blocks.
 for(const l of lights){
  let next=null,len=34
  for(const m of lights){
   if(m===l)continue
   const x=m.x-l.x,z=m.z-l.z,d=hypot(x,z)
   if(d>3&&d<len&&Math.abs(x*sin(l.a)+z*cos(l.a))<.36&&x*cos(l.a)-z*sin(l.a)>0){len=d;next=m}
  }
  if(!next)continue
  const dx=next.x-l.x,dz=next.z-l.z,yaw=Math.atan2(dx,dz)
  const height=u=>5.113-Math.min(.83,len*.058)*4*u*(1-u)
  for(let j=0;j<7;j++){
   const u=(j+.5)/7,y=height(j/7),Y=height((j+1)/7)
   part(6,l.x+dx*u,(y+Y)/2,l.z+dz*u,.03,.03,hypot(len/7,Y-y)+.016,ink,-Math.atan2(Y-y,len/7),yaw)
  }
 }
 const metal=new T.MeshStandardMaterial({roughness:.8,flatShading:true})
 const lamp=new T.MeshBasicMaterial()
 function glow(billboard){
  return new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   uniforms:{strength:{value:0}},
   vertexShader:'varying vec3 tint;varying vec2 vUv;void main(){tint=instanceColor;vUv=uv;'+
    (billboard?'vec4 at=modelViewMatrix*instanceMatrix[3];at.xy+=position.xy*length(instanceMatrix[0].xyz);gl_Position=projectionMatrix*at;':'gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);')+'}',
   fragmentShader:'varying vec3 tint;varying vec2 vUv;uniform float strength;void main(){float d=max(0.,1.-2.*length(vUv-.5));gl_FragColor=vec4(tint,strength*d*d);}'
  })
 }
 const bloom=glow(true),ground=glow(false)
 const cube=new T.BoxGeometry(),plane=new T.PlaneGeometry()
 const geos=[cube,new T.CylinderGeometry(.5,.5,1,9),new T.DodecahedronGeometry(.5),cube,plane,plane,cube]
 const mats=[metal,metal,metal,lamp,bloom,ground,metal]
 sets.forEach((parts,i)=>{
  if(!parts.length)return
  const m=new T.InstancedMesh(geos[i],mats[i],parts.length)
  parts.forEach(([matrix,c],j)=>{m.setMatrixAt(j,matrix);m.setColorAt(j,tint.set(c))})
  m.castShadow=i<3;m.receiveShadow=i<3;root.add(m)
 })
 function update(t,night){
  const n=Number(night)||0,pulse=1+.028*sin(t*4)
  bloom.uniforms.strength.value=n*.54*pulse;ground.uniforms.strength.value=n*.445
  lamp.color.setScalar(.323+n*.677*pulse)
 }
 update(0,0)
 return update
}
