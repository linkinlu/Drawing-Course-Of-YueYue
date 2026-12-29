<script setup lang="ts">
import {ref,computed,nextTick,onMounted,onUnmounted} from 'vue'
import {House,Settings,Volume2,VolumeX,Undo2,Redo2,Check,Eraser,Lightbulb,RotateCw,Pause,Play,Scan,Columns2,Download,Upload,FolderCheck,X,ChevronRight,Music2,RefreshCw,ArrowLeft,Monitor,CopyCheck} from 'lucide-vue-next'
import Board from '../../components/Board.vue'
import Duoduo from '../../components/Duoduo.vue'
import Ocean from '../../components/Ocean.vue'
import {step,palette} from '../../../../content/lessons/L01/step.ts'
import {useDemo,bundled} from '../../../runtime/playback/demo.ts'
import {storage} from '../../../adapters/preview/store.ts'
import {decodePhoto,download} from '../../../adapters/preview/media.ts'
import {useDraft} from '../../../application/creation/useDraft.ts'
import {parseSample} from '../../../application/transfer/sample.ts'
import {append,type Stroke} from '../../../domain/drawing/paper.ts'
import type {Draft} from '../../../ports/draft.ts'
const localFile=location.protocol==='file:'
const target=location.hash==='#m01-restore'?'restore':'practice'
const {draft,ready,state,problem,load,flush,change,dirty}=useDraft(storage(target))
const {active,phase,status,progress,play,pause,resume,stop,muted,mute,error,external,replace}=useDemo()
const board=ref<InstanceType<typeof Board>>(),busy=ref(false),scale=ref(1),split=ref(false),erase=ref(false),help=ref(false)
const panel=ref<''|'home'|'family'|'finish'|'restore'|'empty'>('')
const colors=['墨黑','珊瑚红','橙色','柠檬黄','海草绿','海蓝','葡萄紫','桃粉']
const text=computed(()=>active.value?['看老师的笔尖','点住','往外拉一小段','停','抬起来'][phase.value]:
    help.value?'从绿点画到小圆圈':draft.value.cursor?'再添几根胡须吧':'从绿点向右画一笔')
