const {chromium}=require('playwright'),{pathToFileURL}=require('url'),assert=require('node:assert/strict')
;(async()=>{
let browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
let page=await browser.newPage({viewport:{width:1280,height:800},offline:true})
let errors=[]
page.on('pageerror',e=>{console.error(e);errors.push(String(e))})
page.on('console',e=>{if(['error','warning'].includes(e.type()))console.log(e.text().slice(0,1300));if(e.type()==='error')errors.push(e.text())})
page.setDefaultTimeout(14000)
let click=async name=>page.getByRole('button',{name,exact:true}).click()
let choose=async key=>page.locator('[data-key="'+key+'"]').click()
let shot=async title=>{await page.waitForTimeout(700);await page.screenshot({path:'Tests/'+title+'.png'});console.log(title)}
await page.goto(pathToFileURL(require('path').resolve('../God Complex.html')).href)
await click('Explore globe')
await shot('orbit')
await choose('land');await shot('port')
for(let k of ['Grower','Climber','Sailor','Fisher','Cat','Monkey','Swift']){
 await choose('list');await choose('who'+k);await shot('life'+k)
 if(['Sailor','Grower','Climber'].includes(k)){await choose('eyes');await shot('pov'+k)}
}
await choose('goods');await choose('buy0');await choose('port1');await choose('sell0');await shot('market')
await choose('close');await choose('sky');await choose('rogue');await shot('wave')
await choose('sky');await choose('hour23');await choose('sky');await choose('stars');await shot('stars')
await choose('map');await shot('map');await choose('to3');await shot('lighthouse')
await choose('exit');await click('Explore globe');await choose('land');await choose('goods')
assert.match(await page.locator('#folio').innerText(),/64 coins/); console.log('Market and reload passed')
assert.deepEqual(errors,[])
}finally{await browser.close()}
})()
