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
let x=-592757.15625,z=-313344,a=Math.PI*3/8
await spawn(x+12.26,z+5.08,a)
await shot('doorstep')
console.log(await page.locator('#interact').innerText())
await page.keyboard.press('e')
if(await page.locator('[data-key=latch]:visible').count())await choose('latch')
await shot('latched')
await page.keyboard.press('e')
if(await page.locator('[data-key=latch]:visible').count())await choose('latch')
await page.keyboard.press('v')
await shot('doorway')
await choose('exit')
await spawn(x+12.938,z+7.84,a)
await page.keyboard.press('v');await shot('treads')
await page.keyboard.down('w');await page.waitForTimeout(3500);await page.keyboard.up('w')
await shot('landing')
assert.deepEqual(errors,[])
}finally{await browser.close()}
})()
