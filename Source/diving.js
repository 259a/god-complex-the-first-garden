import * as T from 'three'
import {kit} from './country.js'
import {random} from './world.mjs'
export function reef(root){
 let display=new T.Group();root.add(display);display.visible=false;display.userData.marine=true
 let t={value:0},light={value:1},rand=random(156)
 const water=new T.Mesh(new T.SphereGeometry(64,36,24),new T.ShaderMaterial({uniforms:{t,light},side:T.BackSide,depthWrite:false,vertexShader:`
 varying vec3 p;
 void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 p;uniform float t,light;
 void main(){
 vec3 n=normalize(p);vec2 plane=n.xz/max(.17,n.y+.08);
 float facets=sin(plane.x*17.+sin(plane.y*12.+t)+t*.83)+sin(plane.y*19.+cos(plane.x*8.-t));
 vec3 c=mix(vec3(.002,.049,.096),vec3(.014,.47,.52),smoothstep(-.37,1.,n.y));
 c+=vec3(.21,.52,.53)*smoothstep(1.2,1.94,facets)*smoothstep(.15,.9,n.y);
 c+=vec3(.38,.72,.79)*pow(max(dot(n,normalize(vec3(.3,.9,-.23))),0.),22.);
 gl_FragColor=vec4(c*(.42+.58*light),1.);
 #include <colorspace_fragment>
 }`}))
 water.renderOrder=-4;display.add(water)
 let sand=new T.Mesh(new T.PlaneGeometry(420,420).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:0x8cbdab,roughness:1}))
 sand.position.y=-9;display.add(sand)
 sand.material.onBeforeCompile=sh=>{sh.uniforms.t=t
 sh.vertexShader='varying vec2 vP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position.xz;')
 sh.fragmentShader='varying vec2 vP;uniform float t;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float ca=sin(vP.x*2.+sin(vP.y*2.+t*.43))+cos(vP.y*1.6+cos(vP.x*1.13+t*.74));
 diffuseColor.rgb*=.38+.56*pow(1.-abs(ca)*.5,7.);`)}
 let {put,batch}=kit(display),stone=batch(new T.DodecahedronGeometry(),1850),kelp=batch(new T.ConeGeometry(1,1,4),6900)
 for(let j=0;j<1650;j++){
 let x=rand()*320-160,z=rand()*306-153,q=.4+rand()**3*2
 put(stone,x,-9,z,q,.66*q,q*.8,j%3?0x315c65:0xc96546,rand()*4)
 for(let k=0;k<4;k++)put(kelp,x+rand()*2-1,-8.44,z+rand()*2-1,.22,1+rand()*4,.18,k===1?0x64ba6d:0x177e65,k,rand()-.5)}
 kelp.material.onBeforeCompile=sh=>{sh.uniforms.t=t;sh.vertexShader='uniform float t;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 transformed.x+=1.45*(position.y+.5)*sin(t*1.9+instanceMatrix[3].x);`)}
 let dust=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(Array.from({length:3900},()=>rand()*38-19),3)),new T.PointsMaterial({color:0x9de8d2,size:.042,transparent:true,opacity:.51}))
 display.add(dust)
 return (enabled,cam,time,day)=>{
 display.visible=enabled
 if(!enabled)return
 light.value=day;t.value=time;water.position.copy(cam.position)
 dust.position.copy(cam.position);dust.rotation.y=time*.017
 }
}

