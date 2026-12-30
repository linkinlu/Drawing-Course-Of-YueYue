<script setup lang="ts">
import {Tablet,NotebookPen} from 'lucide-vue-next'
import type {Mode} from '../../../content/lessons/catalog.ts'
const props=defineProps<{mode:Mode;disabled?:boolean}>()
const emit=defineEmits<{select:[Mode]}>()
function select(mode:Mode){
 if(mode!==props.mode&&!props.disabled)emit('select',mode)
}
</script>
<template>
 <div class="mode-picker" role="group" aria-label="上课画法">
  <button :disabled="disabled" :aria-pressed="mode==='tablet'" aria-label="平板画" @click="select('tablet')"><Tablet/><span>平板画</span></button>
  <button :disabled="disabled" :aria-pressed="mode==='paper'" aria-label="纸上画" @click="select('paper')"><NotebookPen/><span>纸上画</span></button>
 </div>
</template>
<style scoped>
.mode-picker{display:inline-flex;align-items:center;padding:4px;gap:3px;background:#fff9ec;border-radius:99px;box-shadow:0 4px #21687b36,0 2px 10px #21687b1c;color:#355168;flex:none;white-space:nowrap}
.mode-picker button{min-width:44px;min-height:44px;border-radius:99px;font-size:clamp(15px,1.4vw,23px);padding:0 .84em;font-weight:850;gap:.32em}
.mode-picker button[aria-pressed=true]{background:#147971;color:white;box-shadow:inset 0 -3px #153d5029}
.mode-picker button:last-child[aria-pressed=true]{color:#4c361b;background:#ffda70}
.mode-picker svg{stroke-width:2.2}
@media(max-width:960px),(max-height:550px){
 .mode-picker button{font-size:14px;padding:0 .52em}
 .mode-picker.compact button{padding:0;flex-direction:column;gap:0;font-size:11px}
 .mode-picker.compact svg{width:19px;height:19px}
}
@media(max-width:500px){.mode-picker:not(.compact) button{flex-direction:column;gap:0;font-size:12px}}
</style>
