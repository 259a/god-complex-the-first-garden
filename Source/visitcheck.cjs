const {chromium}=require('playwright'),{pathToFileURL}=require('url'),assert=require('node:assert/strict')
;(async()=>{
let browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
let page=await browser.newPage({viewport:{width:1024,height:680},offline:true})
let errors=[]
page.on('pageerror',e=>{console.error(e);errors.push(String(e))})
page.on('console',e=>{if(['error','warning'].includes(e.type()))console.log(e.text().slice(0,1300));if(e.type()==='error')errors.push(e.text())})
page.setDefaultTimeout(20000)
let click=async name=>page.getByRole('button',{name,exact:true}).click()
let choose=async key=>page.locator('[data-key="'+key+'"]:visible').last().click()
let shot=async title=>{await page.waitForTimeout(700);await page.screenshot({path:'Tests/'+title+'.png'});console.log(title)}
await page.goto(pathToFileURL(require('path').resolve('../God Complex.html')).href)
let spawn=async (x,z,angle)=>{
 await page.evaluate(({x,z,angle,alt})=>localStorage.setItem('gc.planet.3',JSON.stringify({calendarOffset:0,time:770,hold:[2,0,0],walker:{y:alt,seed:741,x,z,angle,energy:96}})),{x,z,angle,alt})
 await click('Explore globe');await choose('walk')
}
let x=-592757.15625,z=-313344,a=Math.PI*3/8
await click('Explore globe');await choose('civil');await choose('houseVisit')
await shot('homeVisit')
assert.match(await page.locator('#interact').innerText(),/door/i)
await choose('exit')
let alt=3.2
await spawn(x+15.4,z+6.28,.58)
await page.keyboard.press('v');await shot('kitchen')
await page.keyboard.press('e')
if(await page.locator('[data-key=greet0]:visible').count())await choose('greet0')
console.log(await page.locator('#folio').innerText())
await choose('chatGuest');await shot('conversation')
await choose('shareGuest')
assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('gc.planet.3')).hold[0]),1)
await choose('close');await choose('exit')
alt=5.49
await spawn(x+15.64,z+6.48,2.1)
await page.keyboard.press('v');await shot('upstairs')
await choose('exit')
alt=undefined
await spawn(-44,6.6,Math.PI*.63);await page.waitForTimeout(2500)
await page.keyboard.press('h');await shot('wildgrass')
assert.deepEqual(errors,[])
}finally{await browser.close()}
})()

