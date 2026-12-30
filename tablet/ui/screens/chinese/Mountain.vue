<script setup lang="ts">
import {computed,ref} from 'vue'
import {Check,Lightbulb,Undo2,RotateCcw,ChevronRight} from 'lucide-vue-next'
import type {Clip} from '../../../../content/chinese/river'
import {character,follows,type Point} from '../../../../content/chinese/strokes'
const props=defineProps<{memory:boolean;locked:boolean;word?:string;review?:boolean}>()
const emit=defineEmits<{say:[Clip];step:[number];complete:[boolean,number,string[]];skip:[]}>()
const {model,labels,targets}=character(props.word||'山')
const ink=ref<Point[][]>([]),pending=ref<Point[]>([]),hint=ref(0),errors=ref(0),compare=ref(false)
const index=computed(()=>ink.value.length)
const guide=computed(()=>!props.memory||hint.value>=3||compare.value)
let pen:number|undefined
function xy(e:PointerEvent){
 const rect=(e.currentTarget as SVGSVGElement).getBoundingClientRect()
 return {x:(e.clientX-rect.left)*300/rect.width,y:(e.clientY-rect.top)*300/rect.height}
}
function down(e:PointerEvent){
 if(pen!==undefined||props.locked||compare.value||e.button!==0)return
 pen=e.pointerId
 ;(e.currentTarget as SVGElement).setPointerCapture(pen)
 pending.value=[xy(e)]
}
function move(e:PointerEvent){
 if(pen===e.pointerId)pending.value.push(xy(e))
}
function cancel(){pen=undefined;pending.value=[]}
function distance(a:Point,b:Point){return Math.hypot(a.x-b.x,a.y-b.y)}
// Check direction and bend as well as the two ends. Never score ambiguous ink as wrong.
function fits(points:Point[],n:number){
 return follows(points,targets[n])
}
function up(e:PointerEvent){
 if(pen!==e.pointerId)return
 move(e)
 const stroke=pending.value
 cancel()
 if(stroke.length<2||stroke.every(p=>distance(p,stroke[0])<6))return
 if(!props.memory&&!fits(stroke,index.value)){
  errors.value++
  emit('say',labels[index.value]==='竖折'?'turn':'retry')
  return
 }
 ink.value.push(stroke)
 if(!props.memory){
  if(index.value===model.length)submit()
  else emit('step',index.value)
 }
}
function submit(){
 if(props.locked||pen!==undefined||!index.value)return
 const match=index.value===model.length&&ink.value.every(fits)
 compare.value=!match
 emit('complete',match,hint.value,ink.value.map(pathData))
}
function help(){
 hint.value=Math.min(3,hint.value+1)
 emit('say',(['hint1','hint2','hint3'] as const)[hint.value-1])
}
function pathData(points:Point[]){
 return points.map((p,i)=>(i?'L':'M')+Math.round(p.x)+' '+Math.round(p.y)).join(' ')
}
function undo(){
 ink.value.pop()
 if(!props.memory)emit('step',index.value)
}
</script>
<template>
 <div class="practice">
  <div class="pad">
   <svg class="field" viewBox="0 0 300 300" aria-label="田字格练习" @pointerdown="down" @pointermove="move" @pointercancel="cancel" @pointerup="up" @lostpointercapture="cancel">
    <path d="M0 150H300M150 0V300" stroke="#e69c87" stroke-dasharray="5 5" stroke-width="1.4"/>
    <g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="17">
     <path v-for="(d,i) of model" v-show="guide&&!compare||(hint===2&&i===0)" :key="i" :d="d" stroke="#d4ded5"/>
     <path v-for="(stroke,i) in ink" :key="'p'+i" :d="pathData(stroke)" stroke="#203d49"/>
     <g v-if="guide&&!compare&&index<model.length&&!pending.length&&!locked" :key="index">
      <path :d="model[index]" class="trail" pathLength="1" stroke="#38b999"/>
      <circle :cx="targets[index][0].x" :cy="targets[index][0].y" r="10" fill="#ec744c" stroke="white" stroke-width="2"/>
     </g>
     <path v-if="pending.length" :d="pathData(pending)" stroke="#203d49"/>
    </g>
   </svg>
   <svg v-if="compare" class="sample" viewBox="0 0 300 300"><path v-for="d in model" :key="d" :d="d" fill="none" stroke="#0d7068" stroke-width="17"/></svg>
  </div>
  <div class="controls">
   <strong>{{compare?'对照看一看':memory?'听一听，试着写':index<model.length?'第 '+(index+1)+' 笔 · '+labels[index]:'写好啦'}}</strong>
   <button v-if="compare&&!locked" @click="ink=[];compare=false;hint=3;emit('say','hint3')">再写一次</button>
   <template v-if="!locked&&!compare">
    <button v-if="index" @click="undo"><Undo2/>撤一笔</button>
    <button v-if="memory" @click="help"><Lightbulb/>想一想</button>
    <button v-if="memory" class="go" :disabled="!index" @click="submit"><Check/>写好了</button>
    <button v-if="!memory" @click="emit('step',index)"><RotateCcw/>再看一次</button>
   </template>
   <button v-if="!locked&&(review||compare||errors>=2||hint>=3)" @click="emit('skip')">{{review&&!compare?'稍后复习':'继续故事'}}<ChevronRight/></button>
  </div>
 </div>
</template>
<style scoped>
.practice,.pad,.controls{display:flex;align-items:center;justify-content:center;gap:2vmin}
.practice{background:#fff9eafa;border-radius:26px;padding:2.2vmin;box-shadow:0 7px 0 #16373d33;gap:3vmin}
.controls{flex-direction:column;font-size:clamp(15px,2.6vmin,26px);min-width:9em}
.field,.sample{width:min(46vw,58vh);aspect-ratio:1;background:#fffdf5;border:3px solid #de8c75;border-radius:9px;touch-action:none;overflow:hidden}
.sample{width:min(18vw,26vh)}
.pad:has(.sample) .field{width:min(34vw,50vh)}
.trail{stroke-dasharray:1;animation:draw 2.5s infinite}
@keyframes draw{0%,12%{stroke-dashoffset:1}86%,100%{stroke-dashoffset:0}}
@media(orientation:portrait){.practice{flex-direction:column;max-width:96vw}.field{width:min(72vw,42vh)}.pad:has(.sample) .field{width:50vw}.sample{width:30vw}.controls{flex-flow:row wrap;gap:6px}.controls strong{width:100%;text-align:center}}
</style>
