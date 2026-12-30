import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {readFile} from 'node:fs/promises'
import {launch} from './browser.mjs'
const server=spawn(process.execPath,['delivery/serve.mjs'],{env:{...process.env,PORT:'0'},windowsHide:true})
let browser,page
const errors=[]
try{
 const [line]=await once(server.stdout,'data')
 const url=line.toString().match(/http:\/\/[^\s]+/)[0]
 browser=await launch()
 page=await browser.newPage({viewport:{width:1280,height:800}})
 page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404'))console.log(m.text().slice(0,200))})
 page.setDefaultTimeout(9000)
 await page.addInitScript(()=>{
   const check=()=>{
     if(document.querySelector('input[accept*="image"],[capture],[aria-label="切到纸上"],[aria-label="切到平板"]')||
       /纸上跟画|平板上画|纸上作品|拍照收藏|今天想在哪里画|从白纸开始/.test(document.body?.innerText||''))throw Error('纸上入口仍然可用')
   }
   new MutationObserver(check).observe(document,{childList:true,subtree:true})
 })
 const btn=name=>page.getByRole('button',{name,exact:true}).first()
 const see=async name=>btn(name).waitFor()
 const delay=ms=>page.waitForTimeout(ms)
 const click=async name=>{await delay(270);await btn(name).click()}
 const draw=async(x,y,a=x,b=y)=>{
   await page.locator('.work .paper:not(.locked) canvas').waitFor()
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
   const r=await page.locator('.work canvas').boundingBox()
   await page.mouse.move(r.x+r.width*x/1000,r.y+r.height*y/750)
   await page.mouse.down()
   if(x!==a||b!==y)await page.mouse.move(r.x+r.width*a/1000,r.y+r.height*b/750,{steps:5})
   await page.mouse.up()
   await delay(140)
 }
 const shot=async label=>{await delay(400);await page.screenshot({path:'quality/.tmp/'+label+'.png'})}
 const skip=async()=>{await delay(110);if(await btn('暂停').isVisible())await click('我来画')}
 const step=async(name='下一步')=>{await skip();await click(name)}
 const choose=async n=>{
   await click('全部课程');await page.locator('.journey button').nth(n-1).click()
   await page.locator('.theatre').waitFor()
 }
 const intro=async n=>{
   await step()
   if(n===1)await step('看看')
   await step(n===3?'去看看':'下一步');await step(n===3?'我来画':'下一步')
   await skip()
 }
 const snap=()=>page.evaluate(async()=>{
  const name='family'
  return await new Promise(resolve=>{
   const q=indexedDB.open('mili-web-'+name)
   q.onsuccess=()=>{
    const db=q.result,t=db.transaction(['art','meta'])
    const a=t.objectStore('art').getAll(),m=t.objectStore('meta').get('index')
    t.oncomplete=()=>{db.close();resolve({...m.result,works:a.result})}
   }
  })
 })
 await page.goto(url)
 await click('开始第一课')
 await shot('story');await intro(1);await shot('h1')
 await step('画好了');await page.getByText(/先试一小笔/).waitFor()
 for(let i=0;i<3;i++){
   await draw(686+i,374)
   await step('画好了');await skip()
 }
 await step('先往下看');await skip()
 await draw(680,338,820,271);await step('画好了')
 await skip();await draw(314,374,158,374);await step();await step('画好了')
 await click('收藏作品');await see('下一课');await shot('ticket-end')
 await page.reload();await click('继续上课');await see('下一课');await click('回首页')
 assert.equal((await snap()).works.length,1)
 console.log('PASS E01 · 空白、三次主动提交、跳过、方向练习、保存后尾声恢复')
 await choose(2);await intro(2)
 await draw(445,340,535,340);await step('画好了')
 await skip();await shot('sprinkles')
 assert.equal(await page.locator('.reference').count(),1)
 await click('珊瑚红画笔');await draw(360,390,395,425);await step();await step();await step('我来画');await step('画好了')
 await click('收藏作品');await click('回首页')
 assert.equal((await snap()).skills.short,false)
 console.log('PASS E03 · 独立通过巩固项、分屏排列与自由装饰')
 await choose(3);await intro(3);await step('我来画')
 await page.locator('[data-scene="3-05"]').waitFor();await draw(615,340,690,295);assert.ok((await snap()).sessions[0].draft,'离开前第三课应有画稿');await click('回首页')
 await page.reload();await click('继续上课');await step();await step();await step('画好了');await click('收藏作品')
 await click('讲完啦');await click('再画一个结局')
 await step('我来画');await step();await step();await step('画好了');await click('先讲故事')
 await step('讲完啦');await click('回首页')
 assert.equal((await snap()).works.length,3)
 console.log('PASS E05 · 创作、退出、续画与独立口述结局')
 const after=await snap()
 assert.equal(after.works.length,3);assert.equal(after.sessions.filter(s=>s.finished).length,4)
 assert.ok(after.sessions.every(s=>s.mode==='tablet'&&!s.positions.paper))
 await click('我的画廊');await shot('gallery')
 await page.locator('.gallery button').filter({hasText:'米粒的出海票'}).click();await click('接着创作')
 await draw(220,442,454,500);await step('画好了');await click('收藏作品')
 await click('回首页');await click('自由画室')
 await draw(25,25,333,333);await click('撤销');await draw(77,77,420,400)
 assert.ok(await btn('恢复').isDisabled());await click('回首页')
 await click('家长工具')
 await click('换设备')
 const getting=page.waitForEvent('download');await click('保存备份')
 const contents=await readFile(await (await getting).path())
 const upload=()=>page.locator('input[accept*="json"]').setInputFiles({name:'book.json',mimeType:'application/json',buffer:contents})
 assert.equal(await btn('从备份恢复').count(),0)
 await upload();await page.getByText(/这里已有作品/).waitFor()
 page=await browser.newPage({viewport:{width:1280,height:800}})
 page.setDefaultTimeout(9000)
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(url)
 await click('家长工具');await click('换设备');await see('从备份恢复')
 await upload();await click('确认恢复')
 await page.getByText(/恢复完成/).waitFor()
 const restored=await snap()
 assert.equal(restored.works.length,5)
 const copy=restored.works.find(a=>a.source),orig=restored.works.find(a=>a.id===copy.source)
 assert.equal(orig.ops.length+1,copy.ops.length)
 await upload();await page.getByText(/这份备份已经恢复过/).waitFor()
 await click('关闭')
 await click('我的画廊')
 await page.locator('.gallery button').filter({hasText:'新画'}).click()
 await click('移除副本');await click('确认移除')
 await page.locator('.gallery button').filter({hasText:'新画'}).waitFor({state:'hidden'})
 assert.equal((await snap()).works.length,4)
 await page.locator('.gallery button').filter({hasText:'课堂原作'}).first().waitFor()
 await click('回首页')
 console.log('PASS M13～M15 · 副本、自由画、非空保护、恢复与重复导入')
 await choose(1);await intro(1)
 await draw(686,374,827,374)
 const original=(await snap()).sessions[0]
 await click('回首页')
 await click('全部课程');await page.locator('.journey button').first().click()
 await click('重新开始')
 await page.locator('[data-scene="1-01"]').waitFor()
 assert.equal((await snap()).sessions.find(s=>s.id===original.id).draft,original.draft)
 await click('回首页')
 await click('全部课程');await page.locator('.journey button').first().click()
 await click('继续 · 给小猫画胡须')
 await page.locator('[data-scene="1-04"]').waitFor()
 assert.equal((await snap()).sessions[0].draft,original.draft)
 console.log('PASS 新课直达、重新开始和保留草稿续画')
 assert.deepEqual(errors,[])
} catch(e){
 if(page){console.error((await page.locator('body').innerText()).slice(0,420));await page.screenshot({path:'quality/.tmp/failure.png'})}
 throw e
}finally{server.kill();await browser?.close()}
