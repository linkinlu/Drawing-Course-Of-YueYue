<script setup lang="ts">
import {completed} from '../../../domain/session/model.ts'
import {ref,shallowRef,onUnmounted,h,render,nextTick} from 'vue'
import {Download,Upload,X,Check,BookHeart,ArrowLeft,TabletSmartphone} from 'lucide-vue-next'
import {archive,inspectArchive,empty} from '../../../application/transfer/archive.ts'
import {decodePhoto,download} from '../../../adapters/preview/media.ts'
import type {useLibrary} from '../../../application/creation/library.ts'
import BaseArt from '../../components/BaseArt.vue'
import About from './About.vue'
import Offline from './Offline.vue'
const web=import.meta.env.MODE==='web'
const offline=ref(false)
const props=defineProps<{lib:ReturnType<typeof useLibrary>;transfer?:boolean}>()
const emit=defineEmits<{close:[]}>()
const {book,blocking,transact,dirty,flush}=props.lib
const input=ref<HTMLInputElement>(),note=ref(''),working=ref(false)
const plan=shallowRef<ReturnType<typeof inspectArchive>>()
const about=ref(false),aboutButton=ref<HTMLButtonElement>()
const moving=ref(props.transfer),moveButton=ref<HTMLButtonElement>()
async function backToFamily(){
 const target=moving.value?moveButton:aboutButton
 about.value=moving.value=false
 plan.value=source=undefined
 note.value=''
 await nextTick()
 target.value?.focus()
}
let epoch=0,revision=0,source:File|undefined
onUnmounted(()=>epoch++)
// Backup contains static SVGs for portability. Never render markup from an imported file.
function bases(){
 return [1,2,3].map(base=>{
  const box=document.createElement('div')
  render(h(BaseArt,{base}),box)
  const data=box.innerHTML;render(null,box);return data
 })
}
function exportFile(){
 try{
  const raw=archive(book.value,bases())
  download('朵朵画室-'+Date.now()+'.json',raw)
  note.value='请在下载列表里找到「朵朵画室」文件，传到新设备上。'
 }catch(e){note.value=e instanceof Error?e.message:'无法导出'}
}
async function inspect(e:Event){
 const el=e.target as HTMLInputElement
 source=el.files?.[0];el.value='';plan.value=undefined
 if(!source)return
 const token=++epoch
 working.value=true;note.value='正在检查文件…'
 try{
  if(source.size>96000000)throw Error('文件超过 96 MB')
  if(!await flush())throw Error('请先处理未保存的画稿')
  revision=book.value.seq
  const candidate=inspectArchive(await source.text(),bases())
  if(book.value.imported===candidate.key){note.value='这份备份已经恢复过，保留现有数据。';return}
  if(!empty(book.value))throw Error('这里已有作品或学习记录。请在新设备的空画室里恢复。')
  const space=await navigator.storage?.estimate?.()
  if(space?.quota&&space.quota-(space.usage||0)<source.size*1.5)throw Error('剩余存储空间不足')
  for(const art of candidate.book.works)if(art.photo)await decodePhoto(art.photo)
  for(const p of candidate.book.pictures||[])await decodePhoto(p.image)
  if(token===epoch){plan.value=candidate;note.value='请核对后确认恢复。'}
 }catch(e){note.value=e instanceof Error&&/[\u4e00-\u9fff]/.test(e.message)?e.message:'文件损坏或不兼容，原画室未改变。'}
 finally{working.value=false}
}
async function restore(){
 const p=plan.value
 if(!p||working.value||!source)return
 working.value=true
 try{
  if(inspectArchive(await source.text(),bases()).key!==p.key||!empty(book.value)||dirty()||book.value.seq!==revision)throw Error()
  const ok=await transact(b=>{Object.assign(b,p.book,{imported:p.key,seq:Math.max(b.seq,p.book.seq+1)})})
  note.value=ok?'恢复完成，回首页看看吧。':'本次未恢复，原画室未改变。'
 }catch{note.value='文件或目标画室有变化，请重新检查。'}
 finally{plan.value=undefined;working.value=false}
}
</script>
<template>
 <div class="shade">
 <Offline v-if="offline" @back="offline=false"/>
 <About v-else-if="about" @back="backToFamily" @close="emit('close')"/>
 <section v-else role="dialog" aria-labelledby="family-title">
  <button class="dismiss" :disabled="working||blocking" aria-label="关闭" @click="emit('close')"><X/></button>
  <template v-if="!moving">
   <h2 id="family-title">家长工具</h2>
   <p v-if="book.works.length||book.sessions.length">{{book.works.length}} 件作品和草稿 · 完成 {{book.sessions.filter(completed).length}} 次课程</p>
   <button v-if="web" class="primary" :disabled="blocking" @click="offline=true"><Download/>离线课程</button>
   <button ref="aboutButton" :disabled="blocking" @click="about=true"><BookHeart/>关于朵朵美术</button>
   <p class="local">作品和进度只保存在这个浏览器里。<button ref="moveButton" :disabled="blocking" @click="moving=true"><TabletSmartphone/>换设备</button></p>
  </template>
  <template v-else>
  <h2 id="family-title">换设备</h2>
  <template v-if="!plan">
   <template v-if="!empty(book)">
    <p>把作品和进度存成一个文件，传到新设备。再去新设备的「家长工具」里点「换设备」就能恢复。</p>
    <button class="primary" :disabled="working" @click="exportFile"><Download/>保存备份</button>
   </template>
   <template v-else>
    <p>选取从原设备保存的「朵朵画室」文件，找回作品和进度。</p>
    <button class="primary" :disabled="working" @click="input?.click()"><Upload/>从备份恢复</button>
   </template>
  </template>
  <input hidden type="file" accept=".json,application/json" ref="input" @change="inspect"/>
  <p role="status">{{note}}</p>
  <template v-if="plan">
   <p>{{new Date(plan.time).toLocaleString()}} · {{plan.book.works.length}} 件作品与草稿 · {{plan.book.sessions.length}} 次学习记录 · {{plan.book.pictures?.length||0}} 张参考图</p>
   <button class="primary" :disabled="working" @click="restore"><Check/>确认恢复</button>
  </template>
  <button :disabled="working" @click="backToFamily"><ArrowLeft/>返回家长工具</button>
  </template>
 </section></div>
</template>
<style scoped>
.local{margin:12px 0 0;display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:4px}
.local button{width:auto;padding:6px;margin:0;min-height:44px;background:transparent;font-size:15px;color:#096c66}
.local svg{width:18px;height:18px}
</style>
