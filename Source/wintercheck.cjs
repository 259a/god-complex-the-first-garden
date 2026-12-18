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
await click('Last Thaw');await shot('winter')
await use('models');await shot('survivor')
for(let i=0;i<17;i++){await use('next');if(i===4)await shot('pickup')}
await use('back');await use('go');await shot('begin')
await key('b');await shot('shelter');await use('go')
await page.keyboard.down('w');await page.waitForTimeout(470);await page.keyboard.up('w')
await key('e');await key('m');await shot('routes');await use('route1');await key('Escape');await use('quit')
const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('gc.lastThaw.1')))
console.log(stored.t,stored.wood,stored.dest)
await page.evaluate(()=>{let s=JSON.parse(localStorage.getItem('gc.lastThaw.1'));Object.assign(s,{t:88,wood:26,coil:true,glasshouse:true});s.p.x=-62;s.p.z=0;localStorage.setItem('gc.lastThaw.1',JSON.stringify(s))})
await click('Last Thaw');await use('go');await key('e');await key('e');await shot('recruit')
await key('b');await use('job0');await use('go');await page.waitForTimeout(3400);await shot('blizzard')
await key('Escape');await use('quit')
console.log(await page.evaluate(()=>{let s=JSON.parse(localStorage.getItem('gc.lastThaw.1'));return [s.crew.length,s.dead.length,s.crew[0].job]}))
assert.deepEqual(errors,[])
console.log('PASS')
}finally{await browser.close()}
})()

