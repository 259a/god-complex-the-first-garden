import * as T from 'three'
import {random,terrain,clamp} from './world.mjs'
export function continent(seed){
 const {noise:n}=terrain(seed)
 function h(x,z){
 let a=Math.abs(x),s=n(x*.06,z*.06)+n(x*.16,z*.16)*.32+n(x*.36,z*.36)*.1
 let south=32+Math.max(0,23-Math.max(0,a-19)*1.1)+s*3.1
 if(a>=44&&a<=64)south=33.85+clamp(s,-1,1)*.45
 if(a<9)south=56.6+clamp(s,-1,1)*.45
 let preserve=Math.min(1,Math.abs(x+57)/10,Math.abs(x-54)/10,Math.abs(x)/12)
 let bay=(4.1*Math.sin(x*.24)+3.2*Math.sin(x*.47+.65)+1.2*Math.cos(x*.78))*preserve
 let north=63+z+6*s+5*Math.sin(x*.18)+2.4*Math.cos(x*.5)
 let edge=Math.min(73+5*s-a+3.5*Math.sin(z*.25),north,south-z+bay,88-Math.hypot(a,z*1.2)+s*6)
 if(a>42&&z>31)edge=Math.min(edge,34.95-z)
 if(z>55)edge=Math.min(edge,57.55-z)
 let base=2.3+s*1.65+Math.max(0,9-Math.hypot(x+26,z-4)*.65)+Math.max(0,10-Math.hypot(x-24,z+10)*.62)
 if(a<24&&z< -23)base=3+Math.max(0,29-1.45*Math.hypot(x,z+47))+s*.45
 else if(z< -27)base+=Math.max(0,10-Math.abs(z+46)*.41)*(.7+.53*s)
 for(let [cx,cz] of [[-57,27],[54,27],[0,50],[-16,17],[16,17],[-40,5],[38,8]]){
 let u=clamp((Math.hypot(x-cx,z-cz)-8)/6)
 if(u<1)base=(1.24+s*.08)*(1-u)+u*base}
 let pad=clamp((Math.max(Math.abs(a-24),Math.abs(z-16))-8)/2);base=base*pad+(1.25+s*.05)*(1-pad)
 let lake=Math.hypot(x*.8,(z-1)*1.18)+s*1.4-10
 return Math.min(base,edge*(a<24&&z< -23?4:.91),lake*.93)
 }
 return {h,n}}
export function kit(root){
 let obj=new T.Object3D(),c=new T.Color()
 function batch(g,n,lit=false){
 let o=new T.InstancedMesh(g,lit?new T.MeshBasicMaterial():new T.MeshStandardMaterial({flatShading:true}),n)
 o.count=0;o.castShadow=!lit;o.receiveShadow=!lit;o.frustumCulled=false;root.add(o);return o}
 function put(o,x,y,z,w,b,d,col,yaw=0,roll=0,pitch=0){
 if(o.count>=o.instanceMatrix.count)return
 obj.position.set(x,y,z);obj.scale.set(w,b,d);obj.rotation.set(pitch,yaw,roll,'YXZ');obj.updateMatrix()
 o.setMatrixAt(o.count,obj.matrix);o.setColorAt(o.count++,c.set(col))}
 function flush(...list){for(let o of list){o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true}}
 return {batch,put,flush}}
