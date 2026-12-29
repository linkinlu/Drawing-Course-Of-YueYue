import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {launch,entry} from './browser.mjs'

// Test the actual bytes in the single-file release, without any device voice or network.
const ids=readdirSync('content/voices').filter(n=>n.endsWith('.mp3')).map(n=>n.slice(0,-4))
const sample=id=>readFileSync('content/voices/'+id+'.mp3').toString('base64')
export async function verifyVoices(browser,url){
 const page=await browser.newPage({viewport:{width:1280,height:800}})
 page.setDefaultTimeout(30000)
 const errors=[]
 page.on('pageerror',err=>errors.push(err.message))
 await page.addInitScript(()=>{
   Object.defineProperty(window,'speechSynthesis',{get(){throw Error('device speech used')}})
   window.SpeechSynthesisUtterance=undefined
   const play=HTMLMediaElement.prototype.play
   HTMLMediaElement.prototype.play=function(){
     window.lastClip=this
     if(!navigator.userActivation.hasBeenActive)return Promise.reject(new DOMException('Tap first','NotAllowedError'))
     return play.call(this)
   }
 })
 await page.goto(url)
 await page.context().setOffline(true)
 const click=name=>page.getByRole('button',{name,exact:true}).first().click()
 async function hear(id,min=.12){
   await page.waitForFunction(({encoded,min})=>{
     const a=window.lastClip
     return a?.currentSrc.endsWith(encoded)&&!a.paused&&!a.muted&&a.volume>0&&a.currentTime>min&&a.duration>.4
   },{encoded:sample(id),min})
 }
 await click('点我听声音');await hear('UI00')
 for(const [name,id] of [['米粒','UI02'],['糖糖','UI03'],['朵朵老师','UI01']]){
   await click(name);await hear(id)
 }
 await click('开始第一课');await hear('G01')
 await click('平板上画');await hear('A01',.45)
 await click('暂停故事')
 const mark=await page.evaluate(()=>lastClip.currentTime)
 assert.ok(await page.evaluate(()=>lastClip.paused))
 await click('继续故事');await hear('A01',mark+.1)
 await hear('A02')
 await click('关闭声音')
 assert.ok(await page.evaluate(()=>lastClip.paused))
 await click('打开声音');await hear('A02')
 for(const [index,mode,intro] of [[1,'平板上画','B02'],[2,'纸上跟画','C02']]){
   await click('回首页')
   await click('全部课程')
   await page.locator('.journey button').nth(index).click()
   await click(mode);await hear(intro)
   if(index===1){
     await click('听听糖糖的心愿');await hear('B03')
   }else{
     await click('下一步');await hear('C04')
     await click('听米粒猜恐龙');await hear('C05')
   }
 }
 assert.deepEqual(errors,[])
 console.log('PASS browser autoplay refusal, tap, all three speakers, mode, resume, natural switch, mute, three lessons and paper mode offline')
 await page.close()
}

export async function decodeBank(browser,url){
 const page=await browser.newPage()
 page.setDefaultTimeout(60000)
 await page.goto(url)
 const html=readFileSync('dist/index.html','utf8')
 assert.doesNotMatch(html,/speechSynthesis|SpeechSynthesisUtterance/)
 const urls=Array.from(html.matchAll(/data:audio\/[a-z0-9.+-]+;base64,([A-Za-z0-9+/=]+)/gi),m=>m[1])
 assert.equal(urls.length,ids.length)
 const byClip=new Map(ids.map(id=>[sample(id),id]))
 const results=await page.evaluate(async ()=>{
   const clips=Array.from(document.querySelectorAll('script')).flatMap(s=>Array.from(s.textContent.matchAll(/data:audio\/[a-z0-9.+-]+;base64,([A-Za-z0-9+/=]+)/gi),m=>m[1]))
   const ctx=new OfflineAudioContext(1,1,24000)
   const summary=[]
   for(const clip of clips){
     const bytes=Uint8Array.from(atob(clip),c=>c.charCodeAt(0))
     const decoded=await ctx.decodeAudioData(bytes.buffer)
     const samples=decoded.getChannelData(0)
     let energy=0,peak=0
     for(const x of samples){energy+=x*x;peak=Math.max(peak,Math.abs(x))}
     summary.push({seconds:decoded.duration,peak,rms:Math.sqrt(energy/samples.length)})
   }
   return summary
 })
 assert.equal(results.length,ids.length)
 assert.equal(byClip.size,ids.length)
 for(const [i,{seconds,peak,rms}] of results.entries()){
   const id=byClip.get(urls[i])
   assert.ok(id&&seconds>.4&&seconds<18&&peak>.05&&rms>.006,id+' '+JSON.stringify(results[i]))
   byClip.delete(urls[i])
 }
 assert.equal(byClip.size,0)
 console.log('PASS Chrome decoded '+results.length+' unique non-silent embedded MP3s, '+Math.round(results.reduce((s,row)=>s+row.seconds,0))+' seconds')
 await page.close()
}

if(process.argv[1]?.endsWith('voice-playback.mjs')){
 const browser=await launch()
 try{
   const url=process.argv[2]||entry
   await decodeBank(browser,url)
   await verifyVoices(browser,url)
 }finally{await browser.close()}
}
