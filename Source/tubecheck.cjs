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
await spawn(15,79,Math.PI)
await page.keyboard.press('t');await shot('tube')
assert.match(await page.locator('#compass').innerText(),/Paddle/)
await page.keyboard.down('w');await page.waitForTimeout(1200);await shot('paddle')
await page.keyboard.up('w');await page.keyboard.press('v');await shot('tubeEyes')
await choose('tube');await page.waitForTimeout(600)
assert.match(await page.locator('#jobNow').innerText(),/Swimming/)
assert.deepEqual(errors,[])
}finally{await browser.close()}
})()
