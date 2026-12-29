<script setup lang="ts">
import {dialogue} from '../../../content/common/dialogue.ts'
import {ref,onUnmounted} from 'vue'
import {Camera,Images,RotateCw,Check} from 'lucide-vue-next'
import {previewPhoto} from '../../adapters/preview/media.ts'
defineProps<{disabled:boolean}>()
const emit=defineEmits<{confirm:[string?];tip:[string]}>()
const camera=ref<HTMLInputElement>(),picker=ref<HTMLInputElement>(),url=ref(''),error=ref(''),pending=ref(false)
let last=0,file:File|undefined,turn=0
function clear(){last++;file=undefined;url.value='';error.value='';pending.value=false}
async function prepare(e?:Event){
 if(e){
  const input=e.target as HTMLInputElement
  file=input.files?.[0];input.value='';turn=0
 }else turn++
 if(!file)return
 const n=++last
 error.value='';pending.value=true
 try{
  const src=await previewPhoto(file,turn)
  if(n===last){url.value=src;emit('tip','G10')}
 }catch{if(n===last){error.value=dialogue.GT34.text;emit('tip','GT34')}}
 finally{if(n===last)pending.value=false}
}
onUnmounted(clear)
</script>
<template>
 <h2>收藏纸上的画</h2>
 <p v-if="error||pending">{{error||'正在打开…'}}</p>
 <template v-if="url"><img :src="url" alt="照片预览"/>
  <button class="primary" :disabled="disabled||pending" @click="emit('confirm',url)"><Check/>收藏</button>
  <div class="pairs"><button :disabled="disabled||pending" @click="prepare()"><RotateCw/>向右转</button><button :disabled="disabled" @click="clear">重选</button></div>
 </template>
 <div class="pairs" v-else><button :disabled="disabled" @click="camera?.click()"><Camera/>拍照</button><button :disabled="disabled" @click="picker?.click()"><Images/>选照片</button></div>
 <button :disabled="disabled" @click="emit('confirm')">先不拍</button>
 <input hidden ref="camera" type="file" accept="image/*" capture="environment" @change="prepare" @cancel="error='还可以选照片，或先不拍。'"/>
 <input hidden ref="picker" type="file" accept="image/*" @change="prepare" @cancel="error='还可以选照片，或先不拍。'"/>
</template>
