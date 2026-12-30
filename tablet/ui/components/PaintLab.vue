<script setup lang="ts">
import {ref,computed,watch} from 'vue'
import {Check,Plus,ArrowRight} from 'lucide-vue-next'
import type {ColorTask} from '../../../content/lessons/quests.ts'
import {ease} from '../../domain/course/pencil.ts'
const p=defineProps<{task:ColorTask;color:string;fraction:number;locked:boolean}>()
const emit=defineEmits<{pick:[string]}>()
const picked=ref(-1),pulse=ref(0)
const mixing=computed(()=>p.task.mode==='mix')
const drops=computed(()=>p.task.swatches)
const t=computed(()=>ease((p.fraction-.16)*2))
watch(()=>p.task,()=>picked.value=-1)
function select(i:number){
 if(p.locked)return
 if(mixing.value&&i<2){
   if(picked.value>=0&&picked.value!==i){
     picked.value=-1;pulse.value++;emit('pick',drops.value[2]);return
   }
   picked.value=i
 }else picked.value=-1
 emit('pick',drops.value[i])
}
</script>
<template>
 <div class="paint-lab" aria-label="朵朵的调色盘">
  <div class="paint-title">{{task.title}}</div>
  <svg viewBox="0 0 260 166" aria-hidden="true">
   <g v-if="mixing">
    <circle v-for="(c,i) in drops.slice(0,2)" :key="i" :cx="130+(i?1:-1)*72*(1-t)" :cy="56+29*t" r="36" :fill="c" stroke="#3f2e5220" stroke-width="3"/>
    <circle :key="pulse" class="bloom" cx="130" cy="85" :r="49*ease((fraction-.49)*3)" :fill="drops[2]"/>
    <path d="M111 62Q120 53 134 55" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none" :opacity="t*.75"/>
   </g>
   <g v-else-if="task.mode==='mirror'">
    <path d="M130 25V145" stroke="#2b8c80" stroke-width="4" stroke-dasharray="6 7"/>
    <g v-for="i of [0,1]" :key="i" :transform="i?'translate(260 0) scale(-1 1)':''">
     <path d="M121 105 Q10 146 22 52T121 105" fill="#ffe0ad" stroke="#865657" stroke-width="4"/>
     <circle cx="65" cy="72" :r="21*ease((fraction-i*.36)*3.1)" :fill="drops[0]"/>
    </g>
   </g>
   <g v-else-if="task.mode==='glow'||task.mode==='mood'">
    <rect x="8" y="9" width="244" height="148" rx="28" :fill="task.mode==='glow'?drops[2]:drops[0]"/>
    <circle v-for="(r,i) of [67,49,29]" :key="r" cx="130" cy="81" :r="r*(.55+.45*t)" :fill="task.mode==='glow'?drops[i===2?0:1]:drops[i+1]" :opacity="i?.98:.4"/>
   </g>
   <g v-else-if="task.mode==='gradient'||task.mode==='value'||task.mode==='wash'">
    <path v-for="(c,i) in drops" :key="c" :fill="c" :opacity="task.mode==='wash'?.55:1" :d="'M8 '+(68+41*i)+' Q70 '+(-32+41*i)+' 137 '+(41+41*i)+' T252 '+(23+41*i)+' V160 H8Z'"/>
   </g>
   <g v-else-if="task.mode==='balance'||task.mode==='series'">
    <rect x="10" y="8" width="239" height="146" rx="24" :fill="task.mode==='balance'?drops[0]:'#fbebcd'"/>
    <circle v-for="k of (task.mode==='balance'?1:4)" :key="k" :cx="k%2?78:178" :cy="k>2?116:51" r="21" :fill="drops[1]"/>
   </g>
   <g v-else>
    <path v-for="(n,i) in (task.mode==='rhythm'?5:2)" :key="i" :d="'M'+(task.mode==='rhythm'?32+49*i:77+103*i)+' 59l-16 54'"
     :stroke="drops[task.mode==='temperature'&&drops.length===4?i*2:i%2]" stroke-linecap="round" :stroke-width="task.mode==='rhythm'?25:65" pathLength="1" stroke-dasharray="1" :stroke-dashoffset="1-ease((fraction-i*(task.mode==='rhythm'?.15:.39))*3.5)" fill="none"/>
   </g>
  </svg>
  <div class="samples">
   <template v-for="(c,i) of drops" :key="c">
    <component v-if="mixing&&i" :is="i===1?Plus:ArrowRight"/>
    <button :disabled="locked" :class="{result:mixing&&i===2}" :aria-label="mixing&&i===2?'使用调好的颜色':'选色 '+(i+1)" :aria-pressed="color===c" :style="{backgroundColor:c}" @click="select(i)"><Check v-if="color===c"/></button>
   </template>
  </div>
 </div>
</template>
<style scoped>
.live .paint-lab{align-self:center;display:flex;flex-direction:column;align-items:center;justify-content:center;width:clamp(145px,19vw,310px);min-width:0;max-height:100%;overflow:auto;gap:8px;padding:1.1vw .7vw;border-radius:24px;background:#fff9e9;box-shadow:0 5px #17797642}
.paint-title{font-weight:900;color:#3c4666;text-align:center;font-size:clamp(14px,1.4vw,23px)}
.paint-lab>svg{min-height:0;width:100%;max-height:23vh}
.samples{display:flex;align-items:center;justify-content:space-around;width:100%}
.samples>svg{width:9%;color:#725685}
.samples button{border:2px solid #482a321c;width:23%;aspect-ratio:1;border-radius:50%;box-shadow:inset 0 -4px #431f4215}
.samples button[aria-pressed=true]{outline:3px solid #11756a;outline-offset:1px}
.samples button svg{width:69%;color:white;filter:drop-shadow(0 1px 2px #432444)}
.bloom{transform-box:fill-box;transform-origin:center;animation:splash .45s ease-out}
@keyframes splash{from{transform:scale(.6)}55%{transform:scale(1.07)}}
@media(max-aspect-ratio:1/1){.live .paint-lab{width:25%;border-radius:13px}.samples{flex-wrap:wrap;gap:4px}.samples button{width:38%}.samples>svg{display:none}}
</style>
