<script setup lang="ts">
import {computed,ref,watch,onMounted,onBeforeUnmount} from 'vue'
import {drawMark,drawInk,composite,enclosed} from '../../domain/drawing/render.ts'
import type {Brush} from '../../domain/drawing/paper.ts'
import Kitten from './Kitten.vue'
import {gap,inside,initial,inverse,middle,zoom,type Point,type Stroke} from '../../domain/drawing/paper.ts'
import {step} from '../../../content/lessons/L01/step.ts'
const props=defineProps<{ops:Stroke[];cursor:number;color:string;erase:boolean;locked:boolean;guide:boolean;demo:boolean;progress:number;showInk:boolean;help:boolean;size?:number;miniature?:boolean;brush?:Brush;fill?:boolean}>()
const emit=defineEmits<{commit:[Stroke];tip:[string];busy:[boolean];input:[string,number];scaled:[number]}>()
const layer=ref<HTMLCanvasElement>(), area=ref<HTMLElement>()
const view=ref(initial())
const transform=computed(()=> 'translate('+view.value.x/10+'%,'+view.value.y/7.5+'%) scale('+view.value.k+')')
const [from,to]=step.path, a=step.anchors
const x=computed(()=>from.x+(to.x-from.x)*Math.min(1,Math.max(0,(props.progress-a.move)/(a.stop-a.move))))
const dy=computed(()=>-Math.max(0,a.down-props.progress)*550-Math.max(0,props.progress-a.up)*300)
let draft:Stroke|undefined, left=false, gesture=false, owner=-1, pen=false
let pinch:{view:ReturnType<typeof initial>;mid:Point;dist:number}|undefined
const fingers=new Map<number,Point>()
let frame=0
let cache:HTMLCanvasElement|undefined
let filling=false,version=0
function paint(){
 frame=0
 const canvas=layer.value
 if(!canvas)return
 const ctx=canvas.getContext('2d')!
 ctx.clearRect(0,0,canvas.width,canvas.height)
 if(draft&&draft.kind!=='fill'){
   if(!cache){
     cache=document.createElement('canvas')
     cache.width=canvas.width;cache.height=canvas.height
     drawInk(cache,props.ops,props.cursor)
   }
   ctx.drawImage(cache,0,0)
   ctx.save();ctx.scale(canvas.width/1000,canvas.height/750)
   drawMark(ctx,draft);ctx.restore()
 }else{
   cache=undefined
   drawInk(canvas,props.ops,props.cursor)
 }
}
async function picture(width=2000){
 if(frame)cancelAnimationFrame(frame)
 paint()
 const svg=area.value?.querySelector<SVGSVGElement>('.sheet > svg:first-child')||undefined
 return composite(svg,layer.value!,width)
}
async function bucket(op:Stroke){
 const ticket=++version
 filling=true;emit('busy',true)
 try{
   const canvas=await picture(1000)
   if(ticket!==version||props.locked)return
   const runs=enclosed(canvas,op.segments[0][0],op.color)
   if(typeof runs==='string')emit('tip',runs)
   else emit('commit',{...op,runs})
 }catch{if(ticket===version)emit('tip','UV7')}
 finally{if(ticket===version){filling=false;emit('busy',false)}}
}
function update(){if(!frame)frame=requestAnimationFrame(paint)}
function reset(){view.value=initial();emit('scaled',1)}
function cancel(){
  version++;filling=false;cache=undefined;draft=undefined;pinch=undefined;gesture=pen=false;owner=-1;fingers.clear();emit('busy',false);update()
}
defineExpose({reset,cancel,hasInk,picture})
watch(()=>[props.cursor,props.ops],()=>{cache=undefined;update()})
watch(()=>props.locked,locked=>{if(locked)cancel()})
let sheetWidth=0
function fit(){
  if(!area.value)return
  const frame=area.value.parentElement!
  const css=getComputedStyle(frame)
  const w=Math.min(parseFloat(css.width)-parseFloat(css.borderLeftWidth)-parseFloat(css.borderRightWidth),(parseFloat(css.height)-parseFloat(css.borderTopWidth)-parseFloat(css.borderBottomWidth))*4/3)
  if(fingers.size&&Math.abs(w-sheetWidth)>.1)cancel()
  sheetWidth=w
  area.value.style.width=w+'px'
  area.value.style.height=(w*.75)+'px'
}
const resize=new ResizeObserver(fit)
onMounted(()=>{fit();resize.observe(area.value!.parentElement!);update()})
onBeforeUnmount(()=>{version++;resize.disconnect();cancelAnimationFrame(frame)})
function local(e:PointerEvent){
  const r=area.value!.getBoundingClientRect()
  return {x:(e.clientX-r.left)*1000/r.width,y:(e.clientY-r.top)*750/r.height}
}
function down(e:PointerEvent){
  if (props.locked||filling||e.button!==0||pen||gesture||fingers.size>=2)return
  if(e.pointerType==='pen'&&fingers.size)cancel()
  // The first tap can precede ResizeObserver when leaving a split view.
  if(!fingers.size)fit()
  const p=local(e)
  area.value!.setPointerCapture(e.pointerId)
  emit('input',e.pointerType,e.pressure)
  fingers.set(e.pointerId,p);emit('busy',true)
  if(fingers.size===2){
    const [u,v]=Array.from(fingers.values())
    pinch={view:view.value,mid:middle(u,v),dist:Math.max(1,gap(u,v))}
    gesture=true;draft=undefined;update();return
  }
  owner=e.pointerId;pen=e.pointerType==='pen';left=false
  const pos=inverse(p,view.value)
  if(!inside(pos))return
  draft={kind:props.erase?'erase':props.fill?'fill':'draw',brush:props.erase||props.fill?undefined:props.brush,color:props.color,width:props.erase?42:(props.size??11),segments:[[pos]]}
  update()
}
function move(e:PointerEvent){
  if(!fingers.has(e.pointerId))return
  const raw=local(e)
  fingers.set(e.pointerId,raw)
  if(pinch&&fingers.size===2){
    const [u,v]=Array.from(fingers.values())
    view.value=zoom(pinch.view,pinch.mid,middle(u,v),gap(u,v)/pinch.dist)
    emit('scaled',view.value.k);return
  }
  if(!draft||draft.kind==='fill'||e.pointerId!==owner||gesture)return
  const pt=inverse(raw,view.value)
  if(!inside(pt)){left=true;return}
  const seg=draft.segments[draft.segments.length-1]
  if(left){draft.segments.push([pt]);left=false}
  else if(gap(pt,seg[seg.length-1])>0.45)seg.push(pt)
  update()
}
function hasInk(){
  if(frame)cancelAnimationFrame(frame)
  paint()
  const c=layer.value!, pixels=c.getContext('2d')!.getImageData(0,0,c.width,c.height)
  return new Uint32Array(pixels.data.buffer).some(v=>v!==0)
}
function up(e:PointerEvent){
  if(!fingers.has(e.pointerId))return
  if(!gesture&&draft&&owner===e.pointerId){
    if(draft.kind==='fill'){
      const op=draft,here=inverse(local(e),view.value)
      cancel()
      if(inside(here)&&gap(here,op.segments[0][0])*view.value.k<28)void bucket(op)
      return
    }
    move(e);emit('commit',draft)
  }
  fingers.delete(e.pointerId);pinch=undefined
  if(!fingers.size)cancel()
}
</script>
<template>
 <div class="paper" ref="area" :class="{locked}" @pointerdown.prevent="down" @pointermove.prevent="move" @pointerup.prevent="up" @pointercancel="cancel" @lostpointercapture="fingers.has($event.pointerId)&&cancel()" @contextmenu.prevent>
  <div class="sheet" :style="{transform}">
   <slot name="base"><Kitten/></slot>
   <canvas ref="layer" v-show="showInk"  :width="miniature?400:2000" :height="miniature?300:1500" aria-label="画纸"></canvas>
   <slot name="guide"/>
   <svg v-show="guide||demo" class="overlay" viewBox="0 0 1000 750">
    <g :opacity="cursor && !demo && !help ? .35 : 1">
     <path v-if="help" d="M686 374H842" stroke="#6ee0c3" stroke-width="58" stroke-linecap="round" opacity=".34"/>
     <path d="M686 374H842" stroke="#19aca6" stroke-width="8" stroke-linecap="round" stroke-dasharray="9 15"/>
     <circle cx="842" cy="374" r="12" stroke="#15a6a3" stroke-width="6" fill="none"/>
     <circle cx="686" cy="374" r="17" fill="#0cb1ab" stroke="#fff" stroke-width="5"/>
    </g>
    <g v-if="demo">
      <path :d="'M686 374H'+x" stroke="#343349" stroke-width="11" stroke-linecap="round"/>
      <g :transform="'translate('+x+','+dy+') rotate(-52 0 374)'" stroke="#54352c" stroke-width="5" stroke-linejoin="round">
        <path d="M0 374L42 355H149Q169 355 169 374T149 393H42Z" fill="#ffd79d"/>
        <path d="M42 355H138V393H42L49 374Z" fill="#ff7655"/>
        <path d="M54 365H130" stroke="#ffc38c"/>
        <path d="M0 374L17 366V382Z" fill="#303545"/>
        <path d="M128 355H143V393H128Z" fill="#f8f6dc"/>
      </g>
    </g>
   </svg>
  </div>
 </div>
</template>
<style scoped>
.paper{position:relative;overflow:hidden;touch-action:none;aspect-ratio:4/3;max-width:100%;max-height:100%;height:100%;cursor:crosshair}
.locked{cursor:default}
.sheet,.sheet>*{position:absolute;width:100%;height:100%;inset:0;pointer-events:none;transform-origin:0 0}
</style>
