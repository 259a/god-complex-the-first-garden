import {cropNames,prices,combines} from './homesteadFields.js'
export function ledger(s,farm,income=farm.income){
 const f=s.farm,p=s.perks??={}
 s.bales??=0
 // Save the due dates in ranch time. Visiting the menu cannot reset the hay trail.
 s.trail??=[]
 const paths=[
 ['Land',...cropNames.map((n,i)=>['land'+i,n,prices[i],i?'Unlock plot '+(i+1):'Starter field',i?['land'+(i-1)]:[],()=>i<f.count,'lot'])],
 ['Fleet',...cropNames.map((n,i)=>['auto'+i,'Combine '+['I','II','III','IV'][i],combines[i],n+' on auto',['land'+i,...(i?['auto'+(i-1)]:[])],()=>i<f.machines,'machine'])],
 ['Works',['water','Sprinklers',35,'Growth +85%',[],()=>f.irrigation,'irrigation'],['turbo','Turbo',155,'All cycles ×1.7',['auto0','water'],()=>f.speed,'speed'],['engine','Diesel',700,'All cycles ×1.35',['turbo']],['market','Rail depot',1900,'Crop sales +50%',['engine','auto2']]],
 ['Hay',['rake','Wide rake',18,'Reach 2.4 m',[]],['twine','Tight twine',85,'$5 per bale',['rake']],['sweep','Hay wagon',320,'Reach 4.5 m',['twine']],['press','Baler',1100,'$12 per bale',['sweep']]],
 ['Rodeo',['brand','Stock brand',45,'$65 per cow',[]],['clock','Pocket watch',115,'Draw every 10s',['brand']],['prize','Prize purse',390,'Draw pays ×5',['clock']],['fair','County fair',940,'$180 per cow',['prize']]]
 ]
 const nodes=paths.flatMap(row=>row.slice(1))
 nodes.push(['mill','Sunday Mill',4000,'All crop sales ×1.3', ['auto3','market','press','fair']])
 const byId=new Map(nodes.map(n=>[n[0],n]))
 const owned=id=>!!(byId.get(id)[5]?.()??p[id])
 function need(n){return n[4].filter(id=>!owned(id)).map(id=>byId.get(id)[1]).join(' + ')}
 function buy(id){
  const n=byId.get(id)??nodes.find(a=>a[6]===id&&!owned(a[0]))
  if(!n||owned(n[0]))return ''
  if(need(n))return 'Requires '+need(n)
  if(s.coins<n[2])return 'Earn $'+(n[2]-s.coins)+' more for '+n[1]
  if(n[6])return farm.buy(n[6])
  s.coins-=n[2];p[id]=true;farm.update(0,s.clock)
  return n[1]+' installed · '+n[3]
 }
 function node(n){
  const [key,name,cost,desc,,,action]=n,done=owned(key),req=need(n),ready=!done&&!req&&s.coins>=cost
  const id=!done&&!req&&action?action:key
  return '<button data-sh="buy-'+id+'" data-node="'+key+'" class="'+(done?'built':req?'gated':ready?'available':'saving')+'" '+(done?'disabled':'')+' title="'+(req?'Requires '+req:desc)+'"><span>'+name+'</span><small>'+desc+'</small><b>'+(done?'✓ Owned':(req?'◆ ':'')+'$'+cost)+'</b></button>'
 }
 function map(notice){
  const count=nodes.filter(n=>owned(n[0])).length
  return '<div class="ledgerHead"><div><small>SUNDAY HILL &nbsp; / &nbsp; '+count+' OF '+nodes.length+'</small><h2>Ranch upgrades</h2></div><div><strong>$'+s.coins+'</strong><small>Auto · $'+income().toFixed(2)+'/s</small></div></div>'+
   '<div class="trailMap">'+paths.map(([name,...row])=>'<div class="branch"><em>'+name+'</em>'+row.map(node).join('')+'</div>').join('')+'</div>'+
   '<div class="finalLine">'+node(nodes.at(-1))+'<div role="status">'+(notice||(p.mill?'★ Every branch complete':'Red means ready. Select a grey upgrade to see what it needs.'))+'</div></div>'
 }
 function next(){
  const n=nodes.filter(n=>!owned(n[0])&&!need(n)).sort((a,b)=>a[2]-b[2])[0]
  return n?'B · '+n[1]+'  '+(s.coins>=n[2]?'ready':'$'+s.coins+' / '+n[2]):'★ Sunday Mill'
 }
 // Each ticket counts only work completed after its issue.
 const jobs=[['bales','Collect hay',12,35],['harvests','Sell crops',5,60],['catches','Corral cattle',1,90]]
 function ticket(){
  const i=s.orders??=0
  const [field,label,amount,reward]=jobs[i%jobs.length]
  const level=Math.min(6,1+Math.floor(i/3))
  s.baseline??=s[field]??0
  const target=amount*level,count=(s[field]??0)-s.baseline
  return {text:label+' '+Math.min(count,target)+'/'+target+' · $'+reward*level,done:count>=target,pay:reward*level}
 }
 function deliver(){
  const job=ticket()
  if(!job.done)return 0
  s.orders++;s.baseline=null;s.coins+=job.pay;ticket()
  return job.pay
 }
 ticket()
 function settle(now){
  const seconds=Math.min(1800,Math.max(0,(now-(s.closedAt??now))/1000))
  s.closedAt=now
  const pay=Math.floor(seconds*income()*.25)
  s.coins+=pay
  return pay
 }
 return {ticket,deliver,paths,nodes,owned,buy,map,next,settle}
}