export const roads=[
[[-57,34],[-57,21],[-48,15],[-40,6],[-45,-6],[-48,-25]],
[[54,34],[54,18],[38,8],[46,-9],[47,-25],[27,-33],[11,-27],[0,-27]],
[[-48,15],[-34,26],[-16,27],[0,26],[16,27],[34,26],[54,18]],
[[0,55],[0,39],[0,26]],
[[-40,6],[-33,-12],[-17,-17],[0,-27]],
[[38,8],[24,5],[14,16],[16,27]]]
export function landscape(root,h,n,seed){
 const {put,batch}=kit(root),r=random(seed),tint=new T.Color()
 let g=new T.PlaneGeometry(172,148,258,222).rotateX(-Math.PI/2),p=g.attributes.position
 for(let i=0;i<p.count;i++){let x=p.getX(i)+r()*.22,z=p.getZ(i)+r()*.22;p.setXYZ(i,x,h(x,z),z)}
 g=g.toNonIndexed();g.computeVertexNormals();p=g.attributes.position
 let colors=new Float32Array(p.count*3)
 for(let i=0;i<p.count;i+=3){
 let x=p.getX(i),z=p.getZ(i),y=p.getY(i),slope=g.attributes.normal.getY(i),N=n(x*.065+44,z*.085)
 tint.set(y<.84?0xf0cc89:y>18+N*4?0xfaf8f3:y>9+N*3||slope<.71?0x85817a:y>5?0x789452:N>.39?0xc4b954:N<-.2?0x599451:0x94b848).multiplyScalar(.88+r()*.2)
 for(let k=0;k<3;k++)tint.toArray(colors,(i+k)*3)}
 g.setAttribute('color',new T.BufferAttribute(colors,3))
 const ground=new T.Mesh(g,new T.MeshStandardMaterial({flatShading:true,vertexColors:true}));ground.receiveShadow=ground.castShadow=true;ground.userData.earth=true;root.add(ground)
 let wind={value:0}
 ground.material.onBeforeCompile=shader=>{shader.uniforms.windTime=wind
 shader.vertexShader='varying vec3 worldP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nworldP=position;')
 shader.fragmentShader='varying vec3 worldP; uniform float windTime;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float cover=sin(worldP.x*.134+windTime*.13)+cos(worldP.z*.16+windTime*.065)+.54*sin(dot(worldP.xz,vec2(.32,.24))+windTime*.34);
 float grit=fract(sin(dot(floor(worldP.xz*13.),vec2(12.13,83.27)))*1537.);
 diffuseColor.rgb*=(.95+.1*grit)*(1.-smoothstep(.45,1.7,cover)*.24);`)}
 const wood=batch(new T.BoxGeometry(),5800),fir=batch(new T.ConeGeometry(1,1,7),7500),leaf=batch(new T.DodecahedronGeometry(),3400),flora=batch(new T.ConeGeometry(1,1,4),9500)
 wood.frustumCulled=true;fir.userData.noCollision=leaf.userData.noCollision=flora.userData.noCollision=true
 let paths=[]
 for(let path of roads)for(let i=1;i<path.length;i++){
 let [x,z]=path[i-1],[u,v]=path[i],L=Math.hypot(u-x,v-z),a=Math.atan2(u-x,v-z)
 paths.push([x,z,(u-x)/L,(v-z)/L,L])
 let steps=Math.ceil(L/.42)
 for(let k=0;k<steps;k++){
 let f=(k+.5)/steps,X=x+(u-x)*f,Z=z+(v-z)*f,Y=h(X,Z)
 let slope=Math.atan((h(X+.15*Math.sin(a),Z+.15*Math.cos(a))-h(X-.15*Math.sin(a),Z-.15*Math.cos(a)))/.3)
 put(wood,X,Y+.018,Z,1.98,.09,L/steps*1.15/Math.cos(slope),k%3?0xc19863:0xb88d57,a,0,-slope)
 if(k%17===2){let dx=X+Math.cos(a)*1.32,dz=Z-Math.sin(a)*1.32;put(wood,dx,h(dx,dz)+.35,dz,.15,.88,.16,0x72513a,a)}
 }}
 const clear=(x,z)=>paths.every(([a,b,u,v,l])=>{let t=clamp((x-a)*u+(z-b)*v,0,l);return (x-a-t*u)**2+(z-b-t*v)**2>5})
 let reserved=(x,z)=>z< -22&&x<12&&x> -53||Math.abs(x)<28&&z>6&&z<26||Math.abs(x+52)<11&&Math.abs(z+10)<12||[[54,27],[-57,27],[0,50],[-40,5],[38,8],[26,34]].some(([a,b])=>Math.hypot(x-a,z-b)<10)
 for(let i=0;i<5300;i++){
 let x=r()*146-73,z=r()*115-63,y=h(x,z)
 if(y<.97||y>11||reserved(x,z)||!clear(x,z)||n(x*.11,z*.11)+r()*.5<.04)continue
 let m=.7+r()*1.33
 put(wood,x,y+.65*m,z,.23*m,1.65*m,.23*m,0x59392b)
 if(n(x*.09+28,z*.09)>.15&&y<5){
 let c=[0xf8ad27,0xe36e20,0xb6b633,0x629344][Math.floor(r()*4)]
 put(leaf,x,y+1.96*m,z,1.04*m,1.12*m,.94*m,c,r()*6)
 put(leaf,x+.61*m,y+1.58*m,z+.31*m,.66*m,.78*m,.6*m,c)
 }else for(let j=0;j<3;j++)put(fir,x,y+(1.25+j*.77)*m,z,(1-j*.16)*m,1.82*m,(1-j*.16)*m,[0x184843,0x23644c,0x368050][j],r()*6)
 }
 for(let i=0;i<11500;i++){let x=r()*144-72,z=r()*110-58,y=h(x,z)
 if(y<.85||y>6||!clear(x,z))continue
 put(flora,x,y+.12,z,.093,.28+r()*.35,.105,[0x6e9032,0xe8a247,0xffebbb,0x859933][i%4],r()*6,r()*.55)}
 flora.material.onBeforeCompile=sh=>{sh.uniforms.clock=wind;sh.vertexShader='uniform float clock;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 transformed.x+=.54*(position.y+.5)*sin(instanceMatrix[3].x*.7+instanceMatrix[3].z*.32+clock*1.7);`)}
 return {ground,wind}
}

