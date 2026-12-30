<script setup lang="ts">
import {computed,onUnmounted,ref,shallowRef} from 'vue'
import {Camera,ImagePlus,RotateCw,RotateCcw,Scan,Undo2,WandSparkles,X,Pencil} from 'lucide-vue-next'
import {previewPhoto,decodePhoto} from '../../../adapters/preview/media.ts'
import {vectorize,type TraceInput} from '../../../domain/practice/vectorize.ts'
import {locate,whole as full,type Region} from '../../../domain/practice/focus.ts'
import {validatePictures,type LocalPicture} from '../../../domain/practice/imported.ts'
import {uid} from '../../../domain/session/model.ts'
import type {Path} from '../../../../content/lessons/paths.ts'

const props=defineProps<{disabled:boolean;number:number}>()
const emit=defineEmits<{close:[];save:[LocalPicture]}>()
const picker=ref<HTMLInputElement>(),camera=ref<HTMLInputElement>()
const image=shallowRef<HTMLImageElement>(),title=ref(''),message=ref(''),busy=ref(false)
const style=ref<TraceInput['style']>('auto'),detail=ref(1)
const methods=['auto','ink','edge'] as const
const labels={auto:'自动',ink:'黑色线条',edge:'色块边缘'}
const ink=shallowRef<Path[]>([]),hidden=ref<number[]>([]),clipped=ref(false)
const visible=computed(()=>ink.value.filter((_,i)=>!hidden.value.includes(i)))
const crop=ref(full)
const regions=shallowRef<Region[]>([])
function boxStyle({x,y,w,h}:Region){
 return {left:x*100+'%',top:y*100+'%',width:w*100+'%',height:h*100+'%'}
}
let file:File|undefined,turn=0,version=0,timer=0
let anchor:{id:number;x:number;y:number}|undefined
const selecting=ref(false)
let reference=''
onUnmounted(()=>{version++;clearTimeout(timer)})

