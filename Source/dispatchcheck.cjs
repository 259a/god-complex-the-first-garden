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
let key=async k=>{await page.keyboard.press(k);if(k==='e'||k==='f')await page.waitForSelector('#snowline:not(.acting) footer:visible')}

use=async k=>page.locator('button[data-frost="'+k+'"]:visible').click()

use=async k=>page.locator('button[data-run="'+k+'"]:visible').click()
await shot('dispatch-menu');await click('Snowline Dispatch');await shot('dispatch-title')
await use('play')
// Stage the second crate at the tailgate. porterTest covers the complete walking path.
await key('g');await key('f');await key('Escape');await use('quit')
await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('gc.snowline.1'));s.bed=1;s.carry=true;Object.assign(s.p,{x:-3.9,z:0,a:Math.PI/2});localStorage.setItem('gc.snowline.1',JSON.stringify(s))})
await click('Snowline Dispatch');await use('play');await key('e');await shot('cab-loaded')
await key('f');await key('t');await key('g');await key('v')
await shot('dispatch-start');await key('c');await shot('dispatch-truck')
await use('g');await shot('dispatch-open');await use('g');await use('play')
await page.keyboard.down('w');await page.waitForTimeout(1320);await page.keyboard.up('w');await key('v');await shot('snow-hood');await key('v')
await page.keyboard.down('r');await page.waitForTimeout(1300);await shot('snow-reverse');await page.keyboard.up('r')
await key('Escape');await use('quit')
let saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('gc.snowline.1')))
console.log(saved.car.x,saved.loaded,saved.secured)
assert.ok(saved.car.x>0&&saved.loaded&&saved.secured)
await page.evaluate(()=>{let s=JSON.parse(localStorage.getItem('gc.snowline.1'));Object.assign(s.car,{x:62,z:0,v:0,vx:0,vz:0});s.p.x=62;localStorage.setItem('gc.snowline.1',JSON.stringify(s))})
await click('Snowline Dispatch');await use('play')
for(const k of ['g','t','f'])await key(k)
await key('Escape');await use('quit')
await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('gc.snowline.1'));s.bed=0;s.carry=true;s.handed=1;Object.assign(s.p,{x:64,z:-2,a:Math.PI});localStorage.setItem('gc.snowline.1',JSON.stringify(s))})
await click('Snowline Dispatch');await use('play');await key('e');await key('f')
await shot('dispatch-paid')
await key('b');await use('tires');await use('play')
await key('Escape');await use('quit')
saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('gc.snowline.1')))
assert.ok(saved.done===1&&saved.tires&&!saved.loaded)
assert.deepEqual(errors,[])
console.log('PASS')
}finally{await browser.close()}
})()