const info=ref(''),device=ref('尚未落笔'),free=ref('未知'),screenSize=ref(''),importing=ref<Draft>()
const audioInput=ref<HTMLInputElement>(),fileInput=ref<HTMLInputElement>()
const canEdit=computed(()=>ready.value&&!busy.value&&!active.value&&!panel.value)
let mediaId=0,timer=0
function notify(value:string){info.value=value;clearTimeout(timer);timer=window.setTimeout(()=>info.value='',3600)}
function open(p:typeof panel.value){
  if(busy.value||!ready.value)return
  mediaId++;importing.value=undefined
  stop();panel.value=p
}
function close(){open('')}
function replay(slow=false){
  if(busy.value||!ready.value)return
  help.value=slow
  if(!split.value)board.value?.reset()
  play(slow)
}
function commit(op:Stroke){
  const d=draft.value
  if(op.kind==='erase'&&!d.cursor)return
  const operations=append(d.operations,d.cursor,op)
  change({operations,cursor:operations.length})
  help.value=false
}
function shift(by:number){
  if(canEdit.value)change({cursor:draft.value.cursor+by})
}
function finish(){
  if(busy.value||active.value)return
  const canvas=document.querySelector<HTMLCanvasElement>('.work canvas')
  if(!draft.value.cursor||!canvas){open('empty');return}
  const pixels=canvas.getContext('2d')!.getImageData(0,0,canvas.width,canvas.height).data
  open(new Uint32Array(pixels.buffer).some(n=>n!==0)?'finish':'empty')
}
function toggleSplit(){
  if(!canEdit.value)return
  split.value=!split.value;board.value?.reset()
}
function onInput(kind:string,p:number){
  device.value=({touch:'手指',mouse:'鼠标',pen:'手写笔'} as Record<string,string>)[kind]??kind
  if(kind==='pen')device.value+=' · 压力读数 '+p.toFixed(2)
}
function selected(e:Event){
  const input=e.target as HTMLInputElement,file=input.files?.[0];input.value='';return file
}
function useSound(e:Event){
  const f=selected(e);if(!f)return
  try{replace(f);close();replay()}catch{notify('请选择 6 MB 以内的音频')}
}
function exportDraft(){
  try{
    const raw=JSON.stringify(draft.value);parseSample(raw)
    download('Mili-1-04-'+Date.now()+'.json',raw)
    notify('已请求下载，请在设备的下载目录核对文件')
  }catch{notify('导出失败，请检查当前文件')}
}
async function checkFile(e:Event){
  const f=selected(e);if(!f)return
  const id=++mediaId
  try{
    if(f.size>16_000_000)throw Error()
    const data=parseSample(await f.text())
    if(data.photo)await decodePhoto(data.photo)
    if(id!==mediaId)return
    importing.value=data;panel.value='restore'
  }catch{if(id===mediaId)notify('文件损坏或版本不匹配，当前画稿未改变')}
}
const empty=computed(()=>!problem.value&&!draft.value.operations.length&&!draft.value.photo&&draft.value.mode==='tablet'&&!dirty())
function restore(){
  if(!empty.value||!importing.value)return
  change({...importing.value,mode:'tablet'});board.value?.reset();close()
}
function hide(){if(document.hidden){board.value?.cancel();pause();void flush()}}
function unload(e:BeforeUnloadEvent){if(dirty()){e.preventDefault();e.returnValue=''}}
function escape(e:KeyboardEvent){if(e.key==='Escape'){if(panel.value)close();else stop()}}
function measure(){screenSize.value=screen.width+' × '+screen.height+' CSS px  ·  '+window.devicePixelRatio+' 倍'}
onMounted(async()=>{
  document.addEventListener('visibilitychange',hide)
  window.addEventListener('beforeunload',unload);window.addEventListener('resize',measure);window.addEventListener('keydown',escape)
  measure();await load()
  await nextTick()
  if(draft.value.cursor)notify('上次的画已经打开，接着画吧')
  try{
    const s=await navigator.storage?.estimate()
    if(s?.quota)free.value=((s.quota-(s.usage||0))/1048576).toFixed(0)+' MB'
  }catch{}
})
onUnmounted(()=>{
  document.removeEventListener('visibilitychange',hide)
  window.removeEventListener('keydown',escape);window.removeEventListener('resize',measure);window.removeEventListener('beforeunload',unload)
  clearTimeout(timer)
})
</script>
<template>
<main>
 <Ocean/>
 <header>
  <button class="round" aria-label="课堂入口" @click="open('home')"><House/></button>
  <div class="heading"><span>{{target==='restore'?'恢复练习':'第 1 课'}}</span>{{step.title}}</div>
  <div class="head-right">
    <span class="saved" :class="{warning:problem}" role="status"><FolderCheck/>{{state}}</span>
    <button class="round" :aria-label="muted?'打开声音':'关闭声音'" @click="mute"><VolumeX v-if="muted"/><Volume2 v-else/></button>
    <button class="round" aria-label="家长工具" @click="open('family')"><Settings/></button>
  </div>
 </header>
 <div class="workspace">
  <div class="desk">
    <div class="board-frame" :class="{split}">
     <div class="reference" v-if="split" @click="notify('这是老师的示范，请在右边画')">
       <Board :ops="[]" :cursor="0" color="" locked guide :help="help" :erase="false" :demo="active" :progress="progress" :show-ink="false"/>
       <b>老师示范</b>
     </div>
     <div class="work">
       <Board ref="board" :ops="draft.operations" :cursor="draft.cursor" :color="draft.color" :erase="erase" :guide="!active&&panel!=='finish'" :demo="active&&!split" :progress="progress" :help="help"
         show-ink :locked="!!panel||!ready||active" @commit="commit" @input="onInput" @busy="busy=$event" @scaled="scale=$event"/>
       <b v-if="split">我来画</b>
       <button class="mini" :disabled="!canEdit" :aria-label="split?'大画布':'分屏示范'" @click="toggleSplit"><Monitor v-if="split"/><Columns2 v-else/></button>
       <button v-if="scale>1" class="mini fit" aria-label="恢复整页" @click="board?.reset()"><Scan/>{{Math.round(scale*100)}}%</button>
       <div class="playing" v-if="active">{{status==='paused'?'已暂停':text}}</div>
     </div>
    </div>
    <div class="toolbox">
      <div class="paints">
        <button v-for="(color,i) in palette" :key="color" :aria-label="colors[i]+'画笔'" :disabled="!canEdit" :aria-pressed="!erase&&draft.color===color" :style="{'--ink':color}" @click="erase=false;change({color})"><Check v-if="!erase&&draft.color===color"/></button>
      </div>
      <i/>
      <button class="tool" aria-label="橡皮擦" :aria-pressed="erase" :disabled="!canEdit" @click="erase=!erase"><Eraser/></button>
      <button class="tool" aria-label="撤销" :disabled="!canEdit||!draft.cursor" @click="shift(-1)"><Undo2/></button>
      <button class="tool" aria-label="恢复" :disabled="!canEdit||draft.cursor>=draft.operations.length" @click="shift(1)"><Redo2/></button>
    </div>
  </div>
  <aside>
    <div class="teacher"><Duoduo/><span>朵朵老师</span></div>
    <div class="bubble">{{text}}</div>
    <button class="action" v-if="active" @click="status==='paused'?resume():pause()"><Pause v-if="status==='playing'"/><Play v-else/>{{status==='playing'?'暂停':'继续'}}</button>
    <button class="action" v-else @click="replay()"><Play class="play-icon" fill="currentColor"/>看示范</button>
    <button v-if="active" class="action" @click="replay(help)"><RotateCw/>再看一遍</button>
    <button v-else class="action" @click="replay(true)"><Lightbulb fill="#ffe172"/>帮帮我</button>
    <button class="action primary" v-if="!active" :disabled="busy||!ready" @click="finish"><Check/>画好了</button>
    <button class="action primary" v-else @click="stop"><ArrowLeft/>我来画</button>
  </aside>
 </div>
 <div v-if="panel" class="shade" @click.self="close">
  <section role="dialog" aria-modal="true">
   <button class="dismiss" aria-label="关闭" @click="close"><X/></button>
   <template v-if="panel==='home'">
    <h2>小猫出发啦！</h2><p>第 1 课 · 给米粒画第一根胡须</p>
    <button @click="close"><Play/>继续画<ChevronRight/></button>
    <button @click="open('family')"><Settings/>家长工具<ChevronRight/></button>
   </template>
   <template v-if="panel==='family'">
    <h2>家长工具</h2>
    <p>离线验证版 M01 · {{target==='restore'?'独立恢复区':'练习区'}} · {{localFile?'本地文件':'网页'}}<br>{{screenSize}} · {{device}}<br>浏览器估算可用配额 {{free}} · {{draft.cursor}} 笔</p>
    <p>只在当前浏览器保存。更换网址、清理数据或卸载前，请导出文件。</p>
    <div class="pairs"><button @click="exportDraft"><Download/>导出测试稿</button><button @click="fileInput?.click()"><Upload/>检查与恢复</button></div>
    <button @click="audioInput?.click()"><Music2/>载入 A10 录音（本次）</button>
    <p>{{external?'使用本次选择的录音':bundled?'已内置 A10':'尚无 A10 录音，示范仅含动作提示音'}}<br>“{{step.spokenText}}”</p>
    <p v-if="target==='practice'"><a href="#m01-restore" target="_blank" rel="noopener">打开独立恢复区</a>，可在空白环境测试导入。</p>
   </template>
   <template v-if="panel==='finish'||panel==='empty'">
    <h2>{{panel==='finish'?'米粒的出海票':'想再添一笔吗？'}}</h2>
    <div class="art" v-if="panel==='finish'"><Board :ops="draft.operations" :cursor="draft.cursor" color="" locked :guide="false" :help="false" :erase="false" :demo="false" :progress="0" show-ink/></div>
    <p>{{panel==='finish'?'画稿'+state+'，还可以接着画。':'从绿点出发，向右拉一小段。'}}</p>
    <button class="primary" @click="close"><ArrowLeft/>接着画</button>
    <button v-if="panel==='finish'" @click="exportDraft"><Download/>导出画稿</button>
    <button v-else @click="close();replay(true)"><Lightbulb/>慢慢看一遍</button>
   </template>
   <template v-if="panel==='restore'&&importing">
    <h2>检查测试文件</h2>
    <p>第一课 · 画胡须 · {{importing.cursor}} 笔</p>
    <div class="art"><Board :ops="importing.operations" :cursor="importing.cursor" color="" locked :guide="false" :help="false" :erase="false" :demo="false" :progress="0" show-ink/></div>
    <p v-if="!empty">这里已有数据，不能覆盖。请在空白恢复区或新的浏览器环境导入。</p>
    <button v-else class="primary" @click="restore"><CopyCheck/>确认恢复</button>
    <button @click="open('family')">返回</button>
   </template>
  </section>
 </div>
 <div v-if="info||problem||error" class="notice" role="alert">{{info||problem||error}}<button v-if="problem" @click="dirty()?flush():load()"><RefreshCw/>重试</button></div>
 <input hidden type="file" accept="audio/*" ref="audioInput" @change="useSound"/>
 <input hidden type="file" accept=".json,application/json" ref="fileInput" @change="checkFile"/>
</main>
</template>
