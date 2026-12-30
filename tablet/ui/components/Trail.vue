<script setup lang="ts">
import {computed} from 'vue'
import {cream,paths,type Path} from '../../../content/lessons/paths.ts'
import {pencil} from '../../domain/course/pencil.ts'
const props=defineProps<{tracks?:Path[];name?:string;under?:string[];fraction:number;playing:boolean;guide?:boolean;boost?:boolean;still?:boolean;faded?:boolean;focus?:string}>()
const strokes=computed(()=>props.tracks||paths[props.name||'']||[])
const colors=['#293748','#fd7559','#299f9e','#9953c2','#ff942d']
const frame=computed(()=>strokes.value.length?pencil(strokes.value,props.fraction):undefined)
const tip=computed(()=>frame.value?.tip)
const origin=computed(()=>strokes.value[0]?.[0])
const target=computed(()=>strokes.value[0]?.at(-1))
const pts=(v:number[][])=>v.map(x=>x.join(',')).join(' ')
</script>
<template>
<svg viewBox="0 0 1000 750" stroke-linejoin="round" stroke-linecap="round" fill="none">
 <template v-for="id in under" :key="id"><polyline v-for="(line,i) in paths[id]" :key="i" :points="pts(line)" stroke="#5b7081" stroke-width="9"/></template>
 <g v-if="guide&&origin&&target" :opacity="faded?.36:1">
  <polygon v-if="name==='S1'&&focus==='start'" class="signal" :points="pts(cream)" stroke="#ffb53e" stroke-width="14" fill="#ffdf8e" fill-opacity=".24"/>
  <polyline v-if="boost" :points="pts(strokes[0])" stroke="#79e6cb" stroke-width="58" opacity=".5"/>
  <path v-if="name==='H2'&&!boost" d="M705 327L786 286L761 279M786 286L778 311" stroke="#00897d" stroke-width="7"/>
  <template v-else>
   <polyline :points="pts(strokes[0])" stroke="#0fa89d" stroke-dasharray="9 15" stroke-width="8"/>
   <circle :cx="target[0]" :cy="target[1]" r="12" stroke="#008479" stroke-width="6"/>
  </template>
  <circle :cx="origin[0]" :cy="origin[1]" r="17" fill="#00988c" stroke="#fff" stroke-width="5"/>
  <g v-if="focus&&!playing" stroke="#eb8534" stroke-width="6" class="signal">
   <circle v-if="focus==='start'" :cx="origin[0]" :cy="origin[1]" r="36"/>
   <path v-else-if="focus==='short'||name==='H2'" :transform="'translate('+origin+') rotate('+(name==='H2'?-26:0)+')'" d="M30 -25h50l-14 -12m14 12-14 12"/>
   <circle v-else :cx="target[0]" :cy="target[1]" r="32"/>
  </g>
 </g>
 <g v-if="frame&&(playing||still)">
  <polyline v-for="(line,i) in playing?frame.lines:strokes" :key="i" :points="pts(line)" :stroke="['groups','sprinkles','waves','diagonal'].includes(name||'')?colors[1+i%4]:colors[0]" stroke-width="11"/>
 </g>
 <g v-if="playing&&tip&&frame" :data-stroke="frame.index+1">
  <circle v-if="frame.phase==='找起点'||frame.phase==='点住'" :cx="frame.start[0]" :cy="frame.start[1]" r="23" fill="#3fd7b1" opacity=".62"/>
  <ellipse :cx="tip[0]" :cy="tip[1]+48*frame.rise" :rx="10+9*frame.rise" ry="7" fill="#62462b" opacity=".2"/>
  <g :transform="'translate('+tip+') rotate('+(tip[1]<140?-22:-46)+')'" stroke="#54352c" stroke-width="5">
    <path d="M0 0L42 -19H149Q169 -19 169 0T149 19H42Z" fill="#ffd79d"/>
    <path d="M42 -19H138V19H42L49 0Z" fill="#ff7655"/>
    <path d="M54 -9H130" stroke="#ffc38c"/><path d="M0 0L17 -8V8Z" fill="#303545"/>
    <path d="M128 -19H143V19H128Z" fill="#f8f6dc"/>
  </g>
 </g>
</svg>
</template>
<style scoped>
.signal{animation:invite 1.1s ease-in-out 3}
@keyframes invite{50%{opacity:.27}}
</style>
