import * as T from 'three'
// Three independent, seamless material samples packed into one mipmapped texture.
function field(){
 const N=256,data=new Uint8Array(N*N*4)
 const wrap=(x,n)=>(x+n)%n
 function hash(x,y,n){
  let a=Math.imul(wrap(x,n),73856093)^Math.imul(wrap(y,n),19349663)
  a=Math.imul(a^(a>>>15),2246822519);return ((a^(a>>>13))>>>0)/4294967296
 }
 function noise(u,v,n){
  u*=n;v*=n
  let x=Math.floor(u),y=Math.floor(v),a=u-x,b=v-y
  a*=a*(3-2*a);b*=b*(3-2*b)
  return (hash(x,y,n)*(1-a)+hash(x+1,y,n)*a)*(1-b)+(hash(x,y+1,n)*(1-a)+hash(x+1,y+1,n)*a)*b
 }
 for(let i=0;i<N*N;i++){
  let x=i%N/N,y=(i/N|0)/N,coarse=noise(x,y,8),grain=noise(x,y,128),fine=hash(i%N,i/N|0,N)
  let warp=.041*noise(x,y,4)+grain*.002
  data[i*4]=255*(coarse*.33+noise(x,y,32)*.22+grain*.24+fine*.21)
  data[i*4+1]=255*(noise(x,y+warp,8)*.45+fine*.15+.2+.195*Math.sin((y+warp)*232.477856))
  data[i*4+2]=255*(.56*noise(x,y,4)+.26*noise(x,y,16)+.18*grain)
  data[i*4+3]=255
 }
 const map=new T.DataTexture(data,N,N)
 map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true
 map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.anisotropy=4;map.needsUpdate=true
 return map
}
const pigment=`
 vec3 fib=texture2D(finishMap,vFinish*.49).rgb;
 vec3 dye=diffuseColor.rgb;
 float warmth=smoothstep(.015,.18,dye.r-dye.b);
 float wood=warmth*(1.-smoothstep(.33,.74,dye.g));
 float row=vFinish.y*5.;
 float phase=fract(row);
 vec2 bricks=fract(vec2(vFinish.x*2.1+floor(row)*.5,row));
 vec2 edge=min(bricks,1.-bricks);
 float joint=1.-smoothstep(.009,.044,min(edge.y,edge.x*2.));
 float seam=1.-smoothstep(.002,.021,min(phase,1.-phase));
 float relief=mix((fib.r-.5)*.32-joint*.12,(fib.g-.5)*.37-seam*.16,wood);
 diffuseColor.rgb*=1.+relief*(1.-smoothstep(12.,42.,-vViewPosition.z));
`
const ground=`
 vec3 soilGrit=texture2D(finishMap,vFinish*.34).rgb;
 float mottling=texture2D(finishMap,vFinish*.047).b;
 float fleck=smoothstep(.69,.8,soilGrit.r);
 diffuseColor.rgb*=.98+.27*(mottling-.5)+.33*(soilGrit.r-.5)+.14*(soilGrit.b-.5);
 diffuseColor.rgb+=vec3(.047,.036,.02)*fleck;
`
const earth=`
 float beach=1.-smoothstep(.48,1.93,vElevation);
 float wetPatch=smoothstep(.55,.73,mottling+.14*(soilGrit.b-.5))*(1.-smoothstep(4.,16.,vElevation));
 float ripple=sin(vFinish.y*38.+sin(vFinish.x*3.1)*1.4+soilGrit.b*2.);
 float closeDetail=1.-smoothstep(7.,32.,length(vViewPosition));
 vec3 mud=mix(vec3(.094,.048,.022),vec3(.26,.155,.07),soilGrit.r)+.025*soilGrit.b;
 diffuseColor.rgb=mix(diffuseColor.rgb,mud,wetPatch*.8);
 vec3 sand=vec3(.77,.56,.31)*(.74+.35*soilGrit.r+.075*ripple*closeDetail);
 diffuseColor.rgb=mix(diffuseColor.rgb,sand*mix(.53,1.,smoothstep(.12,.68,vElevation)),beach*.89);
 vec3 rockNormal=normalize(cross(dFdx(vec3(vFinish.x,vElevation,vFinish.y)),dFdy(vec3(vFinish.x,vElevation,vFinish.y))));
 float exposed=1.-smoothstep(.47,.82,abs(rockNormal.y));
 float layer=vElevation*1.41+mottling*.58+sin(vFinish.x*.25+vFinish.y*.12)*.49;
 float ledge=smoothstep(.09,.19,fract(layer));
 vec3 stone=mix(vec3(.195,.15,.127),vec3(.38,.325,.251),.5+.5*sin(floor(layer)*13.13));
 diffuseColor.rgb=mix(diffuseColor.rgb,stone*(.7+.22*ledge+.15*soilGrit.b),exposed*.82);
`
const paving=`
 vec2 tile=vFinish*vec2(2.75,4.6);
 tile.x+=floor(tile.y)*.5;
 tile+=.064*(soilGrit.gb-.5);
 vec2 lip=abs(fract(tile)-.5);
 float joint=smoothstep(.42,.49,max(lip.x,lip.y));
 float tone=texture2D(finishMap,floor(tile)*.073).b;
 diffuseColor.rgb*=mix(1.,.82+.38*tone-.42*joint,1.-smoothstep(12.,45.,length(vViewPosition)));
`
export function finishes(){
 const map=field(),seen=new WeakSet()
 function update(world){
 world.traverseVisible(mesh=>{
  if(!mesh.isMesh||seen.has(mesh))return
  seen.add(mesh)
  const m=mesh.material
  if(!m?.isMeshStandardMaterial||m.transparent||m.userData.finish||m.emissive.getHex()!==0)return
  const land=!mesh.isInstancedMesh&&m.vertexColors&&mesh.geometry.attributes.color
  const architecture=mesh.isInstancedMesh&&mesh.geometry.type==='BoxGeometry'&&mesh.frustumCulled&&mesh.instanceMatrix.usage!==T.DynamicDrawUsage
  if(!land&&!architecture)return
  const surface=mesh.userData.earth?earth:mesh.userData.paving?paving:''
  const previous=m.onBeforeCompile.bind(m),key=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>key+surface.length+(land?'-lichen':'-carpentry')
  m.userData.finish=true
  m.onBeforeCompile=(sh,gl)=>{
   previous(sh,gl);sh.uniforms.finishMap={value:map}
   const uv=land?'vElevation=position.y+modelMatrix[3].y;vFinish=position.xz+mod(modelMatrix[3].xz,1000.);':`
   vec3 extent=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
   vec3 localFinish=position*extent;
   vFinish=abs(normal.y)>.5?localFinish.xz:abs(normal.x)>.5?localFinish.zy:localFinish.xy;
   vFinish+=mod(instanceMatrix[3].xz,71.);
   `
   sh.vertexShader='varying float vElevation;varying vec2 vFinish;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+uv)
   sh.fragmentShader='varying float vElevation;varying vec2 vFinish;uniform sampler2D finishMap;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+(land?ground+surface:pigment))
  }
  m.needsUpdate=true
 })
 }
 return {update,dispose(){map.dispose()}}
}

