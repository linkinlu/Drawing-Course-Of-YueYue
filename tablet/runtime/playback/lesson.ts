import {computed,ref,shallowRef,onUnmounted} from 'vue'
import {paths} from '../../../content/lessons/paths.ts'
import {lines} from '../../../content/common/lines.ts'
import {lengthOf,clamp} from '../../domain/course/pencil.ts'
import {useReader} from './reader.ts'

type Frame={id:string;from:number;to:number;ms:number;silent?:boolean}
const timing:Record<string,number>={
 A01:7400,A02:5400,A03:4000,A04:4300,A05:4600,A06:5000,A07:4400,
 B01:6200,B02:7600,B03:5600,B04:4800,B05:5000,B06:6000,B07:4900,B08:4600,
 C01:7200,C02:7600,C03:5100,C04:7200,C05:6200,C06:4800,C07:3400,C08:5100,C09:5100,
 A08:2700,A09:2700,A10:5200,A11:2800,A12:6300,B09:4900,B10:4900,
 A20:3800,A21:3800,A22:4900,B25:3800,B26:5000,B27:5400,C20:6200,C21:6200,C22:6200,C23:7600
}
// Fractions partition a path at pen lifts. A line can introduce, draw or invite.
const beats:Record<string,number>={
 A08:0,A09:0,A10:1,A12:1,A15:0,A16:1,A18:0,B09:1,B10:1,B12:0,B13:0,B14:1,
 B16:2/3,B17:1,B19:5/7,B20:1,C07:0,C08:.5,C09:1,CX1:0,CX2:1,CP1:1,CP3:1,BP4:1
}
export function sequence(ids:string[],name?:string,one?:number):Frame[]{
 const strokes=paths[name||'']||[]
 // Dream boards have a dedicated recording for each pen lift, including single-stroke replay.
 if(name?.startsWith('dream-')&&ids.length===strokes.length){
   const frames=ids.map((id,i)=>({id,from:i/ids.length,to:(i+1)/ids.length,
     ms:Math.max(1850,Math.min(5700,lengthOf(strokes[i])*3.4),lines[id].text.length*192)}))
   return one===undefined?frames:[frames[one]]
 }
 if(one!==undefined&&strokes[one])return [{id:ids[0],from:one/strokes.length,to:(one+1)/strokes.length,ms:Math.max(2800,lengthOf(strokes[one])*6)}]
 let last=0
 return ids.map((id,i)=>{
   const from=last,to=strokes.length?(ids.length===1?1:beats[id]??1):0
   last=to
   const drawing=strokes.slice(Math.round(from*strokes.length),Math.round(to*strokes.length))
   const ms=Math.max(timing[id]||Math.max(3000,lines[id].text.length*230),
     ...drawing.map(p=>drawing.length*Math.min(8200,Math.max(2220,6*lengthOf(p)))))
   return {id,from,to,ms}
 })
}

export function useLesson(){
 const voice=useReader()
 const frames=shallowRef<Frame[]>([]),index=ref(0),time=ref(0),slow=ref(false)
 const status=ref<'playing'|'paused'|'idle'>('idle')
 const frame=computed(()=>frames.value[index.value])
 const cue=computed(()=>lines[frame.value?.id])
 const progress=computed(()=>frame.value?frame.value.from+(frame.value.to-frame.value.from)*time.value:0)
 const active=computed(()=>status.value!=='idle')
 let raf=0,since=0,ctx:AudioContext|undefined,beat=0,manual='',offset=0,spoken=false
 let span=0
 function sound(){
   if(voice.muted.value||!window.AudioContext)return
   try{
     ctx??=new AudioContext()
     if(ctx.state==='suspended')void ctx.resume().catch(()=>{})
     const o=ctx.createOscillator(),g=ctx.createGain()
     o.frequency.value=390;g.gain.setValueAtTime(.07,ctx.currentTime)
     g.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+.115)
     o.connect(g);g.connect(ctx.destination);o.start();o.stop(ctx.currentTime+.12)
   }catch{/* optional knock */}
 }
 function tick(now:number){
   if(status.value!=='playing')return
   const f=frame.value
   // Drive poses from the actual recording. A long demonstration may extend
   // past the last word, but buffering and pausing cannot move the pencil.
   const clock=voice.clock()
   if(clock){
     const drawing=f.from!==f.to
     const minimum=drawing?Math.min(f.ms,manual?7500:10000):0
     span=Math.max(clock.duration,minimum)
     time.value=clamp(Math.max(time.value,clock.position/span))
   }else if(!voice.reading.value){
     time.value=clamp(time.value+Math.max(0,now-since)*(slow.value?.68:1)/(span||f.ms))
   }
   since=now
   const taps=f.id==='B05'?[.27,.57,.74]:['C04','C20','C21','C22','A21'].includes(f.id)?[.04,.19,.27]:[]
   if(beat<taps.length&&time.value>=taps[beat]){beat++;sound()}
   if(time.value===1&&!voice.reading.value){
     if(index.value+1>=frames.value.length){status.value='idle';return}
     index.value++;span=0;time.value=0;beat=0
     if(!frame.value.silent)voice.say(cue.value.text,slow.value)
   }
   raf=requestAnimationFrame(tick)
 }
 function stop(){
   cancelAnimationFrame(raf);voice.silence();status.value='idle';span=0;frames.value=[];index.value=0;time.value=0;beat=0;offset=0;spoken=false
 }
 function pause(){
   if(status.value==='playing'){cancelAnimationFrame(raf);status.value='paused';offset=voice.position();spoken=!voice.reading.value&&!voice.muted.value&&voice.available.value}
   voice.silence()
 }
 function resume(){
   if(!frame.value||status.value==='playing')return
   if(document.hidden){status.value='paused';return}
   status.value='playing';since=performance.now()
   if(!spoken&&!frame.value.silent)voice.say(manual||cue.value.text,slow.value,offset)
   offset=0;spoken=false
   raf=requestAnimationFrame(tick)
 }
 function play(list:Frame[],slower=false,description='',at=0){
   stop();frames.value=list;index.value=at;slow.value=slower;manual=description;resume()
 }
 onUnmounted(()=>{stop();void ctx?.close()})
 return {...voice,progress,status,active,play,pause,resume,stop,index,time,frame,cue,slow}
}
