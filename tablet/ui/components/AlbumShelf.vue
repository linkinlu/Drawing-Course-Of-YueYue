<script setup lang="ts">
import {computed,onMounted,onUnmounted,ref,watch} from 'vue'
import {BookOpen,ChevronLeft,ChevronRight,Map,Pause,Play,RotateCcw,X} from 'lucide-vue-next'
import {albums} from '../../domain/session/albums.ts'
import {dreamScripts} from '../../../content/lessons/dreamScripts.ts'
import type {Art,Session} from '../../domain/session/model.ts'
import {packFor} from '../../../content/lessons/catalog.ts'
import {sequence,useLesson} from '../../runtime/playback/lesson.ts'
import InkStage from './InkStage.vue'
import Picture from './Picture.vue'

const props=defineProps<{works:Art[];sessions:Session[];start?:number}>()
const emit=defineEmits<{map:[];close:[]}>()
const shelf=computed(()=>albums(props.works))
const selected=ref<number>(),page=ref(0)
const book=computed(()=>shelf.value.find(b=>b.id===selected.value))
const current=computed(()=>book.value?.pages[page.value])
const story=useLesson()
const {cue,index,status,time}=story
const cues=computed(()=>{
 const lesson=current.value?.base
 if(!lesson)return []
 if(lesson===60){
  const choice=props.sessions.find(s=>s.id===current.value?.session)?.dream
  if(choice!==undefined)return [dreamScripts[choice].end,'ZA9023']
 }
 return packFor(lesson).scenes.filter(s=>s.layout==='finale').flatMap(s=>s.cues)
})
const clock=computed(()=>(index.value+time.value)/Math.max(1,cues.value.length))
const end=computed(()=>page.value+1===(book.value?.pages.length||0))
let timer=0
function show(n:number){
 if(!book.value?.pages[n])return
 clearTimeout(timer)
 page.value=n
 story.play(sequence(cues.value))
}
function open(id:number){
 selected.value=id
 show(0)
}
function close(){
 clearTimeout(timer)
 selected.value=undefined
 story.stop()
 emit('close')
}
function toggle(){
 clearTimeout(timer)
 if(status.value==='paused')story.resume()
 else if(status.value==='playing')story.pause()
 else show(end.value?0:page.value+1)
}
watch(status,state=>{
 if(state==='idle'&&book.value&&!end.value&&time.value===1&&!document.hidden)
   timer=window.setTimeout(()=>show(page.value+1),1600)
})
function hidden(){
 if(!document.hidden)return
 clearTimeout(timer)
 if(status.value==='playing')story.pause()
}
function keys(e:KeyboardEvent){
 if(!book.value)return
 if(e.key==='Escape')close()
 if(e.key==='ArrowLeft')show(page.value-1)
 if(e.key==='ArrowRight')show(page.value+1)
}
let startX=0
function swipe(e:TouchEvent){
 const dx=e.changedTouches[0].clientX-startX
 if(Math.abs(dx)>60)show(page.value+(dx<0?1:-1))
}
onMounted(()=>{
 if(props.start!==undefined)open(props.start)
 document.addEventListener('visibilitychange',hidden,true)
 window.addEventListener('keydown',keys)
})
onUnmounted(()=>{
 clearTimeout(timer)
 document.removeEventListener('visibilitychange',hidden,true)
 window.removeEventListener('keydown',keys)
})
</script>
<template>
 <div v-if="shelf.length" class="gallery shelf">
  <button v-for="b of shelf" :key="b.id" @click="open(b.id)">
   <div><Picture small :art="b.pages[0]"/></div>
   <strong>{{b.stamp}} {{b.title}}</strong>
   <small><BookOpen/> {{b.pages.length}} / 3 页 · {{b.pages.length===3?'故事集齐啦':'接着画，接着长'}}</small>
  </button>
 </div>
 <div class="vacant" v-else><h2>画完第一张，故事书就有了第一页</h2><button class="action primary" @click="emit('map')"><Map/>去画画</button></div>
 <div class="reading" v-if="book&&current" role="dialog" aria-modal="true" :aria-label="book.title">
  <div class="top"><b>{{book.stamp}} {{book.title}}</b><span>{{page+1}} / {{book.pages.length}}</span>
   <button class="round" aria-label="合上绘本" @click="close"><X/></button>
  </div>
  <div class="spread" @touchstart.passive="startX=$event.touches[0].clientX" @touchend.passive="swipe">
   <button class="round" aria-label="上一页" :disabled="!page" @click="show(page-1)"><ChevronLeft/></button>
   <div class="leaf" :key="current.id"><InkStage :art="current" :time="clock"/></div>
   <button class="round" aria-label="下一页" :disabled="end" @click="show(page+1)"><ChevronRight/></button>
  </div>
  <div class="narration">
   <button class="round" :aria-label="status==='playing'?'暂停':status==='idle'&&end?'从头播放':'继续'" @click="toggle">
    <Pause v-if="status==='playing'"/><RotateCcw v-else-if="status==='idle'&&end"/><Play v-else/>
   </button>
   <div><strong>{{current.title}}</strong><span v-if="cue">{{cue.speaker}} · {{cue.text}}</span></div>
   <button class="round" aria-label="再听这一页" @click="show(page)"><RotateCcw/></button>
  </div>
 </div>
</template>
<style scoped>
.shelf button{background:linear-gradient(90deg,#ecb977 5%,#fef4d9 6%);padding-left:10%;box-shadow:0 3px #fffdf6,0 5px #dcbd8b,0 8px #81674669}
.shelf button:nth-child(even){background:linear-gradient(90deg,#74bebb 5%,#e0faf0 6%)}
.shelf small{display:flex;gap:.36em;align-items:center}
.reading{position:fixed;inset:0;z-index:10;background:radial-gradient(ellipse at top,#406989,#172b50);display:flex;flex-direction:column;align-items:center;gap:1vh;padding:2vh 2vw;color:#fff6da}
.top,.narration,.spread{display:flex;align-items:center;gap:1em;width:min(100%,123vh);justify-content:space-between}
.top{font-size:1.25em}.round{flex-shrink:0;color:#17576b;min-height:44px;min-width:44px}
.spread{flex:1;min-height:0;container-type:size;touch-action:pan-y;gap:4px}
.leaf{position:relative;aspect-ratio:4/3;width:min(calc(100% - 130px),85vh);width:min(calc(100cqw - 140px),130cqh);border:clamp(5px,1vw,14px) solid #fff8e5;border-radius:4% 6% 6% 4%;background:#fff8e5;box-shadow:0 4px #d4bba3,0 8px #fff1c9,0 12px 30px #091e3b;overflow:hidden}
@media(prefers-reduced-motion:no-preference){.leaf{animation:turn .45s ease-out;transform-origin:left center}@keyframes turn{from{transform:perspective(1100px) rotateY(38deg);opacity:.4}}}
.narration{background:#fffaec;color:#1c4753;border-radius:26px;padding:1vh 2vw;text-align:center;min-height:14vh}
.narration strong,.narration span{display:block;max-width:64vw;overflow:hidden;text-overflow:ellipsis}
.narration strong{color:#107774;white-space:nowrap}
@media(orientation:portrait){.spread{width:100%}.leaf{width:100%}.spread button{position:absolute;bottom:3%;left:12%}.spread button:last-child{left:auto;right:12%}}
</style>
