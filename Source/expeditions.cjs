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
for(const [i,label] of ['cavern','mine','hamlet','river','cliff','shore'].entries()){
 if(i)await choose('far')
 await choose('expeditions')
 await choose('trek'+i)
 await shot('trail-'+label)
 console.log(await page.locator('#interact').textContent())
 if(i<2){
 await page.keyboard.down('Shift');await page.keyboard.down('w');await page.waitForTimeout(2400);await page.keyboard.up('w');await page.keyboard.up('Shift')
 await shot('inside-'+label)
 assert.match(await page.locator('#compass').innerText(),/Mouth/)
 await page.keyboard.down('w');await page.waitForTimeout(2000);await page.keyboard.up('w')
 console.log(await page.locator('#compass').textContent())
 await page.keyboard.press('Escape')
 assert(await page.locator('#planetNav').isVisible())
 }
}
assert.deepEqual(errors,[])
}finally{await browser.close()}
})()
