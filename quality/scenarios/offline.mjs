import assert from 'node:assert/strict'
import {launch,entry as base} from './browser.mjs'
import {readFile} from 'node:fs/promises'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
const entry=base+'#m01'
const browser=await launch()
const errors=[]
let server
try{
 console.log('Chromium',browser.version())
 const ctx=await browser.newContext({hasTouch:true,offline:true,viewport:{width:1280,height:800}})
 const page=await ctx.newPage()
 page.setDefaultTimeout(4000)
 page.on('pageerror',err=>errors.push(err.message))
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('network request '+r.url())})
 const button=name=>page.getByRole('button',{name,exact:true})
 const click=name=>button(name).click()
 const wait=text=>page.getByText(text,{exact:true}).first().waitFor()
 const count=()=>page.evaluate(async()=>{
   const slot=location.hash==='#m01-restore'?'restore':'practice'
   return new Promise(resolve=>{
    const req=indexedDB.open('duoduo-m01')
    req.onsuccess=()=>{
      const db=req.result, q=db.transaction('draft').objectStore('draft').get(slot)
      q.onsuccess=()=>{db.close();resolve(q.result?JSON.parse(q.result.raw):null)}
    }
   })
 })
 await page.goto(entry);await wait('新画纸')
 const canvas=page.locator('.work canvas')
 async function rect(){
   await page.waitForTimeout(120)
   const r=await canvas.boundingBox()
   assert.ok(Math.abs(r.width/r.height-4/3)<.004,JSON.stringify(r))
   return r
 }
 const cdp=await ctx.newCDPSession(page)
 const touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x,y,id}))})
 async function stroke(){
   const {x,y,width:w,height:h}=await rect()
   await touch('touchStart',[[x+w*.686,y+h*374/750]])
   await touch('touchMove',[[x+w*.842,y+h*374/750]])
   await touch('touchEnd',[])
   await wait('已保存');await page.waitForTimeout(100)
 }
 await stroke()
 const first=await count()
 assert.equal(first.cursor,1)
 const [start,end]=first.operations[0].segments[0]
 assert.ok(Math.abs(start.x-686)<2&&Math.abs(start.y-374)<2&&Math.abs(end.x-842)<2)
 console.log('PASS 离线首开、单指画线、H1 坐标与保存')
 await click('看示范');await click('暂停');await click('继续');await click('再看一遍')
 await click('我来画');await click('帮帮我');await click('我来画')
 assert.deepEqual(await count(),first)
 await click('分屏示范');await rect();await click('大画布')
 const {x,y,width:w,height:h}=await rect()
 const p=(offset)=>[x+w*offset,y+h/2]
 await touch('touchStart',[p(.4),p(.6)])
 await touch('touchMove',[p(.32),p(.68)])
 await touch('touchEnd',[])
 await click('恢复整页')
 assert.deepEqual(await count(),first)
 await touch('touchStart',[p(.5)]);await touch('touchCancel',[])
 await page.waitForTimeout(100);assert.deepEqual(await count(),first)
 console.log('PASS 暂停、恢复、重播、慢演、分屏、双指缩放、触摸中断')
 await page.reload();await wait('已保存')
 assert.deepEqual(await count(),first)
 await click('撤销');await page.waitForTimeout(160);assert.equal((await count()).cursor,0)
 await click('恢复');await page.waitForTimeout(160);assert.equal((await count()).cursor,1)
 await click('画好了');await wait('米粒的出海票');await click('接着画')
 await click('课堂入口');await click('纸上跟画');await click('拍照收藏')
 await click('先不拍');assert.equal((await count()).photo,null)
 await click('拍照收藏')
 const sample=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=160;c.height=100
   const g=c.getContext('2d');g.fillStyle='orange';g.fillRect(0,0,160,100);return c.toDataURL().split(',')[1]})
 const photo=page.locator('input[accept="image/*"]:not([capture])')
 const choose=()=>photo.setInputFiles({name:'sample.png',mimeType:'image/png',buffer:Buffer.from(sample,'base64')})
 await choose();await click('放弃这张');assert.equal((await count()).photo,null)
 await choose();await click('向右转');await page.waitForFunction(()=>document.querySelector('section img')?.naturalWidth===100)
 await click('收藏');await wait('已保存')
 const stored=await count()
 assert.match(stored.photo,/^data:image\/jpeg/);assert.equal(stored.mode,'paper')
 assert.deepEqual(stored.operations,first.operations)
 console.log('PASS 重开、撤销恢复、成画预览、纸上切换、照片取消与旋转收藏')
 await click('家长工具')
 const download=page.waitForEvent('download');await click('导出测试稿')
 const data=await readFile(await (await download).path())
 assert.deepEqual(JSON.parse(data),stored)
 const upload=buffer=>page.locator('input[accept*="json"]').setInputFiles({name:'backup.json',mimeType:'application/json',buffer})
 await upload(data);await page.getByText('这里已有数据',{exact:false}).waitFor()
 assert.deepEqual(await count(),stored)
 await page.goto(entry+'-restore');await page.reload();await wait('新画纸')
 await click('家长工具');await upload(Buffer.from('broken'))
 await wait('文件损坏或版本不匹配，当前画稿未改变');assert.equal(await count(),null)
 await upload(data);await click('确认恢复');await wait('已保存')
 assert.deepEqual(await count(),stored)
 await click('回平板画');await stroke()
 assert.equal((await count()).cursor,2)
 await page.goto(entry);await page.reload();await wait('已保存');assert.deepEqual(await count(),stored)
 console.log('PASS 文件往返、非空保护、坏包拒绝、空白恢复区继续编辑与原稿隔离')
 // Fresh tabs see the same committed revision. A stale save must fail closed.
 const other=await ctx.newPage()
 other.setDefaultTimeout(5000)
 await other.goto(entry);await other.getByText('已保存').waitFor()
 await click('回平板画');await wait('已保存')
 await other.getByRole('button',{name:'回平板画'}).click()
 await other.getByText('另一个窗口已更新',{exact:false}).waitFor()
 assert.equal((await count()).mode,'tablet')
 await other.close({runBeforeUnload:false})
 console.log('PASS 第二个旧窗口不会覆盖已保存的画稿')
 // A local PCM timing fixture verifies media control, not Mandarin narration.
 await click('家长工具')
 const wav=Buffer.alloc(44+8000*4,128)
 wav.write('RIFF',0);wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8)
 wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22)
 wav.writeUInt32LE(8000,24);wav.writeUInt32LE(8000,28)
 wav.writeUInt16LE(1,32);wav.writeUInt16LE(8,34);wav.write('data',36);wav.writeUInt32LE(wav.length-44,40)
 await page.locator('input[accept="audio/*"]').setInputFiles({name:'clock.wav',mimeType:'audio/wav',buffer:wav})
 await page.locator('.playing').getByText('往外拉一小段').waitFor({timeout:6000})
 await click('暂停');await wait('已暂停');await click('继续')
 await button('看示范').waitFor({timeout:6000})
 console.log('PASS 本地 WAV 文件时钟、暂停续播和自动交回画布')
 server=spawn(process.execPath,['delivery/serve.mjs'],{env:{...process.env,PORT:'0'},windowsHide:true})
 const [line]=await once(server.stdout,'data')
 const url=line.toString().match(/http:\/\/[^\s]+/)[0]
 const tab=await browser.newPage()
 tab.on('pageerror',e=>errors.push(e.message))
 await tab.goto(url+"#m01");await tab.getByText('新画纸').waitFor({timeout:5000})
 assert.equal((await fetch(url+'package.json')).status,404)
 assert.equal((await fetch(url,{method:'POST'})).status,404)
 await tab.getByRole('button',{name:'看示范'}).click()
 await tab.getByRole('button',{name:'暂停'}).click()
 assert.deepEqual(errors,[])
 console.log('PASS 只读教学服务器、非课堂路径拒绝、网页播放入口')
}finally{
 server?.kill();await browser.close()
}
