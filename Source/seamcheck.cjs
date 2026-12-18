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
await click('Explore globe')
for(const [i,label] of [[1,'mine'],[6,'falls'],[7,'lake'],[3,'river'],[8,'spring'],[9,'estuary'],[0,'caves']]){
 if(i!==1)await choose('far')
 await choose('expeditions');await choose('trek'+i)
 await shot('walk-'+label)
 if(i<2){
 await page.keyboard.down('Shift');await page.keyboard.down('w')
 await page.waitForTimeout(1600);await shot('slope-'+label)
 await page.waitForTimeout(3800);await page.keyboard.up('w');await page.keyboard.up('Shift')
 await shot('below-'+label)
 assert.match(await page.locator('#compass').innerText(),/Mouth/)
 }
}
assert.deepEqual(errors,[])
}finally{await browser.close()}
})()
