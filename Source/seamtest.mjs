import assert from 'node:assert/strict'
import {Scene,Group} from 'three'
import {geography} from './geography.js'
import {watersheds} from './watersheds.js'
import {society} from './society.js'
import {hamlets} from './hamlets.js'
import {entrances,findLandmark,portal} from './landmarks.js'
import {underworld} from './underworld.js'
import {sight} from './sight.js'
import {traveller} from './traveller.js'
for(const seed of [741,1,8261]){
 const geo=geography(seed,()=>0),civil=society(geo),towns=hamlets(watersheds(geo))
 entrances(geo)
 for(const type of [0,1]){
  const world=new Scene(),state={},g=new Group();world.add(g)
  const s=findLandmark(geo,towns,type),q=geo.opening(Math.floor(s.x/128),Math.floor(s.z/128))
  const depths=underworld(world,geo,state)
  depths.update(s.x,s.z,0)
  const obs=sight();portal(g,q);obs.refresh(world)
  const hero=traveller(world,geo.height,{},obs.solid),p=hero.p
  hero.start(s.x,s.z,s.a)
  const progress=()=>q.dx*(p.x-q.x)+q.dz*(p.z-q.z)
  let maxStep=0,t=0
  function go(w){
   const y=p.y
   hero.update(t+=1/60,1/60,{w,s:!w},s.a,true,null)
   maxStep=Math.max(maxStep,Math.abs(y-p.y))
  }
  for(let j=0;j<650&&progress()<14;j++)go(true)
  console.log(seed,q.name,progress(),p.y-q.y,maxStep)
  assert(progress()>=14&&Math.abs(p.y-q.y+6)<.02)
  for(let j=0;j<800&&progress()>-2.8;j++)go(false)
  assert(progress()<-2.7&&maxStep<.1)
  depths.dispose()
 }
 const world=new Scene(),hero=traveller(world,geo.height,{},()=>false)
 world.userData.flow=geo.flow
 const course=geo.waters(0,0)[0]
 for(const f of [.25,.69]){
  const a=course.points[Math.floor(f*course.points.length)]
  hero.start(a.x,a.z)
  for(let i=0;i<120;i++)hero.update(i/60,1/60,{},0,true,null)
  const p=hero.p,d=(p.x-a.x)*a.dx+(p.z-a.z)*a.dz
  console.log('swim',p.activity,p.y-a.level,d)
  assert(p.activity==='Swimming'&&Math.abs(p.y-a.level)<1.2)
  assert(f<.3?d<.15:d>1)
 }
 towns.dispose()
}
