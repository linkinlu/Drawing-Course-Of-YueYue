<script setup lang="ts">
import {catalog} from '../../../../content/lessons/catalog.ts'
import {ref,shallowRef,onUnmounted,h,render} from 'vue'
import {Download,Upload,X,Check} from 'lucide-vue-next'
import {archive,inspectArchive,empty} from '../../../application/transfer/archive.ts'
import {decodePhoto,download} from '../../../adapters/preview/media.ts'
import type {useLibrary} from '../../../application/creation/library.ts'
import BaseArt from '../../components/BaseArt.vue'
const props=defineProps<{lib:ReturnType<typeof useLibrary>;sandbox:boolean}>()
const emit=defineEmits<{close:[]}>()
const {book,blocking,transact,dirty,flush}=props.lib
const input=ref<HTMLInputElement>(),note=ref(''),working=ref(false)
const plan=shallowRef<ReturnType<typeof inspectArchive>>()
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
  note.value='已请求下载，请在下载目录核对文件。'+(dirty()?'包含本窗口尚未落盘的修改。':'')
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
  if(!empty(book.value))throw Error('当前画室已有数据，不能覆盖。请使用空白恢复区。')
  const space=await navigator.storage?.estimate?.()
  if(space?.quota&&space.quota-(space.usage||0)<source.size*1.5)throw Error('剩余存储空间不足')
  for(const art of candidate.book.works)if(art.photo)await decodePhoto(art.photo)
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
 <div class="shade"><section role="dialog">
  <button class="dismiss" :disabled="working||blocking" aria-label="关闭" @click="emit('close')"><X/></button>
  <h2>{{sandbox?'独立恢复区':'家长工具'}}</h2>
  <p>局域网网页版 · {{catalog.length}} 节课 · 平板绘画<br/>本机有 {{book.works.filter(a=>a.kind!=='photo').length}} 件作品与草稿，{{book.sessions.filter(s=>s.finished).length}} 次完课</p>
  <p>数据只保存在当前浏览器。换网址或清理数据前，请把备份复制到电脑保管。文件包含画稿、学习记录和旧版收藏。</p>
  <button :disabled="working" @click="exportFile"><Download/>导出全部备份</button>
  <button :disabled="working" @click="input?.click()"><Upload/>检查备份文件</button>
  <input hidden type="file" accept=".json,application/json" ref="input" @change="inspect"/>
  <p role="status">{{note}}</p>
  <template v-if="plan">
   <p>{{new Date(plan.time).toLocaleString()}} · {{plan.book.works.length}} 件作品与草稿 · {{plan.book.sessions.length}} 次学习记录</p>
   <button class="primary" :disabled="working" @click="restore"><Check/>确认恢复</button>
  </template>
  <p v-else-if="!sandbox"><a href="#restore" target="_blank" rel="noopener">打开独立恢复区</a> · <a href="#m01" target="_blank" rel="noopener">打开旧版测试稿</a></p>
 </section></div>
</template>
