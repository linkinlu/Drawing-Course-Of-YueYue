import {createSSRApp,h} from 'vue'
import {renderToString} from 'vue/server-renderer'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {lines} from '../../content/common/lines.ts'
import {voiceBank,useReader} from '../../tablet/runtime/playback/reader.ts'
import {poseAt} from '../../tablet/domain/course/acting.ts'
test('配音文件只匹配台词编号，朗读文本唯一，缺句保持可用',()=>{
 const bank=voiceBank({'abc/A01.mp3':'first','abc/A02.wav':'cat','abc/未知.mp3':'unused'})
 assert.equal(bank.size,2)
 assert.equal(bank.get(lines.A01.text),'first')
 assert.equal(bank.get(lines.A02.text),'cat')
 assert.equal(bank.get(lines.A05.text),undefined)
 assert.equal(new Set(Object.values(lines).map(l=>l.text)).size,Object.keys(lines).length)
})
test('故事动作跟台词走，同一时刻听话者与说话者可有不同反应',()=>{
 assert.equal(poseAt('米粒','A02',.1),'listen')
 assert.equal(poseAt('米粒','A02',.4),'special')
 assert.equal(poseAt('米粒','A02',.8),'glad')
 assert.equal(poseAt('朵朵','A10',.5),'point')
 assert.equal(poseAt('朵朵','AH7',.5),'glad')
 assert.equal(poseAt('糖糖','C04',.3),'listen')
 assert.notEqual(poseAt('糖糖','B05',.4),poseAt('米粒','B05',.4))
})
test('换句时取消旧声音，旧回调无效，出错只保留字幕，重试可恢复',async()=>{
 const audio:Clip[]=[]
 class Clip{
   paused=false;onended?:()=>void;onerror?:()=>void;src=''
   play(){audio.push(this);this.paused=false;return Promise.resolve()}
   pause(){this.paused=true}
 }
 const fake={
   Audio:Clip,document:{hidden:false,addEventListener(){}},
   window:{setTimeout:()=>0,get speechSynthesis(){throw Error('禁止调用系统语音')}}
 }
 Object.assign(globalThis,fake)
 try{
  const app=createSSRApp({setup(){
    const r=useReader(new Map([[lines.A01.text,'fixture'],[lines.A02.text,'cat']]))
    const other=useReader(new Map([[lines.A05.text,'rabbit']]))
    r.say(lines.A01.text);assert.equal(r.reading.value,true)
    const late=audio[0].onerror!
    r.say(lines.A02.text);late()
    assert.equal(r.reading.value,true)
    assert.equal(audio.at(-1)?.src,'cat')
    other.say(lines.A05.text);assert.equal(r.reading.value,false)
    assert.equal(audio.at(-1)?.src,'rabbit')
    other.silence();assert.equal(audio[0].paused,true)
    r.say(lines.A01.text);audio.at(-1)!.onerror!()
    assert.equal(r.available.value,false)
    r.say(lines.A02.text);assert.equal(r.available.value,true)
    audio.at(-1)!.onended!();assert.equal(r.reading.value,false)
    r.say('unknown');assert.equal(r.available.value,false)
    return ()=>h('div')
  }})
  await renderToString(app)
 }finally{for(const key of Object.keys(fake))Reflect.deleteProperty(globalThis,key)}
})
