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
let use=async k=>page.locator('[data-sh="'+k+'"]:visible').click()
let key=async k=>page.keyboard.press(k)

use=async k=>page.locator('button[data-frost="'+k+'"]:visible').click()

use=async k=>page.locator('button[data-run="'+k+'"]:visible').click()
await shot('dispatch-menu');await click('Snowline Dispatch');await shot('dispatch-title')
await use('play')


const lock=async on=>page.waitForFunction(x=>!!document.pointerLockElement===x,on,{timeout:5000})
const done=async()=>page.waitForSelector('#snowline:not(.acting) footer:visible')
const snap=async name=>page.screenshot({path:'Tests/'+name+'.png'})

await lock(true);await shot('cab-wheel')
await page.keyboard.down('a');await shot('cab-steer');await page.keyboard.up('a')
let aim=async (x,y,z)=>{
 await key('z')
 await page.evaluate(([movementX,movementY])=>document.dispatchEvent(new MouseEvent('mousemove',{movementX,movementY})),[Math.round(Math.atan2(x,z)/.0034),Math.round(Math.atan2(y,Math.hypot(x,z))/.003)])
 await page.waitForTimeout(350)
 console.log(x,y,z,await page.locator('#cabTarget').textContent())
}
await aim(.277,.316,.525);await shot('cab-rockers')
await page.mouse.click(512,340);await page.waitForTimeout(190);await snap('cab-touch')
await aim(.342,.482,.273);await shot('cab-brake');await page.mouse.click(512,340);await page.waitForTimeout(320);await snap('braking')
await aim(.225,.375,.337);await shot('cab-gears')
await page.mouse.click(512,340);await page.waitForTimeout(315);await snap('shifting')
await key('Escape');await use('quit')
const s=await page.evaluate(()=>JSON.parse(localStorage.getItem('gc.snowline.1')))
console.log(s.wipers,s.parking,s.manual,s.gear)
assert.deepEqual(errors,[])
assert.ok(s.wipers===2&&s.parking&&s.manual&&s.gear===2)
}finally{await browser.close()}
})()
