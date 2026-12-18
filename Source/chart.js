import {roads} from './country.js'
import {random} from './world.mjs'
export function countryChart(h,actors,seed){
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d'),r=random(seed)
 canvas.width=880;canvas.height=752
 const point=(x,z)=>[440+5*x,354+5*z]
 for(let j=0;j<752;j+=2)for(let i=0;i<880;i+=2){
 let x=(i-440)/5,z=(j-354)/5,y=h(x,z)
 g.fillStyle=y<-5?'#15465a':y<-.9?'#266779':y<0?'#50a39c':y<1?'#e9c57f':y<3?'#b5b459':y<6?'#789654':y<10?'#546e52':y<17?'#795f43':'#fff4d5'
 g.fillRect(i,j,2,2)
 g.fillStyle='rgba(17,29,41,'+r()*.093+')';g.fillRect(i,j,2,2)}
 g.lineJoin='round'
 function draw(points,color,width){
 g.beginPath();for(let a of points)g.lineTo(...point(...a))
 g.lineWidth=width;g.strokeStyle=color;g.stroke()}
 for(let path of roads){draw(path,'#58382a',6);draw(path,'#ffe49a',3)}
 g.setLineDash([5,7])
 draw([[-48,-25],[-33,-34],[-12,-32],[0,-27],[0,-47]],'#fffaf1',4)
 draw([[-57,34],[-57,66],[0,69],[54,66],[54,34]],'#9eddd5',3)
 draw([[0,54],[0,68]],'#9eddd5',3)
 g.setLineDash([])
 for(let i=0;i<380;i++){
 let x=r()*166-83,z=r()*140-64,[a,b]=point(x,z),y=h(x,z)
 if(y>3&&y<8){
 g.fillStyle='#203e325e';g.beginPath();g.moveTo(a,b-6);g.lineTo(a+5,b+5);g.lineTo(a-5,b+5);g.fill()}
 if(y<-5&&r()<.3)draw([[x-.8,z],[x+.8,z]],'#ffffff5e',2)}
 for(let a of actors){
 if(!['Sailor','Climber','Fisher','Pilgrim','Whale','Stag','Grower'].includes(a.kind))continue
 let [x,y]=point(a.x,a.z);g.beginPath();g.arc(x,y,a.kind==='Sailor'?6:3,0,Math.PI*2);g.fillStyle=['Whale','Fisher'].includes(a.kind)?'#b9eff1':'#ffae36';g.fill();g.strokeStyle='#694124';g.lineWidth=1;g.stroke()}
 g.fillStyle='#ffecc7';g.font='38px Georgia';g.fillText('✥',794,75)
 return canvas.toDataURL()
}

