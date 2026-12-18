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

await shot('cab-in')
await key('p');await page.keyboard.down('a');await shot('cab-turn');await page.keyboard.up('a')
await key('g');await key('f');await shot('driver-out')
await page.keyboard.down('w')
await page.locator('#snowline footer b').filter({hasText:'Pick up'}).waitFor({timeout:8000})
await page.keyboard.up('w');await key('e');await shot('crate-carry')
await key('Escape');await use('quit')
const s=await page.evaluate(()=>JSON.parse(localStorage.getItem('gc.snowline.1')))
console.log(s.p,s.carry,s.ride)
assert.ok(s.carry&&!s.ride)
await click('Snowline Dispatch');await use('play')
await shot('cab-reload')
await key('e')
await page.mouse.move(300,300);await page.mouse.down();await page.mouse.move(510,321,{steps:4});await page.mouse.up()
await shot('tailgate-walk')
assert.deepEqual(errors,[])
}finally{await browser.close()}
})()
