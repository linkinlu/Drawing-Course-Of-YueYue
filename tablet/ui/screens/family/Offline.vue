<script setup lang="ts">
import {computed,onMounted,onUnmounted,ref,shallowRef} from 'vue'
import {ArrowLeft,Download} from 'lucide-vue-next'
import {chapters} from '../../../../content/lessons/voyage.ts'

defineEmits<{back:[]}>()
type Manifest={common:string[];groups:string[][];all:string[]}
const manifest=shallowRef<Manifest>()
const cached=shallowRef(new Set<string>())
const selected=ref(0),saving=ref(false),count=ref(0)
const message=ref('正在检查离线课程…')
let controller:AbortController|undefined
let stopped=false
const urls=computed(()=>{
 const m=manifest.value
 return !m?[]:selected.value===-1?m.all:[...new Set([...m.common,...m.groups[selected.value]])]
})
const complete=computed(()=>urls.value.length>0&&urls.value.every(u=>cached.value.has(u)))
const available=computed(()=>manifest.value?.groups.map(g=>g.every(u=>cached.value.has(u))&&manifest.value!.common.every(u=>cached.value.has(u)))||[])
async function check(){
 const scope=new URL('./',location.href).href
 const names=await caches.keys()
 const assets=names.filter(k=>k==='duoduo-assets:'+scope||k.startsWith('duoduo-shell:'+scope+'@'))
 const all=await Promise.all(assets.map(async name=>(await caches.open(name)).keys()))
 cached.value=new Set(all.flat().map(r=>r.url.slice(scope.length)))
}
async function refresh(){
 if(!window.isSecureContext||!('serviceWorker' in navigator)||!('caches' in window)){
  message.value='这个地址或浏览器不支持离线课程。请用 HTTPS 打开课堂，或使用单文件离线版。'
  return
 }
 if(!navigator.serviceWorker.controller){
  message.value='正在准备离线功能。如果一直没有完成，请联网刷新课堂后重试。'
  return
 }
 try{
  const url=document.querySelector<HTMLMetaElement>('meta[name="duoduo-offline"]')!.content
  const res=await fetch(url)
  if(!res.ok)throw Error()
  const m=await res.json() as Manifest
  await check()
  manifest.value=m
  message.value=''
 }catch{message.value='暂时无法检查离线课程，请检查存储空间并联网刷新。'}
}
async function save(){
 if(saving.value)return
 const task=controller=new AbortController()
 stopped=false;saving.value=true;message.value=''
 const queue=urls.value.filter(u=>!cached.value.has(u))
 count.value=urls.value.length-queue.length
 let failed=false
 async function worker(){
  while(queue.length&&!task.signal.aborted){
   const url=queue.shift()!
   const timeout=setTimeout(()=>task.abort(),30000)
   try{
    // The controlling service worker stores full responses, including MP3s.
    const res=await fetch(url,{signal:task.signal})
    if(!res.ok||res.redirected)throw Error()
    await res.arrayBuffer()
    count.value++
   }catch{failed=true;task.abort()}finally{clearTimeout(timeout)}
  }
 }
 try{
  await Promise.all(Array.from({length:4},worker))
  await check()
  if(!complete.value)message.value=stopped?'已暂停，已保存的部分会保留。':
   failed?'下载中断，请检查网络后继续。':'没有全部存好，请检查浏览器剩余空间。'
 }catch{message.value='无法确认是否存好，请检查浏览器存储。'}
 finally{saving.value=false;controller=undefined}
}
function stop(){stopped=true;controller?.abort()}
onMounted(()=>{
 navigator.serviceWorker?.addEventListener('controllerchange',refresh)
 void refresh()
})
onUnmounted(()=>{
 stop()
 navigator.serviceWorker?.removeEventListener('controllerchange',refresh)
})
</script>
<template>
 <section role="dialog" aria-labelledby="offline-heading">
  <h2 id="offline-heading">离线课程</h2>
  <p>连上 Wi-Fi，提前存好故事、示范和配音。断网时用同一个浏览器打开原来的课堂网址。</p>
  <template v-if="manifest">
   <select v-model="selected" aria-label="选择离线章节" :disabled="saving" @change="message=''">
    <option v-for="(title,i) of chapters" :key="i" :value="i">第 {{i+1}} 章 · {{title}}{{available[i]?' ✓':''}}</option>
    <option :value="-1">全部 60 节课和看图学画</option>
   </select>
   <template v-if="saving">
    <progress :max="urls.length" :value="count"></progress>
    <p role="status">正在保存 {{count}} / {{urls.length}}</p>
    <button @click="stop">暂停下载</button>
   </template>
   <p v-else-if="complete" role="status">{{selected===-1?'全部课程':'本章 3 节课'}}已保存，可以离线使用。</p>
   <button v-else class="primary" @click="save"><Download/>{{selected===-1?'保存全部课程':'保存本章 3 节课'}}</button>
   <p>清理浏览器数据或设备空间不足时，离线内容可能被清除。作品和照片请另行备份。</p>
  </template>
  <p role="status" v-if="message">{{message}}</p>
  <button @click="stop();$emit('back')"><ArrowLeft/>返回家长工具</button>
 </section>
</template>
<style scoped>
select,progress{width:100%;margin:10px 0;accent-color:#098879}
select{background:white;font:inherit;color:inherit;border:2px solid #8ad8c2;border-radius:14px;padding:12px}
[role=status]{font-weight:700;color:#106462}
</style>
