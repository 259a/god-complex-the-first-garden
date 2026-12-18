const {chromium}=require('playwright'),{pathToFileURL}=require('url'),assert=require('node:assert/strict')
;(async()=>{
let browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
let page=await browser.newPage({viewport:{width:1024,height:680},offline:true})
let errors=[]
page.on('pageerror',e=>{console.error(e);errors.push(String(e))})
page.on('console',e=>{if(['error','warning'].includes(e.type()))console.log(e.text().slice(0,1300));if(e.type()==='error')errors.push(e.text())})
page.setDefaultTimeout(55000)
let click=async name=>page.getByRole('button',{name,exact:true}).click()
let choose=async key=>page.locator('[data-key="'+key+'"]:visible').last().click()
let shot=async title=>{await page.waitForTimeout(700);await page.screenshot({path:'Tests/'+title+'.png'});console.log(title)}
await page.goto(pathToFileURL(require('path').resolve('../God Complex.html')).href)
let spawn=async (x,z,angle)=>{
 await page.evaluate(({x,z,angle})=>localStorage.setItem('gc.planet.3',JSON.stringify({walker:{seed:741,x,z,angle,energy:96}})),{x,z,angle})
 await click('Explore globe');await choose('walk')
}
await spawn(0,52.4,0)
await choose('fish');await shot('casting')
await page.locator('#compass').filter({hasText:'Reel in now'}).waitFor()
await page.keyboard.press('f');await shot('catch')
await choose('ride');await shot('rider')
await page.keyboard.press('v');await shot('saddle')
await page.keyboard.press('r');await choose('exit')
let state=await page.evaluate(()=>JSON.parse(localStorage.getItem('gc.planet.3')))
assert.equal(state.hold[0],1);assert.equal(state.fishing.landed,1)
assert.deepEqual(errors,[])
console.log('Fishing + riding passed')
}finally{await browser.close()}
})()

