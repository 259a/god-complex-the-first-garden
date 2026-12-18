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

use=async k=>page.locator('[data-frost="'+k+'"]:visible').click()

await click('Last Thaw');await shot('snowtitle');await use('go');await shot('downtown')
await page.keyboard.down('d');await page.waitForTimeout(1150);await page.keyboard.up('d')
await key('f');await page.keyboard.down('d');await page.waitForTimeout(1000);await page.keyboard.up('d')
await shot('roadtrip');await key('Escape');await use('quit')
const ride=await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('gc.lastThaw.1'));const ride=s.ride
Object.assign(s,{t:106,ride:false,wall:90,stove:true,wood:60,ammo:30,dead:['brute','runner','walker','walker','runner'].map((kind,i)=>({x:9-i*4,z:6+(i%2)*3,kind,id:i,hp:4,cd:0,a:3.14}))})
s.p.x=0;s.p.z=1;localStorage.setItem('gc.lastThaw.1',JSON.stringify(s));return ride})
console.log('Drove',ride)
await click('Last Thaw');await use('go');await shot('horde')
await page.keyboard.down('Space');await page.waitForTimeout(2000);await page.keyboard.up('Space')
await key('Escape');await use('quit')
const kills=await page.evaluate(()=>JSON.parse(localStorage.getItem('gc.lastThaw.1')).kills)
console.log('kills',kills)
await page.evaluate(()=>{let s=JSON.parse(localStorage.getItem('gc.lastThaw.1'));s.p.x=-62;s.p.z=-9;s.dead=[];localStorage.setItem('gc.lastThaw.1',JSON.stringify(s))})
await click('Last Thaw');await use('go');await shot('inside');await key('e');await key('Escape');await use('quit')
assert.ok(await page.evaluate(()=>JSON.parse(localStorage.getItem('gc.lastThaw.1')).sites[1].inside))
assert.ok(kills&&ride);assert.deepEqual(errors,[])
}finally{await browser.close()}
})()
