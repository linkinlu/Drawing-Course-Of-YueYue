import {strict as assert} from 'node:assert'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {readFileSync,existsSync,readdirSync} from 'node:fs'
import {extname} from 'node:path'
import {launch} from './browser.mjs'
import {catalog} from '../../content/lessons/catalog.ts'

const dir='dist-web/'
const files=readdirSync(dir+'assets').filter(f=>!f.endsWith('.gz')).map(f=>'assets/'+f)
const chapters=files.filter(f=>f.startsWith('assets/chapter-')).sort()
assert.equal(chapters.length,20)
assert.deepEqual(chapters.flatMap(path=>JSON.parse(readFileSync(dir+path))),JSON.parse(JSON.stringify(catalog)))
const types={'.js':'application/javascript','.html':'text/html; charset=utf-8','.css':'text/css','.json':'application/json',
 '.mp3':'audio/mpeg','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg'}
const csp=readFileSync('delivery/web/nginx.conf','utf8').match(/Content-Security-Policy "([^"]+)"/)[1]
const hits=[]
const server=createServer((req,res)=>{
 const name=req.url==='/'?'index.html':req.url.slice(1)
 if(!['index.html','sw.js',...files].includes(name))return res.writeHead(404).end()
 const gzip=existsSync(dir+name+'.gz')
 const data=readFileSync(dir+name+(gzip?'.gz':''))
 hits.push({name,size:data.length})
 res.writeHead(200,{'Content-Type':types[extname(name)],'Content-Length':data.length,
  'Content-Security-Policy':csp,'Cache-Control':name.startsWith('assets/')?'public,max-age=31536000,immutable':'no-cache',
  ...(gzip?{'Content-Encoding':'gzip'}:{})})
 res.end(data)
})
server.listen(0,'127.0.0.1')
await once(server,'listening')
let browser,page
try{
 const root=process.env.WEB_TEST_URL||'http://127.0.0.1:'+server.address().port+'/'
 browser=await launch()
 const context=await browser.newContext({viewport:{width:1280,height:800}})
 page=await context.newPage()
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',msg=>{if(/Content Security Policy|violates the following/.test(msg.text()))errors.push(msg.text().slice(0,150))})
 page.setDefaultTimeout(15000)
 const btn=name=>page.getByRole('button',{name,exact:true}).first()
 const click=async name=>btn(name).click()
 const open=async()=>{
  await page.goto(root)
  await btn('家长工具').waitFor()
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
 }
 const savePanel=async()=>{
  await click('家长工具')
  await click('离线课程')
  await page.getByLabel('选择离线章节').waitFor()
 }
 const exitPanel=async()=>{await click('返回家长工具');await click('关闭')}
 await open()
 if(!process.env.WEB_TEST_URL){
  const bytes=hits.reduce((sum,h)=>sum+h.size,0)
  console.log('Cold start including worker installation:',bytes,'bytes',hits.map(h=>h.name))
  assert.ok(bytes<1500000)
  assert.ok(!hits.some(h=>/chapter-|coffee-|friends-sheet-|harbor-|lagoon-|duoduo-|tangtang-|mili-/.test(h.name)))
  assert.ok(hits.filter(h=>h.name.endsWith('.mp3')).every(h=>h.name.startsWith('assets/UI00-')))
 }
 await context.setOffline(true)
 await page.reload()
 await click('开始第 1 课')
 await btn('重新加载').waitFor()
 await context.setOffline(false)
 await click('重新加载')
 await page.getByText('第 1 课',{exact:true}).waitFor()
 await page.waitForFunction(()=>performance.getEntriesByType('resource').some(e=>e.name.includes('chapter-01-')))
 if(!process.env.WEB_TEST_URL)assert.deepEqual(hits.filter(h=>h.name.includes('chapter-')).map(h=>h.name),[chapters[0]])
 await open()
 await click('家长工具')
 const panel=page.getByRole('dialog')
 assert.doesNotMatch(await panel.innerText(),/导出|检查|旧版|恢复区|备份/)
 assert.equal(await panel.getByRole('link').count(),0)
 await click('换设备')
 assert.equal(await btn('从备份恢复').count(),0)
 const getting=page.waitForEvent('download')
 await click('保存备份')
 const backup=await (await getting).path()
 const fresh=await browser.newPage()
 fresh.setDefaultTimeout(10000)
 await fresh.goto(root+'#m01')
 const press=name=>fresh.getByRole('button',{name,exact:true}).click()
 await press('家长工具')
 await press('换设备')
 const input=fresh.locator('input[accept*="json"]')
 await input.setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('broken')})
 await fresh.getByRole('status').filter({hasText:/损坏|不兼容|格式/}).waitFor()
 await input.setInputFiles(backup)
 await press('确认恢复')
 await fresh.getByText(/恢复完成/).waitFor()
 await fresh.goto(root+'#restore')
 await fresh.reload()
 await fresh.getByRole('button',{name:'继续上课'}).waitFor()
 await fresh.close()
 await exitPanel()
 console.log('Family menu, backup, invalid file, restore and legacy links passed')
 await savePanel()
 await click('保存本章 3 节课')
 await page.getByText('本章 3 节课已保存，可以离线使用。').waitFor({timeout:90000})
 if(!process.env.WEB_TEST_URL)assert.ok(!hits.some(h=>h.name.includes('chapter-02-')))
 await context.setOffline(true)
 await page.reload()
 await click('继续上课')
 await page.getByText('第 1 课',{exact:true}).waitFor()
 const clip=files.find(f=>f.startsWith('assets/A01-'))
 const partial=await page.evaluate(async url=>{
  const res=await fetch(url,{headers:{Range:'bytes=1-100'}})
  const audio=new Audio(url)
  await new Promise((ok,err)=>{audio.onloadedmetadata=ok;audio.onerror=err;audio.load()})
  return [res.status,(await res.arrayBuffer()).byteLength,audio.duration>0]
 },clip)
 assert.deepEqual(partial,[206,100,true])
 await open()
 await savePanel()
 await page.getByText('本章 3 节课已保存，可以离线使用。').waitFor()
 await context.setOffline(false)
 await page.getByLabel('选择离线章节').selectOption('-1')
 await click('保存全部课程')
 await page.getByText('全部课程已保存，可以离线使用。').waitFor({timeout:150000})
 await exitPanel()
 await context.setOffline(true)
 await page.reload()
 await click('全部课程')
 for(let i=0;i<4;i++)await click('下一组故事')
 await page.locator('.chapters button:not(.turn)').last().click()
 await page.locator('.journey button').last().click()
 await page.getByText('第 60 课',{exact:true}).waitFor()
 const last=catalog.at(-1)
 const heading=await page.locator('header .heading').innerText()
 assert.ok(last.scenes.some(s=>heading.includes(s.title)),heading)
 const sheet=page.locator('.workspace .paper:not(.locked) canvas').first()
 await sheet.waitFor({timeout:30000})
 const r=await sheet.boundingBox()
 await page.mouse.move(r.x+r.width*.25,r.y+r.height*.45)
 await page.mouse.down()
 await page.mouse.move(r.x+r.width*.7,r.y+r.height*.55,{steps:12})
 await page.mouse.up()
 await page.waitForFunction(async()=>{
  const db=await new Promise(resolve=>{
   const req=indexedDB.open('mili-web-family')
   req.onsuccess=()=>resolve(req.result)
  })
  const rows=await new Promise(resolve=>{
   const req=db.transaction('art').objectStore('art').getAll()
   req.onsuccess=()=>resolve(req.result)
  })
  db.close()
  return rows.some(a=>a.base===60&&a.cursor>0)
 })
 await page.reload()
 await click('继续上课')
 await page.getByText('第 60 课',{exact:true}).waitFor()
 assert.deepEqual(errors,[])
 console.log('20 chapters verified, retry, offline resume, MP3 ranges and offline lesson 60 passed')
}catch(e){
 if(page)console.error((await page.locator('body').innerText({timeout:2000}).catch(()=>'' )).slice(0,380))
 throw e
}finally{
 await browser?.close()
 server.close()
}
