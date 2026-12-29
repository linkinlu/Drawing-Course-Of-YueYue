<script setup lang="ts">
import {ref} from 'vue'
import type {Art} from '../../domain/session/model.ts'
import Board from './Board.vue'
import BaseArt from './BaseArt.vue'
defineProps<{art?:Art;base?:number;small?:boolean}>()
const board=ref<InstanceType<typeof Board>>()
async function png(){
 const canvas=await board.value!.picture()
 return new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('PNG')),'image/png'))
}
defineExpose({png})
</script>
<template>
 <div class="picture">
  <img v-if="art?.photo" :src="art.photo" :alt="art.title"/>
  <Board ref="board" v-else-if="art" :miniature="small" :ops="art.ops" :cursor="art.cursor" color="" locked :guide="false" :help="false" :erase="false" :demo="false" :progress="0" show-ink><template #base><BaseArt :base="art.base"/></template></Board>
  <BaseArt v-else :base="base||0"/>
 </div>
</template>
<style scoped>
.picture{display:flex;justify-content:center;align-items:center;background:#fffdf6;width:100%;height:100%;overflow:hidden;border-radius:inherit}
.picture>svg,.picture>img{width:100%;height:100%;object-fit:contain;max-height:none}
</style>
