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
await choose('land')
for(const width of [1280,740,390]){
 await page.setViewportSize({width,height:720})
 await shot('nav'+width)
 const row=await page.locator('#planetNav button:visible').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().toJSON()))
 assert.equal(row.length,8)
 assert(row[0].left>=0&&row.at(-1).right<=width)
 assert(row.every((r,i)=>i===0||r.left>=row[i-1].right-.2))
}
await choose('far')
await choose('expeditions')
await page.setViewportSize({width:1024,height:680})
await choose('trek1');await shot('mineWalk')
assert.match(await page.locator('#compass').innerText(),/Walk in/)
await choose('orbit')
assert.deepEqual(errors,[])
}finally{await browser.close()}
})()
