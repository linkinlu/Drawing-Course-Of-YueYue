import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {entry,launch} from './browser.mjs'

const browser=await launch()
try{
 const page=await browser.newPage()
 page.setDefaultTimeout(8000)
 const errors=[]
 page.on('pageerror',err=>errors.push(err.message))
 const button=name=>page.getByRole('button',{name,exact:true})
 const withCode=existsSync('content/support/coffee.png')
 await page.goto(entry)
 for(const [width,height] of [[1280,800],[360,640],[740,360]]){
  await page.setViewportSize({width,height})
  assert.equal(await page.getByText('请作者喝杯咖啡').count(),0)
  await button('家长工具').click()
  await button('关于朵朵美术').click()
  const dialog=page.getByRole('dialog',{name:'关于朵朵美术'})
  await dialog.waitFor()
  const link=dialog.getByRole('link')
  assert.equal(await link.getAttribute('href'),'https://github.com/linkinlu/Drawing-Course-Of-YueYue')
  assert.equal(await link.getAttribute('target'),'_blank')
  assert.match(await link.getAttribute('rel'),/noopener/)
  const reveal=button('我是家长，查看赞赏码')
  assert.equal(await reveal.count(),withCode?1:0)
  const image=dialog.getByAltText(/作者的咖啡赞赏码/)
  assert.equal(await image.count(),0)
  if(withCode){
   await reveal.click()
   await image.evaluate(img=>img.decode())
   assert.match(await image.getAttribute('src'),/^data:image\/png;base64,/)
   await button('收起赞赏码').click()
   assert.equal(await image.count(),0)
  }
  assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
  await page.screenshot({path:'quality/.tmp/about-'+width+'.png'})
  await button('返回家长工具').click()
  await button('换设备').waitFor()
  assert.equal(await page.getByRole('dialog').getByRole('link').count(),0)
  assert.doesNotMatch(await page.getByRole('dialog').innerText(),/导出|检查|旧版|恢复区|备份/)
  await button('换设备').click()
  await button('从备份恢复').waitFor()
  await button('返回家长工具').click()
  await button('关闭').click()
 }
 for(const hash of ['#restore','#m01','#m01-restore']){
  await page.goto(entry+hash)
  await page.reload()
  await button('全部课程').waitFor()
  await button('家长工具').click()
  await button('关于朵朵美术').waitFor()
  assert.doesNotMatch(await page.locator('body').innerText(),/旧版|恢复区|测试稿/)
 }
 assert.deepEqual(errors,[])
 console.log('About OK, support image:',withCode)
}finally{await browser.close()}
