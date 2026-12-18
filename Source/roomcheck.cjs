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
let x=-592757.15625,z=-313344,a=Math.PI/8
await spawn(x+5.95,z+16.88,a-1.58)
await page.keyboard.press('v');await shot('furnish')
await page.keyboard.press('c');await shot('bedprompt')
if(await page.locator('[data-key=rest2]:visible').count()){await choose('rest2');await shot('bedrest');await page.keyboard.press('c')}
await choose('exit')
await spawn(-44,6.6,Math.PI*.63);await shot('meadow')
await choose('civil');await choose('realmNext');await choose('visit');await choose('sky');await choose('hour10');await shot('villas')
await choose('list')
if(await page.locator('[data-key=whoFox]').count()){await choose('whoFox');await shot('vulpine')}
assert.deepEqual(errors,[])
}finally{await browser.close()}
})()

