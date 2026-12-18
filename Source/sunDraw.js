// Golden-hour skill round. Coin motion is ballistic in screen space so the
// same five arcs are playable at every camera zoom and aspect ratio.
export function sunDraw(layer,state,tone,notify){
 const ctx=layer.getContext('2d'),particles=[],coins=[]
 let elapsed=0,hits=0,active=false,flash=0
 function start(){
  if(active||state.cooldown>0)return
  active=true;layer.hidden=false;hits=elapsed=0;coins.length=particles.length=0
  for(let i=0;i<5;i++)coins.push({x:.16+i*.17,delay:i*.73,d:i%2?-1:1,hit:false})
  tone(176,.54,.06)
 }
 function hit(x,y){
  const coin=coins.find(o=>!o.hit&&o.visible&&Math.hypot(x-o.px,y-o.py)<o.r+12)
  if(!coin)return
  coin.hit=true;hits++;flash=.19
  tone(510+hits*94,.24,.055);tone(138,.14,.04)
  particles.push({x:coin.px,y:coin.py,life:.18,ray:true})
  for(let i=0;i<25;i++){
   let a=Math.random()*6.28,v=38+Math.random()*198
   particles.push({x:coin.px,y:coin.py,vx:v*Math.cos(a),vy:v*Math.sin(a),life:.25+Math.random()*.44})
  }
 }
 function update(dt){
  flash=Math.max(0,flash-dt)
  if(!active)return
  const w=innerWidth,h=innerHeight,dpr=Math.min(2,devicePixelRatio)
  if(layer.width!==Math.round(w*dpr)||layer.height!==Math.round(h*dpr)){
   layer.width=Math.round(w*dpr);layer.height=Math.round(h*dpr)
  }
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);elapsed+=dt
  const vignette=ctx.createRadialGradient(.5*w,.46*h,h*.14,.5*w,.46*h,w*.65)
  vignette.addColorStop(0,'#f8ac310d');vignette.addColorStop(1,'#411005b8')
  ctx.fillStyle=vignette;ctx.fillRect(0,0,w,h)
  for(const o of coins){
   const t=(elapsed-o.delay-.17)/2.46
   o.visible=t>=0&&t<=1&&!o.hit
   if(!o.visible)continue
   const x=o.px=(o.x+o.d*.15*(t-.5))*w,y=o.py=h*(.87-(.56+o.x*.13)*4*t*(1-t))
   const r=o.r=Math.max(17,Math.min(34,h*.045,w*.049))
   ctx.save();ctx.translate(x,y);ctx.rotate(t*2*o.d)
   ctx.shadowColor='#ffac2f';ctx.shadowBlur=17
   ctx.scale(.72+.28*Math.cos(8*t)**2,1)
   for(const [size,color] of [[1.07,'#6e351a'],[1,'#ffeaa4'],[.91,'#ffa72a'],[.79,'#c96416'],[.71,'#f6ad32']]){
    ctx.beginPath();ctx.arc(0,0,r*size,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();ctx.shadowBlur=0
   }
   ctx.beginPath()
   for(let j=0;j<10;j++){
    const a=j*Math.PI/5,t=r*(j%2?.28:.66)
    ctx.lineTo(t*Math.sin(a),-t*Math.cos(a))
   }
   ctx.fillStyle='#fff8d5';ctx.fill();ctx.restore()
  }
  for(const p of particles){
   p.life-=dt;if(p.life<=0)continue
   ctx.globalAlpha=Math.min(1,p.life*6)
   if(p.ray){
    ctx.beginPath();ctx.moveTo(w*.49,h*.65);ctx.lineTo(p.x,p.y);ctx.strokeStyle='#ffedac';ctx.lineWidth=2;ctx.stroke()
   }else{
    p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=340*dt
    ctx.fillStyle='#ffdf84';ctx.fillRect(p.x,p.y,4,4)
   }
  }
  ctx.globalAlpha=1
  if(elapsed>5.73||hits===5&&flash===0){
   active=false;layer.hidden=true
   const reward=(hits*3+(hits===5?10:0))*(state.perks?.prize?5:1)
   state.coins+=reward;state.best=Math.max(state.best,hits);state.cooldown=state.perks?.clock?10:22
   notify((hits===5?'Perfect draw':'Quick draw')+' · '+hits+'/5  ·  +$'+reward)
  }
 }
 return {hit,start,update,get active(){return active},get hits(){return hits},get flash(){return flash}}
}
