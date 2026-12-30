<script setup lang="ts">
import {dialogue} from '../../../content/common/dialogue.ts'
import {ref,onUnmounted} from 'vue'
import {Camera,Images,RotateCw,Check,X} from 'lucide-vue-next'
import {previewPhoto} from '../../adapters/preview/media.ts'
import {useReader} from '../../runtime/playback/reader.ts'
const props=defineProps<{disabled:boolean;playing:boolean;save:(photo:string)=>Promise<boolean>}>()
const emit=defineEmits<{pause:[];resume:[]}>()
const voice=useReader()
const panel=ref<HTMLDialogElement>(),saved=ref(false)
let wasPlaying=false,notice=0
const camera=ref<HTMLInputElement>(),picker=ref<HTMLInputElement>(),url=ref(''),error=ref(''),pending=ref(false)
let last=0,file:File|undefined,turn=0
function clear(){last++;file=undefined;url.value='';error.value='';pending.value=false;voice.silence()}
function open(){
 wasPlaying=props.playing
 emit('pause')
 panel.value?.showModal()
}
function close(){
 if(props.disabled)return
 panel.value?.close()
 clear()
 if(wasPlaying)emit('resume')
 wasPlaying=false
}
async function collect(){
 if(props.disabled||pending.value||!url.value)return
 pending.value=true
 const ok=await props.save(url.value)
 pending.value=false
 if(!ok){error.value=dialogue.G18.text;return}
 saved.value=true
 clearTimeout(notice)
 notice=window.setTimeout(()=>saved.value=false,2600)
 close()
}
async function prepare(e?:Event){
 if(e){
  const input=e.target as HTMLInputElement
  if(!input.files?.[0])return
  file=input.files[0];input.value='';turn=0;url.value=''
 }else turn++
 if(!file)return
 const n=++last
 error.value='';pending.value=true
 try{
  const src=await previewPhoto(file,turn)
  if(n===last){url.value=src;voice.say(dialogue.G10.text)}
 }catch{if(n===last){error.value=dialogue.GT34.text;voice.say(error.value)}}
 finally{if(n===last)pending.value=false}
}
onUnmounted(()=>{clearTimeout(notice);clear()})
</script>
<template>
 <button class="round collect" aria-label="拍照收藏" :disabled="disabled" @click="open">
  <Check v-if="saved"/><Camera v-else/><span aria-live="polite">{{saved?'已收藏':'拍照收藏'}}</span>
 </button>
 <dialog ref="panel" aria-label="收藏纸上的画" @cancel.self.prevent="close" @click.self="close">
 <section>
 <button class="dismiss" aria-label="关闭" :disabled="disabled" @click="close"><X/></button>
 <h2>收藏纸上的画</h2>
 <p role="status" v-if="error||pending">{{error||(disabled?'正在收藏…':'正在打开…')}}</p>
 <template v-if="url"><img :src="url" alt="照片预览"/>
  <button class="primary" :disabled="disabled||pending" @click="collect"><Check/>收藏</button>
  <div class="pairs"><button :disabled="disabled||pending" @click="prepare()"><RotateCw/>向右转</button><button :disabled="disabled" @click="clear">重选</button></div>
 </template>
 <div class="pairs" v-else><button :disabled="disabled||pending" @click="camera?.click()"><Camera/>拍照</button><button :disabled="disabled||pending" @click="picker?.click()"><Images/>选照片</button></div>
 <button :disabled="disabled" @click="close">返回画画</button>
 <input hidden ref="camera" type="file" accept="image/*" capture="environment" @change="prepare"/>
 <input hidden ref="picker" type="file" accept="image/*" @change="prepare"/>
 </section>
 </dialog>
</template>
<style scoped>
dialog{padding:0;border:0;overflow:visible;background:transparent;max-width:none;max-height:none;color:var(--navy);text-shadow:none}
dialog::backdrop{background:#0a415b66;backdrop-filter:blur(4px)}
.collect{width:auto;aspect-ratio:auto;min-height:44px;border-radius:40px;padding:0 .9em;white-space:nowrap;background:#fff4ce;color:#125a65;font-size:clamp(14px,1.5vw,20px)}
@media(max-width:850px){
 .collect{width:44px;padding:0;font-size:18px}
 .collect span{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
}
@media(max-width:550px){.collect{width:36px;min-height:36px;font-size:15px}}
</style>
