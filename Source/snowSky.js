import * as T from 'three'

// Sky directions are camera relative. Project the dome at far depth so
// mountains, haze and the moon remain aligned even at highway speeds.
export function snowSky(world){
 const u={clock:{value:0},dark:{value:0},whiteout:{value:0},haze:{value:new T.Color(0xd5e2f5)}}
 const sky=new T.Mesh(new T.SphereGeometry(1,40,20),new T.ShaderMaterial({
  uniforms:u,depthWrite:false,side:T.BackSide,
  vertexShader:`
   varying vec3 dir;
   void main(){
    dir=position;
    gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;
   }`,
  fragmentShader:`
   varying vec3 dir;
   uniform float clock,dark,whiteout;
   uniform vec3 haze;
   float hash(vec2 v){
    vec3 p=fract(vec3(v.xyx)*vec3(.1031,.103,.0973));
    p+=dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
   }
   float n(vec2 q){
    vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
               mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
   }
   float ridges(vec2 q){
    mat2 r=mat2(1.69,1.21,-1.21,1.69);
    float h=.0,a=.51;
    for(int j=0;j<5;j++){
     h+=a*(1.-abs(n(q)*2.-1.));q=r*q+12.;a*=.49;
    }
    return h;
   }
   vec3 mountain(vec3 c,vec2 bearing,float y,float seed,float scale,float base,float height,float opacity){
    vec2 q=bearing*scale+seed;
    float ridge=base+height*ridges(q);
    if(y>ridge+.003)return c;
    vec2 slope=q+vec2(-.003,.004);
    float cut=ridges(slope+vec2(1.8,-1.3)*(ridge-y));
    float frost=smoothstep(.21,.4,cut+(.03+y-ridge)*3.);
    float face=smoothstep(.32,.74,cut+.16*n(q*11.));
    vec3 stone=mix(vec3(.17,.245,.36),vec3(.45,.48,.55),face);
    vec3 snow=mix(vec3(.52,.635,.80),vec3(1.,.886,.806),face);
    vec3 color=mix(stone,snow,frost);
    color=mix(color,color*vec3(.042,.095,.18),dark);
    return mix(c,color,opacity*(1.-smoothstep(ridge-.002,ridge+.002,y)));
   }
   void main(){
    vec3 d=normalize(dir);
    float y=d.y;
    vec2 r=d.xz/max(length(d.xz),.0001);
    vec3 sun=normalize(vec3(-.69,.254,-.85));
    vec3 moon=normalize(vec3(.58,.393,-.91));
    float ds=length(d-sun),dm=length(d-moon);
    vec3 day=mix(vec3(.99,.71,.55),vec3(.112,.355,.69),smoothstep(.075,.71,y));
    day+=vec3(.96,.51,.19)*exp(-ds*4.)+vec3(1.,.89,.68)*(1.-smoothstep(.044,.047,ds));
    vec3 night=mix(vec3(.071,.113,.213),vec3(.003,.008,.038),smoothstep(.03,.58,y));
    if(dark>.001&&y>0.){
     vec2 st=d.xz/(y+1.)*195.;
     vec2 cell=floor(st);
     float h=hash(cell);
     float point=1.-smoothstep(.023,.16,length(fract(st)-.5));
     night+=vec3(.69,.86,1.)*point*step(.964,h)*(.78+.22*sin(clock*2.+h*512.));
     vec2 a=r*3.2+clock*.011;
     float curtain=.275+.36*n(a)+.06*sin(r.x*8.+r.y*6.+clock*.095);
     float ray=y-curtain;
     float silk=exp(-abs(ray)*8.)*smoothstep(-.044,.033,ray)*(.25+.85*n(a*21.+vec2(y*.8,0.)));
     night+=mix(vec3(.035,.63,.46),vec3(.328,.088,.564),smoothstep(.0,.185,ray))*silk;
     night+=vec3(.165,.26,.39)*exp(-dm*8.);
     float pits=n(d.xy*91.)*.13+n(d.xy*46.)*.22;
     night=mix(night,vec3(.91,1.,1.1)-pits,1.-smoothstep(.045,.048,dm));
    }
    vec3 color=mix(day,night,dark);
    if(y>.035){
     vec2 uv=d.xz/(.14+y)*2.25+vec2(clock*.007,0.);
     float cloud=.54*n(uv)+.29*n(uv*2.13)+.17*n(uv*5.6);
     color=mix(color,mix(vec3(.968,.92,.9),vec3(.03,.057,.106),dark),
      smoothstep(.48,.76,cloud)*mix(.72,.37,dark));
    }
    if(y<.37&&y>0.){
     color=mountain(color,r,y,27.,4.,.067,.285,.76);
     color=mountain(color,r,y,51.,7.,.025,.207,.89);
     color=mountain(color,r,y,89.,12.,.017,.123,.95);
    }
    color=mix(haze,color,smoothstep(.005,.155,y)*(1.-whiteout*.83));
    gl_FragColor=vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 }))
 sky.name='Boreal skyline';sky.frustumCulled=false;sky.renderOrder=900
 world.add(sky)
 return (p,t,night,storm)=>{
  u.clock.value=t;u.dark.value=+!!night;u.whiteout.value=+!!storm
  u.haze.value.setHex(night?0x182e4e:0xd5e2f5)
 }
}
