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
 page.setDefaultTimeout(6500)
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
 const choose=async(n,paper=false)=>{
   await click('全部课程');await page.locator('.journey button').nth(n-1).click()
   await click(paper?'纸上跟画':'平板上画')
 }
 const intro=async(n,paper=false)=>{
   await step()
   if(n===1)await step('看看')
   await step(n===3?'去看看':'下一步');await step(n===3&&!paper?'我来画':'下一步')
   if(paper)for(let i=0;i<(n===3?2:4);i++)await step()
   await skip()
 }
 const snap=()=>page.evaluate(async()=>{
  const name=location.hash==='#restore'?'check':'family'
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
 await click('开始第一课');await click('平板上画')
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
 for(const n of [1,2,3]){
  await choose(n,true);await intro(n,true)
  await step(n===3?'我来画':'下一步');await step()
  await step()
  if(n===2)await step('我来画')
  await step('画好了')
  if(n===2){
    const sample=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=160;c.height=100
     const g=c.getContext('2d');g.fillStyle='orange';g.fillRect(0,0,160,100);return c.toDataURL().split(',')[1]})
    await page.locator('input[accept="image/*"]:not([capture])').setInputFiles({name:'sample.png',mimeType:'image/png',buffer:Buffer.from(sample,'base64')})
    await click('收藏')
  }else await click('先不拍')
  if(n===3)await step('讲完啦')
  await click('回首页')
  console.log('PASS 纸上路径',n)
 }
 const after=await snap()
 assert.equal(after.works.length,4);assert.equal(after.sessions.filter(s=>s.finished).length,7)
 await click('我的画廊');await shot('gallery')
 await page.locator('.gallery button').filter({hasText:'米粒的出海票'}).click();await click('接着创作')
 await draw(220,442,454,500);await step('画好了');await click('收藏作品')
 await click('回首页');await click('自由画室')
 await draw(25,25,333,333);await click('撤销');await draw(77,77,420,400)
 assert.ok(await btn('恢复').isDisabled());await click('回首页')
 await click('家长工具')
 const getting=page.waitForEvent('download');await click('导出全部备份')
 const contents=await readFile(await (await getting).path())
 const upload=()=>page.locator('input[accept*="json"]').setInputFiles({name:'book.json',mimeType:'application/json',buffer:contents})
 await upload();await page.getByText(/当前画室已有数据/).waitFor()
 await page.goto(url+'#restore');await page.reload()
 await click('家长工具');await upload();await click('确认恢复')
 await page.getByText(/恢复完成/).waitFor()
 const restored=await snap()
 assert.equal(restored.works.length,6)
 const copy=restored.works.find(a=>a.source),orig=restored.works.find(a=>a.id===copy.source)
 assert.equal(orig.ops.length+1,copy.ops.length)
 await upload();await page.getByText(/这份备份已经恢复过/).waitFor()
 await click('关闭')
 await click('我的画廊')
 await page.locator('.gallery button').filter({hasText:'新画'}).click()
 await click('移除副本');await click('确认移除')
 await page.locator('.gallery button').filter({hasText:'新画'}).waitFor({state:'hidden'})
 assert.equal((await snap()).works.length,5)
 await page.locator('.gallery button').filter({hasText:'课堂原作'}).first().waitFor()
 await click('回首页')
 console.log('PASS M13～M15 · 副本、自由画、非空保护、恢复与重复导入')
 await choose(1);await intro(1)
 await draw(686,374,827,374)
 const beforeSwitch=(await snap()).sessions[0].draft
 await click('切到纸上');await click('从白纸开始')
 await step()
 await page.reload();await click('继续上课')
 for(let i=0;i<3;i++)await step()
 await skip()
 await click('切到平板');await skip()
 assert.equal((await snap()).sessions[0].draft,beforeSwitch)
 await click('切到纸上')
 for(let i=0;i<3;i++)await step()
 await step('画好了');await click('先不拍');await click('我的画廊')
 await click('未完成')
 await page.locator('.gallery button').filter({hasText:'米粒的出海票'}).click()
 await click('继续画');await see('粗笔')
 const converted=await snap()
 assert.equal(converted.works.find(a=>a.id===beforeSwitch).kind,'free')
 assert.equal(converted.sessions[0].result.kind,'paper_only')
 assert.equal(converted.works.length,6)
 console.log('PASS X01 X07 补看准备镜、中断、切回、纸上结课保留平板稿')
 assert.deepEqual(errors,[])
} catch(e){
 if(page){console.error((await page.locator('body').innerText()).slice(0,420));await page.screenshot({path:'quality/.tmp/failure.png'})}
 throw e
}finally{server.kill();await browser?.close()}