async function prepare(event:Event|number){
 if(typeof event!=='number'){
  const el=event.target as HTMLInputElement
  const next=el.files?.[0];el.value=''
  if(!next)return
  file=next;turn=0;title.value=''
 }else turn=(turn+event+4)%4
 if(!file)return
 const current=++version
 clearTimeout(timer)
 image.value=undefined;message.value='';busy.value=true;ink.value=[];crop.value=full
 try{
  const photo=await decodePhoto(await previewPhoto(file,turn))
  if(current!==version)return
  image.value=photo
  const scan=document.createElement('canvas')
  const scale=440/Math.max(photo.naturalWidth,photo.naturalHeight)
  scan.width=Math.max(1,Math.round(photo.naturalWidth*scale))
  scan.height=Math.max(1,Math.round(photo.naturalHeight*scale))
  const ctx=scan.getContext('2d')!
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(photo,0,0,scan.width,scan.height)
  regions.value=locate(ctx.getImageData(0,0,scan.width,scan.height))
  crop.value=regions.value[0]||full
  refresh()
 }catch{
  if(current===version){
   busy.value=false
   message.value='没有打开，试试 20 MB 以内的 JPG、PNG 或 WebP 图片。'
  }
 }
}
function point(e:PointerEvent){
 const bounds=(e.currentTarget as HTMLElement).getBoundingClientRect()
 const clamp=(v:number)=>Math.max(0,Math.min(1,v))
 return {id:e.pointerId,x:clamp((e.clientX-bounds.left)/bounds.width),y:clamp((e.clientY-bounds.top)/bounds.height)}
}
let before=full
function begin(e:PointerEvent){
 if(anchor||props.disabled||e.button!==0)return
 const area=e.currentTarget as HTMLElement
 area.setPointerCapture(e.pointerId)
 anchor=point(e);before=crop.value;selecting.value=true
}
function drag(e:PointerEvent){
 if(anchor?.id!==e.pointerId)return
 const {x,y}=point(e)
 crop.value={x:Math.min(anchor.x,x),y:Math.min(anchor.y,y),w:Math.abs(anchor.x-x),h:Math.abs(anchor.y-y)}
}
function end(e:PointerEvent){
 if(anchor?.id!==e.pointerId)return
 selecting.value=false
 const {x,y}=anchor
 if(e.type==='pointerup')drag(e)
 anchor=undefined
 if(e.type!=='pointerup'){crop.value=before;return}
 if(crop.value.w<.035||crop.value.h<.035){
  crop.value=regions.value.find(p=>x>=p.x&&x<=p.x+p.w&&y>=p.y&&y<=p.y+p.h)||before
  if(crop.value===before)return
 }
 refresh()
}
function refresh(){
 const photo=image.value
 if(!photo)return
 clearTimeout(timer)
 busy.value=true;message.value='';hidden.value=[];ink.value=[];clipped.value=false
 // Only rasterise after a selection is finished, never on pointermove.
 timer=window.setTimeout(()=>{
  try{
   const {x,y,w,h}=crop.value
   const sw=w*photo.naturalWidth,sh=h*photo.naturalHeight
   const scale=Math.min(736/sw,536/sh)
   const width=2*Math.round(sw*scale/2),height=2*Math.round(sh*scale/2)
   if(Math.min(sw,sh,width,height)<12){
    message.value='框得太窄啦，再选大一点吧。';return
   }
   const canvas=document.createElement('canvas')
   canvas.width=800;canvas.height=600
   const ctx=canvas.getContext('2d')!
   ctx.imageSmoothingQuality='high'
   ctx.fillStyle='#fff';ctx.fillRect(0,0,800,600)
   const left=400-width/2,top=300-height/2
   ctx.drawImage(photo,x*photo.naturalWidth,y*photo.naturalHeight,sw,sh,left,top,width,height)
   reference=canvas.toDataURL('image/jpeg',.86)
   const {strokes,clipped:limited}=vectorize({data:ctx.getImageData(left,top,width,height).data,width,height,detail:detail.value,style:style.value})
   ink.value=strokes;clipped.value=limited
   if(!strokes.length)message.value='没找到清楚的线条。换一种取线方式，或框近一点试试。'
  }catch{message.value='这张图没有处理好，换张图片试试。'}
  finally{busy.value=false}
 },40)
}
function save(){
 if(!visible.value.length||busy.value||selecting.value||props.disabled)return
 const item={id:'local-'+uid(),title:title.value.trim()||'我的图画 '+props.number,image:reference,paths:visible.value,grouped:true}
 try{validatePictures([item])}catch{message.value='这张图太复杂了，试试只框一个小区域。';return}
 emit('save',item)
}
</script>

