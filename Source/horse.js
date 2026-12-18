import * as T from 'three'
import {clamp} from './world.mjs'
const V=(...a)=>new T.Vector3(...a)
const {sin,cos,PI,abs,sqrt,max}=Math
const smooth=f=>f*f*(3-2*f)

// Local coordinates in metres, muzzle towards +Z. The saddle carries the
// rider, reins and stirrups on the same moving frame.
export function horse(parent){
 const group=new T.Group()
 group.name='Juniper';group.visible=false;parent.add(group)
 function batch(geometry,n){
  const m=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({flatShading:true}),n)
  m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.userData.noCollision=true
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.count=0;group.add(m);return m
 }
 const ellipsoid=batch(new T.DodecahedronGeometry(1),78)
 const block=batch(new T.BoxGeometry(2,2,2),62)
 const rod=batch(new T.CylinderGeometry(1,1,2,7),54)
 const bay=0x98502a,chestnut=0xad572b,copper=0xca7744,shadow=0x683721,mane=0x2e2226
 const hair=0x49302a,boot=0x2b2430,ivory=0xffe6bc,saddle=0x552d25,edge=0x915132
 const brass=0xf3b34d,silver=0x95b5b9,teal=0x207776
 const obj=new T.Object3D(),color=new T.Color(),up=V(0,1,0),dir=V(),plane=V()
 function set(m,c){
  obj.updateMatrix();m.setMatrixAt(m.count,obj.matrix);m.setColorAt(m.count++,color.set(c))
 }
 function shape(m,x,y,z,w,l,d,c,pitch=0,roll=0,yaw=0){
  obj.position.set(x,y,z);obj.scale.set(w,l,d);obj.rotation.set(pitch,yaw,roll,'YXZ')
  set(m,c)
 }
 function line(m,p,q,r,c,d=r){
  dir.subVectors(q,p)
  const len=dir.length();if(len<.0001)return
  obj.position.copy(p).lerp(q,.5)
  obj.quaternion.setFromUnitVectors(up,dir.normalize());obj.scale.set(r,len*.5,d);set(m,c)
 }
 function joint(from,to,pole,l){
  dir.subVectors(to,from)
  const span=dir.length();dir.normalize()
  plane.copy(pole).addScaledVector(dir,-pole.dot(dir)).normalize()
  return from.clone().lerp(to,.5).addScaledVector(plane,sqrt(max(.001,l*l-span*span*.25)))
 }
 const seat={y:1.52,z:-.058,hands:[V(),V()],boots:[V(),V()]}
 function draw(t,phase,pace,gallop,air,land,ground,turn){
  for(const m of [ellipsoid,block,rod])m.count=0
  const stride=pace*(1-air),pulse=sin(t*1.847)*.009
  const lift=(.036*sin(phase*2)+gallop*.057*sin(phase))*stride-land*.65+pulse
  const nod=cos(phase*2+.6)*.044*stride+.018*sin(t*1.6)
  const drift=sin(phase)*.02*stride-clamp(turn,-.7,.7)*.041
  const grade=(ground(0,.64)-ground(0,-.64))*.67*(1-air)
  const pitch=-grade-air*.12+.034*stride*sin(phase)
  const y=1.076+lift
  const ball=(...a)=>shape(ellipsoid,...a),box=(...a)=>shape(block,...a)
  // Round haunch, barrel and shoulder with a darker countershaded belly.
  ball(0,y-.065,0,.347,.308,.778,shadow,pitch)
  ball(0,y,0,.362,.347,.797,bay,pitch)
  ball(0,y+.004+pitch*.54,-.54,.345,.363,.393,bay,pitch)
  ball(0,y+.016-pitch*.51,.51,.309,.389,.362,chestnut,pitch)
  ball(0,y+.268,0,.262,.139,.676,bay,pitch)
  const seatY=y+.444
  seat.y=seatY;seat.z=-.058
  ball(0,y+.263,-.058,.424,.168,.442,teal,pitch)
  box(0,y+.374,-.058,.308,.071,.338,saddle,pitch)
  box(0,y+.425,-.057,.243,.045,.286,edge,pitch)
  box(0,y+.482,-.359,.264,.086,.062,saddle,-.39)
  box(0,y+.471,.247,.235,.073,.063,saddle,.28)
  shape(rod,0,y+.559,.253,.049,.079,.049,edge)
  shape(rod,0,y+.641,.253,.067,.021,.067,brass)
  // Lower neck, poll, cheekbones and muzzle. A line of overlapping locks
  // follows the crest as the horse nods or tucks into a jump.
  const chest=V(0,y+.129,.53),poll=V(drift,y+.786+nod-.74*pitch-.121*air,.991+air*.17)
  const nose=V(drift*1.31,poll.y-.312+nod,poll.z+.393)
  const neck=chest.clone().lerp(poll,.49)
  ball(neck.x,neck.y,neck.z,.242,.559,.269,chestnut,.585+.24*air+pitch)
  ball(drift,poll.y,poll.z,.211,.253,.271,bay,.51)
  ball((poll.x+nose.x)*.5,(poll.y+nose.y)*.5,(poll.z+nose.z)*.5,.176,.19,.329,chestnut,.668)
  ball(nose.x,nose.y,nose.z,.19,.147,.188,shadow,.61)
  ball(nose.x,nose.y-.105,nose.z-.044,.156,.061,.124,mane,.31)
  ball(drift,poll.y+.073,poll.z+.221,.054,.099,.052,ivory,.56)
  line(block,V(drift,poll.y+.069,poll.z+.232),V(nose.x,nose.y+.061,nose.z+.148),.023,ivory,.018)
  for(let i=0;i<8;i++){
   const f=i/7,p=chest.clone().lerp(poll,f)
   ball(p.x-.049-.042*sin(i*.86+t*3)*pace,p.y+.09,p.z-.225+.103*f,.109,.146,.118,i%2?mane:hair,-.41-.64*pace)
  }
  // The dock is fixed. Successive tail segments lag the lateral swing.
  let last=V(0,y+.164+pitch*.61,-.863)
  for(let i=0;i<7;i++){
   const f=(i+1)/7
   const next=V(.177*f*sin(t*2.08-f*1.51),last.y-.127+.061*pace,last.z-.047-.069*pace)
   const w=.091+.045*sin(f*PI)-.043*f
   line(rod,last,next,w,i%2?mane:hair)
   ball(next.x,next.y,next.z,w,.108,w,mane)
   last=next
  }
  for(const k of [-1,1]){
   const side=k>0?1:0
   const eyelid=t%5.38<.086?.009:.04
   ball(drift+k*.177,poll.y+.017,poll.z+.112,.043,eyelid,.055,boot)
   if(eyelid>.02)ball(drift+k*.209,poll.y+.033,poll.z+.135,.012,.012,.014,ivory)
   ball(nose.x+k*.128,nose.y+.021,nose.z+.114,.032,.024,.047,mane)
   const flick=.17*sin(t*1.61+k)
   ball(drift+k*.115,poll.y+.259,poll.z-.028,.068,.155,.062,bay,.21+flick,-k*.23)
   ball(drift+k*.124,poll.y+.284,poll.z+.016,.038,.102,.033,shadow,.23+flick,-k*.23)
   const bit=V(nose.x+k*.179,nose.y+.04,nose.z-.029)
   line(rod,V(drift+k*.209,poll.y+.171,poll.z-.081),bit,.023,saddle)
   ball(bit.x,bit.y,bit.z,.046,.046,.046,brass)
   const hand=seat.hands[side].set(k*.186,seatY+.228+nod*.52,.34)
   const bend=hand.clone().lerp(bit,.48);bend.x+=k*.103;bend.y-=.137+.022*sin(t*4)
   line(rod,hand,bend,.013,saddle);line(rod,bend,bit,.013,saddle)
   // Saddle cloth, piping, rolled leather pouches and adjustable stirrups.
   box(k*.348,y+.156,-.076,.037,.175,.389,teal,pitch)
   box(k*.377,y+.001,-.076,.029,.019,.389,brass,pitch)
   box(k*.342,y+.145,-.416,.079,.148,.151,saddle,pitch)
   box(k*.418,y+.212,-.418,.022,.064,.143,edge,pitch)
   box(k*.439,y+.157,-.413,.012,.031,.024,brass,pitch)
   const toe=seat.boots[side].set(k*.411,seatY-.426,.057)
   line(rod,V(k*.35,seatY-.012,.11),V(k*.489,toe.y-.034,toe.z),.018,saddle)
   box(toe.x,toe.y-.087,toe.z+.044,.096,.018,.063,silver)
   for(const front of [-1,1]){
    // Diagonal trot blends into a four-beat gallop with paired flight.
    const fore=front===1
    const trot=k*front===1?.5:0
    const fast=(fore?.56:.07)+(k>0?.134:0)
    const timing=trot+gallop*(fast-trot-Math.round(fast-trot))
    const f=(phase/(2*PI)+timing+2)%1,support=.44-.185*gallop
    const swing=f<support?0:(f-support)/(1-support)
    const reach=(f<support?.5-f/support:smooth(swing)-.5)*stride*(.92+.531*gallop)
    const dx=.203*k,dz=front*.558+reach
    const base=ground(dx,dz)*(1-air)
    const foot=V(dx,.102+base+(.218+.16*gallop)*stride*sin(PI*swing)+air*(fore?.409:.265),dz-air*(fore?.26:.317))
    const fetlock=foot.clone().add(V(0,.114,-.049))
    const hip=V(dx,y+.048-front*pitch*.552,front*.542)
    const upper=hip.clone().lerp(fetlock,.227)
    upper.z+=fore?-.019:.141
    const knee=joint(upper,fetlock,V(0,0,front),.381)
    const thigh=hip.clone().lerp(upper,.68)
    ball(thigh.x,thigh.y,thigh.z,fore?.133:.169,.252,fore?.159:.206,bay,fore?.147:-.41)
    line(rod,upper,knee,.088,bay,.112)
    ball(knee.x,knee.y,knee.z,.084,.09,.093,shadow)
    line(rod,knee,fetlock,.06,mane,.065)
    line(rod,knee.clone().lerp(fetlock,.61),fetlock,.069,k*front>0?ivory:hair)
    line(rod,fetlock,foot,.075,k*front>0?ivory:hair)
    ball(foot.x,foot.y-.018,foot.z+.037,.089,.082,.13,boot,.29*sin(PI*swing))
   }
  }
  box(nose.x,nose.y+.099,nose.z+.127,.166,.021,.036,saddle,.64)
  for(const m of [block,ellipsoid,rod])m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true
  return seat
 }
 return {group,draw}
}
