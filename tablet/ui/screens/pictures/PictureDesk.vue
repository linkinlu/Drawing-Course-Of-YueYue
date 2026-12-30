<script setup lang="ts">
import {computed,ref,shallowRef,onMounted,onUnmounted} from 'vue'
import {ArrowLeft,ArrowRight,Check,ChevronLeft,Expand,Shrink,Pause,Play,RotateCw,Volume2,VolumeX,X,Scan,Palette} from 'lucide-vue-next'
import type {PictureGuide} from '../../../../content/pictures/catalog.ts'
import type {Mode} from '../../../../content/lessons/catalog.ts'
import sheet from '../../../../content/pictures/friends-sheet.jpg'
import {dialogue} from '../../../../content/common/dialogue.ts'
import {newArt,putArt,uid,type Art,type Library} from '../../../domain/session/model.ts'
import {append,type Stroke,type Brush} from '../../../domain/drawing/paper.ts'
import {lengthOf} from '../../../domain/course/pencil.ts'
import {practiceProgress} from '../../../domain/practice/ready.ts'
import {localGroup} from '../../../domain/practice/imported.ts'
import type {useLibrary} from '../../../application/creation/library.ts'
import {useLesson} from '../../../runtime/playback/lesson.ts'
import Board from '../../components/Board.vue'
import BaseArt from '../../components/BaseArt.vue'
import Tools from '../../components/Tools.vue'
import Photo from '../../components/Photo.vue'
import ModePicker from '../../components/ModePicker.vue'
import PictureExample from './PictureExample.vue'

const props=defineProps<{lib:ReturnType<typeof useLibrary>;mode:Mode;guide:PictureGuide}>()
const emit=defineEmits<{back:[];gallery:[];mode:[Mode]}>()
const {book,edit,transact,flush,blocking,state,error}=props.lib
// The parent keys the desk by picture and surface. The other surface keeps
// its own draft and position, independent of classroom session records.
const {guide,mode}=props
const paper=mode==='paper',key=mode+'/'+guide.id
const local=guide.category===localGroup
const saved=book.value.sketches?.[key]
const index=ref(saved&&!saved.done?Math.min(saved.step,guide.steps.length-1):0)
const outline=ref(false),one=ref(-1),source=ref(false)
const box=guide.photoBox
const step=computed(()=>guide.steps[index.value])
const last=computed(()=>index.value===guide.steps.length-1)
const id=computed(()=>key+'/'+index.value)
const draft=shallowRef<Art>(book.value.works.find(a=>a.picture===guide.id&&!a.finished&&a.kind==='free')||
 {...newArt(0,guide.title),picture:guide.id})