<template>
 <div class="shade" @click.self="!disabled&&emit('close')" @keydown.esc="!disabled&&emit('close')">
  <section role="dialog" aria-modal="true" aria-labelledby="magic-title" :class="{editor:!!image}">
   <button class="dismiss" aria-label="关闭" :disabled="disabled" @click="emit('close')"><X/></button>
   <h2 id="magic-title"><WandSparkles/> 魔法变线稿</h2>
   <input ref="picker" type="file" hidden accept="image/jpeg,image/png,image/webp" @change="prepare"/>
   <input ref="camera" type="file" hidden capture="environment" accept="image/*" @change="prepare"/>
   <template v-if="!image">
    <p>选一张轮廓清楚的卡通图，一笔一笔跟着画。</p>
    <div class="pairs">
     <button class="primary" :disabled="busy" @click="picker?.click()"><ImagePlus/>选择图片</button>
     <button :disabled="busy" @click="camera?.click()"><Camera/>拍照</button>
    </div>
    <p role="status">{{busy?'正在打开图片…':message||'图片只在本机处理，不会上传。'}}</p>
   </template>
   <template v-else>
    <div class="panels">
     <div>
      <div class="caption">{{regions.length>1?'点一下喜欢的图案，也可以拖框':regions.length?'已自动框选，拖一拖可以重选':'在原图上拖个框，只画喜欢的部分'}}</div>
      <div class="mat">
       <div class="source" @pointerdown="begin" @pointermove="drag" @pointerup="end" @pointercancel="end" @lostpointercapture="end">
        <img :src="image.src" alt="待框选的图片" draggable="false"/>
        <span :style="boxStyle(crop)"></span>
        <i v-for="(box,i) of regions" :key="i" :style="boxStyle(box)"></i>
       </div>
      </div>
      <div class="row">
       <button @click="picker?.click()"><ImagePlus/>换图</button>
       <button aria-label="向左转" @click="prepare(-1)"><RotateCcw/></button>
       <button aria-label="向右转" @click="prepare(1)"><RotateCw/></button>
       <button @click="crop=full;refresh()"><Scan/>整张图</button>
      </div>
     </div>
     <div>
      <div class="caption" role="status">{{busy?'正在找线条…':visible.length+' 笔 · 点掉多余的线'}}<span v-if="clipped">（已简化）</span></div>
      <div class="mat preview">
       <p v-if="message">{{message}}</p>
       <svg v-else viewBox="0 0 1000 750" aria-label="临摹线稿预览" fill="none" stroke-linecap="round" stroke-linejoin="round">
        <template v-for="(path,i) in ink" :key="i">
         <g v-if="!hidden.includes(i)" class="stroke" @click="hidden.push(i)">
          <polyline :points="path.join(' ')" stroke="transparent" stroke-width="36"/>
          <polyline :points="path.join(' ')" stroke="currentColor" stroke-width="6"/>
         </g>
        </template>
       </svg>
      </div>
      <div class="row">
       <button v-for="(name,i) in ['简洁','标准','细致']" :key="name" :aria-pressed="detail===i" @click="detail=i;refresh()">{{name}}</button>
       <button aria-label="恢复上一笔" :disabled="!hidden.length" @click="hidden.pop()"><Undo2/></button>
      </div>
     </div>
    </div>
    <div class="row options">
     <button v-for="method in methods" :key="method" :aria-pressed="style===method" @click="style=method;refresh()">{{labels[method]}}</button>
    </div>
    <div class="row finish">
     <input v-model="title" aria-label="图画名称" :placeholder="'我的图画 '+number" maxlength="12"/>
     <button class="primary" :disabled="disabled||busy||selecting||!visible.length" @click="save"><Pencil/>存好，开始画</button>
    </div>
    <p>只保存选区和线稿到本机图库。重新框选或调整取线会恢复手动去掉的线。</p>
   </template>
  </section>
 </div>
</template>

<style scoped>
h2,.row,.mat{display:flex;align-items:center;justify-content:center;gap:.5em}
h2{color:#116969;font-size:clamp(19px,3vh,28px)}
.editor{width:min(95vw,1060px);padding:2.4vh 2.3vw 1vh;max-height:96dvh}
.panels{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1.6vw}
.caption{font-size:clamp(13px,1.45vw,18px);margin-bottom:.55em}
.mat{background:#ebf6f3;border-radius:18px;overflow:hidden;height:min(40vh,32vw,360px);border:2px solid #b9e1db}
.source{position:relative;overflow:hidden;cursor:crosshair;touch-action:none;max-width:100%}
.source img{pointer-events:none;display:block;max-width:100%;max-height:calc(min(40vh,32vw,360px) - 4px);border-radius:0}
.source span{position:absolute;pointer-events:none;box-shadow:0 0 0 100vw #143c55a8,inset 0 0 0 3px #13c4a3;outline:2px solid white;outline-offset:-5px}
.source i{position:absolute;pointer-events:none;border:1px dashed #ffffffe0;border-radius:5px}
.preview{background:white}.preview svg{height:100%;width:100%}.stroke{cursor:pointer;color:#293748}
@media(hover:hover){.stroke:hover{color:#e76858}}
.row{gap:.4em;margin-top:.75em}
.row button{margin:0;padding:.48em .62em;width:auto;flex:1;min-height:42px;font-size:clamp(13px,1.5vw,18px);white-space:nowrap}
.row button[aria-pressed=true]{background:#13786f;color:white}
.options,.finish{max-width:540px;margin-inline:auto}
.finish input{min-width:0;width:45%;border:2px solid #99d9d2;border-radius:14px;padding:.65em;color:#19425a;font:inherit;user-select:text}
.finish button{min-height:48px}
.editor p{font-size:13px;padding:0 .5em}
@media(max-width:620px){.panels{grid-template-columns:1fr}.mat{height:26vh}.source img{max-height:calc(26vh - 4px)}.row{margin-top:.5em}.editor{padding:16px 12px}}
</style>
