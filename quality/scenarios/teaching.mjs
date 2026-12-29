import {readFileSync} from 'node:fs'
import {launch,entry} from './browser.mjs'
import assert from 'node:assert/strict'
const browser=await launch()
const errors=[]
let page
try{
 page=await browser.newPage({viewport:{width:1280,height:800}})
 page.setDefaultTimeout(5000)
 page.on('pageerror',e=>errors.push(e.message))
 // Use a clock-controlled player for choreography. The release test uses native playback.
 const matches=['AH2','C22'].map(id=>[id,readFileSync('content/voices/'+id+'.mp3').toString('base64')])
 await page.addInitScript(keys=>{
   const log=window.voicesUsed=[]
   Object.defineProperty(window,'speechSynthesis',{get(){throw Error('禁止调用设备语音')}})
   window.Audio=class{
     play(){
       const id=keys.find(([,data])=>this.src.endsWith(data))?.[0]
       log.push([this.src.startsWith('data:audio/'),id])
       if(!window.stalled)this.pending=setTimeout(()=>this.onended?.(),140)
       return Promise.resolve()
     }
     pause(){clearTimeout(this.pending)}
   }
 },matches)
 await page.clock.install()
 const btn=name=>page.getByRole('button',{name,exact:true}).first()
 const move=ms=>page.clock.fastForward(ms)
 const click=async name=>{await move(300);await btn(name).click()}
 const shot=async name=>{await page.screenshot({path:'quality/.tmp/'+name+'.png'})}
 const log=[]
 const start=async n=>{
   if(n>1)log.push(...await page.evaluate(()=>voicesUsed))
   await page.goto(entry)
   await click('全部课程')
   await page.locator('.journey button').nth(n-1).click()
   await click('平板上画')
 }
 const layout=async(label)=>{
   for(const [width,height] of [[1280,800],[800,1280],[844,390],[390,844],[1024,768]]){
     await page.setViewportSize({width,height});await move(150)
     const out=await page.evaluate(()=>Array.from(document.querySelectorAll('header button,aside button,.work,.line-strip,.toolbox')).filter(e=>{
       const r=e.getBoundingClientRect()
       return r.bottom>innerHeight+1||r.top<0||r.right>innerWidth+1||r.left<0||r.height<20
     }).map(e=>e.className+' '+e.textContent.trim()))
     if(out.length){await shot('issue-'+width);throw Error(label+' '+width+' '+out)}
   }
   await page.setViewportSize({width:1280,height:800})
 }
 await start(1)
 await page.locator('.theatre').waitFor()
 await move(5000)
 await shot('arrival')
 await click('暂停故事')
 const before=await page.locator('.action-stage').innerHTML()
 await move(10000)
 assert.equal(before,await page.locator('.action-stage').innerHTML())
 await click('继续故事');await move(8500);await move(2700)
 await page.getByText(/我的船票呢/).waitFor()
 await shot('ticket')
 await click('找找帽子里的船票');await move(2060)
 await page.locator('.action-stage [data-role="米粒"][data-pose="special"]').waitFor()
 await click('和朵朵打招呼')
 await page.locator('.cast [data-role="朵朵"][data-pose="glad"]').waitFor()
 await move(1650)
 await click('关闭声音')
 const count=await page.evaluate(()=>voicesUsed.length)
 await click('下一步');await move(2000)
 assert.equal(await page.evaluate(()=>voicesUsed.length),count)
 await click('打开声音');await click('点船票找不同')
 await page.getByText(/痒痒/).waitFor()
 await layout('找不同')
 await click('下一步');await click('下一步')
 await btn('暂停').waitFor();await move(3100);await move(2130)
 await shot('pencil')
 await page.locator('.cast [data-role="朵朵"][data-pose="point"]').waitFor()
 await click('我来画')
 const draw=async(x,y)=>{
   const r=await page.locator('.work canvas').boundingBox()
   await page.mouse.click(r.x+r.width*x/1000,r.y+r.height*y/750)
 }
 await draw(688,375);await click('画好了')
 await page.locator('.signal').waitFor()
 await shot('hint')
 await click('帮帮我');await click('我来画')
 await layout('纠错')
 await click('回首页')
 console.log('PASS 故事暂停、换镜、静音、主动揭晓、纠错落点、五种窗口')
 await start(2)
 await click('听听糖糖的心愿');await page.getByText(/把海浪的声音/).waitFor()
 await click('下一步');await page.locator('.tap').waitFor()
 await move(5200);await move(4620);await shot('sprinkle-story')
 await click('再看糖针');await page.getByText(/我的彩色糖针落下来/).waitFor()
 await click('下一步');await click('下一步');await click('我来画')
 await click('帮帮我');await click('我来画');await click('先往下看')
 await click('一笔一笔看')
 await move(5500)
 await btn('看下一笔').waitFor()
 await click('下一笔');await move(1200)
 await page.locator('.reference [data-stroke="2"]').waitFor()
 await shot('pen2')
 await layout('分步')
 await click('我来画');await click('回首页')
 console.log('PASS 落盘重播、逐笔独立慢放、五种窗口')
 await start(3)
 await click('下一步');await page.locator('.tap').waitFor()
 await move(7700);await move(3350);await shot('shell')
 await click('听糖糖猜小鱼')
 await page.getByText(/穿靴子的小鱼/).waitFor()
 await click('听米粒猜恐龙');await page.getByText(/潜水的小恐龙/).waitFor()
 await click('再敲一次')
 await click('去看看');await move(3700);await move(5400);await move(2900)
 await shot('twins')
 await click('再看侧边两笔');await page.getByText(/小鱼在划水/).waitFor()
 await click('再看头顶两笔');await page.getByText(/头发睡翘了/).waitFor()
 await click('试一笔');await click('我来画')
 await draw(450,360);await page.getByText(/这里有个小点/).waitFor()
 await click('我来画');await click('我来画');await page.locator('[data-scene="3-05"]').waitFor()
 await click('帮帮我');await move(5800);await shot('friend')
 await click('我来画');await click('下一步');await click('下一步');await click('画好了')
 await click('先讲故事');await move(4800);await shot('oral')
 await click('讲完啦');await layout('尾声');await click('回忆糖针');await shot('party')
 log.push(...await page.evaluate(()=>voicesUsed))
 assert.ok(log.length>15&&log.every(x=>x[0]))
 assert.ok(log.some(x=>x[1]==='AH2'))
 assert.ok(log.some(x=>x[1]==='C22'))
 assert.deepEqual(errors,[])
 console.log('PASS 贝壳门、可选热身、小纸条、口述留白、内置配音调度 '+log.length+' 句')
 // A stalled decoder must not trap the child.
 await page.evaluate(()=>{window.stalled=true})
 await click('再看一遍')
 for(let i=0;i<5;i++)await move(35000)
 await page.locator('.sub-only').waitFor()
 assert.equal(await btn('暂停故事').isVisible(),false)
 await page.evaluate(()=>{window.stalled=false})
 await click('再看一遍')
 for(let i=0;i<4;i++)await move(10000)
 assert.equal(await page.locator('.sub-only').isVisible(),false)
 assert.equal(await btn('暂停故事').isVisible(),false)
 await click('回首页');await btn('全部课程').waitFor()
 assert.deepEqual(errors,[])
 console.log('PASS 音频超时保留字幕、重播后恢复')
}catch(e){console.log(errors,(await page?.locator('body').innerText())?.slice(0,500));await page?.screenshot({path:'quality/.tmp/teach-failure.png'});throw e}
finally{await browser.close()}
