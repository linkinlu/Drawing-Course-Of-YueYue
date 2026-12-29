import {launch,entry} from './browser.mjs'
import assert from 'node:assert/strict'
const browser=await launch()
try{
 const page=await browser.newPage({viewport:{width:1280,height:800}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 const click=async name=>{await page.waitForTimeout(290);await page.getByRole('button',{name,exact:true}).first().click()}
 const measure=async label=>{
   await page.waitForTimeout(200)
   const box=await page.locator('.work .paper').boundingBox()
   const overflow=await page.locator('header button:visible,.toolbox button:visible,aside button:visible').evaluateAll(bs=>bs.filter(b=>{
     const r=b.getBoundingClientRect()
     return r.x<-1||r.y<-1||r.right>innerWidth+1||r.bottom>innerHeight+1
   }).map(b=>b.getAttribute('aria-label')||b.textContent))
   console.log(label,Math.round(box.width),Math.round(box.height),overflow)
   assert.ok(Math.abs(box.width/box.height-4/3)<.005)
   await page.screenshot({path:'quality/.tmp/board-'+label+'.png'})
   assert.deepEqual(overflow,[])
   return box
 }
 if(process.argv[2]){
   await page.goto(process.argv[2])
   await click('自由画室');await measure('previous')
 }
 await page.goto(entry)
 await click('自由画室')
 for(const [width,height] of [[1280,800],[1024,768],[1024,600],[768,1024],[844,390],[390,844]]){
   await page.setViewportSize({width,height})
   const a=await measure('studio'+width+'x'+height)
   if(width===1280)assert.ok(a.width>=900)
   await click('放大画纸')
   const b=await measure('focus'+width+'x'+height)
   assert.ok(b.width>=a.width-1)
   await click('珊瑚红画笔')
   await page.mouse.click(b.x+b.width*.34,b.y+b.height*.68)
   await click('收起画纸')
   assert.ok(await page.getByRole('button',{name:'撤销',exact:true}).isEnabled())
   await click('撤销')
 }
 await page.setViewportSize({width:1280,height:800})
 await page.goto(entry);await click('全部课程')
 await page.locator('.journey button').nth(1).click()
 await click('平板上画')
 await click('下一步');await click('下一步');await click('下一步');await click('我来画')
 await measure('guided')
 await click('帮帮我');await click('我来画');await click('先往下看');await click('我来画')
 const a=await measure('split')
 await click('放大画纸')
 const b=await measure('full')
 assert.ok(b.width>a.width*1.24)
 await click('收起画纸')
 assert.deepEqual(errors,[])
}finally{await browser.close()}