const choices=['描着画','跟着画','自己画'] as const
const level=ref(local?0:1)
try{
 const pref=localStorage.getItem('mili.picture.help')
 if(!local&&pref!==null&&['0','1','2'].includes(pref))level.value=Number(pref)
}catch{/* use session defaults */}
const prompt=computed(()=>local&&!last.value?'PIC0'+(paper?3:level.value+2):step.value.cue)
const board=ref<InstanceType<typeof Board>>()
const busy=ref(false),wide=ref(false),scale=ref(1),hint=ref(''),pending=ref(false)
const popup=ref<'empty'|'model'|''>('')
const brush=ref<Brush>('ink'),erase=ref(false),fill=ref(false),size=ref(local?6:11),color=ref('#283549')
const underlay=ref(true)
const upcoming=computed(()=>guide.steps.slice(index.value+1,-1).flatMap(s=>s.strokes).map(path=>path.join(' ')))
const {play,pause,resume,stop,status,progress,active,say,mute,muted}=useLesson()
const progressInfo=computed(()=>practiceProgress({id:id.value,layout:'split'},draft.value.ops.slice(0,draft.value.cursor),step.value.strokes))
const origin=computed(()=>step.value.strokes[progressInfo.value.guide]?.[0])
let timer=0,tipTimer=0
function stay(){
 clearTimeout(timer)
 pending.value=false
}
function cancelHint(){
 clearTimeout(tipTimer);hint.value=''
}
function tip(code:string){
 stay();stop();cancelHint()
 hint.value=dialogue[code].text
 say(hint.value)
 tipTimer=window.setTimeout(cancelHint,4600)
}
function selectHelp(i:number){
 level.value=i
 try{if(!local)localStorage.setItem('mili.picture.help',String(i))}catch{/* keep in memory */}
 tip('PIC0'+(i+2))
}
function replay(slow=false,advance=false){
 stay();cancelHint()
 const {strokes}=step.value
 const ms=Math.max(3000,strokes.length*1850,strokes.reduce((total,p)=>total+lengthOf(p)*4,0))
 // Imported cards share a spoken prompt.
 // Play it on entry or replay, without repeating it on every pen lift.
 play([{id:last.value&&slow?'PIC06':prompt.value,from:0,to:strokes.length?1:0,ms,silent:local&&advance&&!last.value}],slow)
}
function sound(){
 mute()
 if(!muted.value)replay()
}
function record(b:Library,done=false){
 b.sketches={...b.sketches,[key]:{step:done?0:index.value,done}}
}
function update(a:Art){
 draft.value=a
 edit(b=>{putArt(b,a);record(b)})
}
function commit(op:Stroke){
 if(blocking.value||popup.value||paper||(!draft.value.cursor&&op.kind==='erase'))return
 const a=draft.value
 const ops=append(a.ops,a.cursor,{...op,id:uid(),step:id.value})
 update({...a,ops,cursor:ops.length})
 stay()
 if(op.kind!=='draw'||last.value||!progressInfo.value.ready)return
 const here=id.value
 pending.value=true
 timer=window.setTimeout(()=>{
   pending.value=false
   if(!document.hidden&&!busy.value&&!blocking.value&&!error.value&&!popup.value&&here===id.value&&progressInfo.value.ready)go(1)
 },2600)
}
function undo(by:number){
 stay()
 const a=draft.value,cursor=a.cursor+by
 if(cursor>=0&&cursor<=a.ops.length)update({...a,cursor})
}
function go(delta:number){
 if(busy.value||blocking.value||popup.value)return
 stay()
 const next=index.value+delta
 if(next<0||next>=guide.steps.length)return
 index.value=next
 edit(b=>record(b))
 erase.value=fill.value=false
 board.value?.reset()
 replay(false,true)
}
function savePaper(photo:string){
 return transact(b=>putArt(b,{...newArt(0,guide.title),picture:guide.id,kind:'photo',finished:true,photo}))
}
async function done(){
 if(blocking.value||busy.value)return
 stay();stop()
 const a=draft.value
 const ok=await transact(b=>{
   if(!paper)putArt(b,{...a,finished:true})
   record(b,true)
 })
 if(!ok)return
 if(paper)emit('back')
 else emit('gallery')
}
function next(){
 if(blocking.value||busy.value)return
 if(!last.value){go(1);return}
 stay();stop()
 if(!paper&&(!draft.value.cursor||!board.value?.hasInk()))popup.value='empty'
 else void done()
}
function example(){
 stay();stop();one.value=-1;outline.value=false;source.value=false;popup.value='model'
}
function strokeAt(i:number){
 const strokes=step.value.strokes
 if(!strokes[i])return
 source.value=false;one.value=i
 const cue='GS'+(i+1)+'0'
 const end=(i+1-.00001)/strokes.length
 play([{id:dialogue[cue]?cue:'GS10',from:i/strokes.length,to:end,ms:Math.max(2600,lengthOf(strokes[i])*5)}],true)
}
function toggleSource(){
 stop();one.value=-1;outline.value=false;source.value=!source.value
}
function toggleOutline(){
 stop();source.value=false
 if(one.value>=0){one.value=-1;outline.value=false}
 else outline.value=!outline.value
}
function close(){
 stop();popup.value=''
}
async function leave(target?:Mode){
 if(busy.value||blocking.value)return
 stay();stop()
 if(!await flush())return
 if(target)emit('mode',target)
 else emit('back')
}
function hide(){
 if(!document.hidden)return
 stay();pause();board.value?.cancel();void flush()
}
onMounted(()=>{
 document.addEventListener('visibilitychange',hide,true)
 replay()
})
onUnmounted(()=>{
 stay();cancelHint()
 document.removeEventListener('visibilitychange',hide,true)
})
</script>
<template>
 <header class="sketch-header">
  <div class="back">
   <button class="round" aria-label="返回看图学画" :disabled="busy||blocking" @click="leave()"><ChevronLeft/></button>
   <ModePicker class="compact" :mode="mode" :disabled="busy||blocking" @select="leave"/>
  </div>
  <div class="heading"><span>{{index+1}} / {{guide.steps.length}}</span><b>{{guide.title}}</b></div>
  <div class="head-right">
   <small v-if="!paper" class="saved">{{state}}</small>
   <button class="round" :aria-label="muted?'打开声音':'关闭声音'" @click="sound"><VolumeX v-if="muted"/><Volume2 v-else/></button>
   <Photo v-if="paper" :disabled="blocking||busy" :playing="status==='playing'" :save="savePaper" @pause="stay();pause()" @resume="resume"/>
  </div>
 </header>
 <div class="workspace live sketch" :class="{drawing:!paper,full:wide,physical:paper}">
  <div v-if="!wide" class="lesson-side">
   <button class="reference-image" aria-label="放大参考图" @click="example">
    <PictureExample :guide="guide"/>
    <span><Expand/>参考图</span>
   </button>
   <button v-if="!paper" class="demo" aria-label="再看这一步" @click="replay()">
    <PictureExample :guide="guide" :step="index" :progress="progress" :playing="active"/>
    <span><Palette v-if="last"/><Play v-else/>{{last?'上色参考':'笔画示范'}}</span>
   </button>
   <div class="playback">
    <button v-if="active" :aria-label="status==='playing'?'暂停':'继续'" @click="status==='playing'?pause():resume()">
     <Pause v-if="status==='playing'"/><Play v-else/>
    </button>
    <button @click="replay(true)"><RotateCw/>{{last?'听提示':'慢慢看'}}</button>
   </div>
   <div class="assists" v-if="!paper" role="group" aria-label="辅助方式">
    <button v-for="(name,i) in choices" :key="name" :aria-pressed="level===i" @click="selectHelp(i)">{{name}}</button>
   </div>
  </div>
  <div class="desk">
   <div class="board-frame">
    <div class="work">
     <PictureExample v-if="paper" :guide="guide" :step="index" :progress="progress" :playing="active"/>
     <Board v-else ref="board" :ops="draft.ops" :cursor="draft.cursor" :locked="blocking||!!popup"
      :size="size" :color="color" :erase="erase" :fill="fill" :brush="brush" show-ink
      :guide="false" :demo="false" :help="false" :progress="0" @input="stay" @busy="busy=$event"
      @commit="commit" @tip="tip" @scaled="scale=$event">
      <template #base>
       <BaseArt :base="0"/>
       <img v-if="local&&underlay&&level===0&&!last" class="underlay" :src="guide.image" alt=""/>
       <svg v-if="local&&level===0&&!last" viewBox="0 0 1000 750" aria-hidden="true" fill="none" stroke="#678593" stroke-width="5" opacity=".42" stroke-linecap="round" stroke-linejoin="round">
        <polyline v-for="(points,i) in upcoming" :key="i" :points="points"/>
       </svg>
      </template>
      <template #guide>
       <svg v-if="!last&&level<2&&!erase&&!fill" viewBox="0 0 1000 750" aria-hidden="true">
        <g v-if="level===0" fill="none" stroke="#188c88" stroke-width="7" :stroke-dasharray="local?'8 10':'10 16'" stroke-linecap="round" :opacity="local?.75:.42">
         <polyline v-for="(line,i) of step.strokes" :key="i" :points="line.map(p=>p.join(',')).join(' ')"/>
        </g>
        <circle v-if="origin" :cx="origin[0]" :cy="origin[1]" r="15" fill="#0ba98b" stroke="white" stroke-width="5"/>
       </svg>
      </template>
     </Board>
     <button v-if="scale>1" class="mini fit" :disabled="busy" @click="board?.reset()"><Scan/>{{Math.round(scale*100)}}%</button>
     <button v-else-if="local&&!paper&&level===0&&!last" class="mini ghost" :disabled="busy" @click="underlay=!underlay">{{underlay?'隐藏底图':'显示底图'}}</button>
     <button v-if="pending" class="hold" @click="stay"><Pause/>再画一会</button>
     <span v-if="hint" class="ink-notice" role="status">{{hint}}</span>
    </div>
   </div>
   <Tools v-if="!paper" v-model:brush="brush" v-model:size="size" v-model:erase="erase" v-model:fill="fill" v-model:color="color"
    :cursor="draft.cursor" :total="draft.ops.length" :locked="busy||blocking" can-fill @interact="stay" @tip="tip" @move="undo">
    <button class="expand-sheet" :aria-label="wide?'显示示范':'放大画纸'" :disabled="busy" @click="wide=!wide"><Shrink v-if="wide"/><Expand v-else/></button>
   </Tools>
  </div>
 </div>
 <div class="stepbar">
  <button class="round" :disabled="!index||busy||blocking" aria-label="上一步" @click="go(-1)"><ArrowLeft/></button>
  <button class="speech" aria-label="再听一次" @click="replay()"><Volume2/>{{dialogue[prompt].text}}</button>
  <button class="action primary" :disabled="busy||blocking" @click="next"><Check v-if="last||paper"/><ArrowRight v-else/>{{last||paper?'画好了':'下一步'}}</button>
 </div>
 <div v-if="popup" class="shade" @click.self="!blocking&&close()">
  <section role="dialog" aria-modal="true" :class="{large:popup==='model'}">
   <button class="dismiss" aria-label="关闭" :disabled="blocking" @click="close"><X/></button>
   <template v-if="popup==='empty'">
    <h2>还没画上去呢</h2>
    <button class="primary" @click="close">回去画</button>
    <button @click="leave()">换张图</button>
   </template>
   <template v-else>
    <svg v-if="box&&source" class="example original" :viewBox="'0 0 '+box[2]+' '+box[3]" :aria-label="guide.title+'的照片参考'">
     <svg :width="box[2]" :height="box[3]" overflow="hidden">
      <image :href="sheet" :x="-box[0]" :y="-box[1]" width="2160" height="3840"/>
     </svg>
    </svg>
    <PictureExample v-else-if="one<0" :guide="guide" :outline="outline"/>
    <PictureExample v-else :guide="guide" :step="index" :progress="progress" playing/>
    <div class="example-actions">
     <button v-if="box" @click="toggleSource">{{source?'看彩色图':'看原图'}}</button>
     <button @click="toggleOutline">{{one>=0||outline?(local?'看原图':'看彩色图'):'看线稿'}}</button>
     <button v-if="!last&&one<0" @click="strokeAt(0)"><Play/>一笔一笔看</button>
     <template v-if="one>=0">
      <button aria-label="上一笔" :disabled="one===0" @click="strokeAt(one-1)"><ArrowLeft/></button>
      <button @click="strokeAt(one)"><RotateCw/>第 {{one+1}} 笔</button>
      <button aria-label="下一笔" :disabled="one+1>=step.strokes.length" @click="strokeAt(one+1)"><ArrowRight/></button>
     </template>
    </div>
   </template>
  </section>
 </div>
