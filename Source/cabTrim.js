import * as T from 'three'

export function cabTrim(dash,group,box,mesh){
 const g=group(dash),black=0x111c20,brass=0xcf9f57,chrome=0xb0bcbc
 g.name='Passenger / winter kit'
 box(g,.709,-.458,-.605,.294,.246,.02,black)
 box(g,.709,-.458,-.592,.283,.234,.01,0x364447)
 box(g,.712,-.406,-.583,.073,.023,.011,black)
 box(g,.712,-.401,-.576,.066,.007,.005,chrome)
 function print(w,h,x,y,z,art){
  const c=document.createElement('canvas');c.width=640;c.height=320
  art(c.getContext('2d'))
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
  const m=mesh(g,new T.PlaneGeometry(w,h),0xffffff,x,y,z)
  m.material.map=tex;return m
 }
 box(g,.729,-.353,-.583,.198,.053,.009,brass)
 print(.193,.049,.729,-.353,-.578,(c)=>{
  c.scale(1,2);c.fillStyle='#134249';c.fillRect(0,0,640,160)
  c.strokeStyle='#e3c588';c.lineWidth=5;c.strokeRect(9,9,622,142)
  c.fillStyle='#ffa256';c.beginPath();c.arc(106,72,39,0,7);c.fill()
  c.fillStyle='#f9ebcd';c.fill(new Path2D('M30 119L75 46L101 78L127 60L168 119Z'))
  c.font='italic bold 77px Georgia';c.fillText('SNOWLINE',183,90,425)
  c.font='bold 25px monospace';c.fillText('4 × 4   •   MOUNTAIN SERIES',190,126)
  for(const x of [25,615])c.fillRect(x,72,8,8)
 })
 box(g,.708,-.532,-.561,.289,.102,.053,0x5c3926)
 const map=print(.196,.113,.712,-.461,-.551,c=>{
  c.fillStyle='#f3daaa';c.fillRect(0,0,640,320)
  for(let j=0;j<34;j++){
   c.beginPath();c.ellipse((j*131)%675,(j*83)%340,56,28,j,0,7)
   c.fillStyle='#53765042';c.fill()
  }
  c.lineWidth=20;c.strokeStyle='#649bac';c.stroke(new Path2D('M192 0Q360 70 250 180T540 310'))
  for(let j=0;j<8;j++){
   c.lineWidth=4;c.strokeStyle='#fff4d2';c.stroke(new Path2D('M'+j*90+' 0l65 320M0 '+j*45+'l640 -40'))
  }
  c.strokeStyle='#b92922';c.lineWidth=10;c.stroke(new Path2D('M35 258L94 132L340 109L425 176L557 66M533 54L576 81M575 49L539 87'))
  c.fillStyle='#163743';c.font='bold 38px Georgia';c.fillText('NORTH PASS',21,52)
  for(let i=1;i<=3;i++)c.fillRect(i*160,0,2,320)
 })
 map.rotation.z=.08;map.rotation.x=-.35
 box(g,.707,-.54,-.524,.293,.091,.017,0x76492e)
 box(g,.707,-.494,-.522,.296,.009,.021,brass)
 const bottle=group(g,.594,-.492,-.478)
 for(const [y,r,h,color] of [[0,.038,.219,0x236562],[.109,.039,.018,chrome],[.127,.032,.024,black],[.148,.039,.041,0xcc5a29],[.169,.038,.005,chrome],[-.103,.04,.02,black],[.076,.039,.006,brass]]){
  mesh(bottle,new T.CylinderGeometry(r,r,h,20),color,0,y,0)
 }
 box(g,.599,-.621,-.514,.094,.03,.178,black)
 mesh(bottle,new T.TorusGeometry(.041,.003,6,24),black,0,-.064,0).rotation.x=Math.PI/2
 return g
}