</template>
<style scoped>
.sketch-header .back,.playback,.assists,.stepbar{display:flex;align-items:center;gap:.7vw}
.sketch-header .heading{font-size:clamp(15px,2vw,26px);white-space:nowrap}
.sketch-header .heading b{max-width:26vw;overflow:hidden;text-overflow:ellipsis}
.underlay{opacity:.19;object-fit:contain}
.ghost{font-size:clamp(12px,1.2vw,16px);min-height:36px;padding:.5em .75em;top:5px;right:5px}
.sketch{margin-top:1.8vh;gap:1.3vw;width:100%;min-height:0}
.sketch.physical{max-width:166vh}
.sketch .desk{min-height:0}
.lesson-side{flex:0 0 clamp(195px,22vw,348px);display:flex;flex-direction:column;gap:1.3vh;min-height:0;justify-content:center}
.lesson-side>button{position:relative;min-height:0;max-height:42%;flex:1;border:4px solid #fffdf5;box-shadow:0 4px #2968753b;background:#fff9eb;border-radius:20px;overflow:hidden;padding:0 0 22px}
.lesson-side .demo{background:#fff;border-color:#ffe29c}
.lesson-side>button span{font-weight:800;font-size:clamp(12px,1.16vw,18px);display:flex;align-items:center;position:absolute;bottom:1%;gap:.4em;color:#19665c}
.playback,.assists{flex:none;justify-content:center}
.playback button,.assists button,.hold{background:#fffaf0;min-height:42px;border-radius:44px;box-shadow:0 4px #2a717637;padding:.42em .75em;font-size:clamp(14px,1.3vw,20px);font-weight:750}
.assists{background:#fff8ea;gap:0;padding:3px;border-radius:30px}
.assists button{flex:1;box-shadow:none;padding:0 .19em;font-size:clamp(13px,1.23vw,19px);white-space:nowrap}
.assists button[aria-pressed=true]{background:#147971;color:white}
.hold{position:absolute;bottom:4%;overflow:hidden;color:#0a7069;background:#dcfff2}
.hold::after{content:"";position:absolute;inset:auto 0 0;height:5px;background:#28b698;transform-origin:left;animation:ticking 2.6s linear forwards}
@keyframes ticking{from{transform:scaleX(0)}to{transform:scaleX(1)}}
.stepbar{margin:1.8vh auto 0;width:min(100%,160vh);gap:1.2vw}
.stepbar .action{width:auto;flex:none;padding:0 1.45em;min-height:clamp(43px,7vh,74px);font-size:clamp(15px,1.8vw,26px)}
.speech{flex:1;background:#fffcf2;color:#163d53;border-radius:22px;min-height:46px;font-weight:750;font-size:clamp(15px,1.65vw,24px);padding:.5em .9em}
.large{width:min(94vw,105vh);padding:2vh 3vw}
.large .example{display:block;width:100%;height:min(63dvh,58vw);max-height:none}
.example-actions{display:flex;align-items:center;justify-content:center;gap:1vw;flex-wrap:wrap}
.large button:not(.dismiss){width:auto;min-width:44px;min-height:44px;padding:.5em .75em;font-size:clamp(14px,1.65vw,22px)}
@media(max-aspect-ratio:1/1){
 .sketch,.sketch.live.drawing{flex-direction:column;min-height:0}
 .sketch .desk,.sketch.live.drawing .desk{width:100%;height:auto;flex:1 1 0;min-height:0}
 .lesson-side{flex:0 0 18vh;display:grid;grid-template-columns:1fr 1fr 1.1fr;grid-template-rows:1fr 1fr;gap:1vw}
 .lesson-side>button{grid-row:1/3;min-width:0;max-height:100%;height:100%;padding-bottom:20px}
 .assists{grid-column:3}.assists button{font-size:clamp(11px,2vw,16px);padding:0;white-space:normal}
 .playback{align-self:end}.playback button{font-size:clamp(12px,2vw,16px);padding:.4em}
 .physical .lesson-side{display:flex;flex-direction:row;justify-content:center;flex-basis:14vh}
 .physical .lesson-side>button{flex:0 1 35vw}.physical .playback{align-self:center}
}
@media(max-width:580px){
 .stepbar .action{padding:0 .5em}.speech{font-size:13px;padding:.4em}
 .sketch-header .heading{font-size:12px;padding:.35em;letter-spacing:0}.sketch-header .heading span{font-size:10px}
 .lesson-side{flex-basis:15vh}.lesson-side>button{border-radius:12px}
 .assists button{font-size:11px}
}
@media(orientation:landscape) and (max-height:530px){
 .lesson-side{flex-basis:170px}.playback button,.assists button{min-height:32px;font-size:12px}
 .stepbar .action,.speech{min-height:36px;font-size:14px}.sketch{gap:1vw}
}
</style>
