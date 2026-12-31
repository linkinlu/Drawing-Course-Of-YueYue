<script setup lang="ts">
import {computed} from 'vue'
import {dreamArt} from '../../../content/lessons/dreamArt.ts'
import DreamPicture from './DreamPicture.vue'
import {dreams,type Skill} from '../../../content/lessons/studies.ts'
const props=defineProps<{skill:Skill;pick?:boolean;disabled?:boolean;paused?:boolean;topic:string}>()
defineEmits<{choose:[number]}>()

const label=computed(()=>({造型:'大形在前，小形在后',控笔:'慢慢走，稳稳停',动态:'弯一弯，动起来',观察:'先比一比，再动笔',空间:'近大远小，前后遮挡',构图:'主角旁边留点空',色彩:'亮处和暗处',想象:'我的画可以不一样'})[props.skill])
</script>
<template>
 <div v-if="pick" class="dreams" aria-label="选择一个梦想">
  <button v-for="(title,i) in dreams" :key="title" :aria-label="title" :disabled="disabled" @click="$emit('choose',i)"><DreamPicture :art="dreamArt[i]"/>{{title}}</button>
 </div>
 <div v-else class="idea" :class="{paused}">
  <svg viewBox="0 0 360 225" aria-hidden="true" stroke="#384556" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none">
   <template v-if="skill==='动态'">
    <g v-for="(x,i) in [88,246]" :key="x" :transform="'translate('+x+' 100)'">
     <g :class="{hop:i}"><circle :cx="i?25:0" cy="-45" r="24" fill="#ffbf53"/><path :d="i?'M24-19L-8 34L-34 65L-73 37M-8 34L38 37L63 69M-48 4L13-5L54-18':'M0-20V37L-18 82M0 37L20 82M-23 20L0-7L25 20'" stroke-width="12" stroke="#167a75"/></g>
    </g>
   </template>
   <template v-else-if="skill==='空间'||skill==='构图'">
    <path d="M16 130L122 36L216 130L278 70L349 130Z" fill="#b1daca" stroke="#408078"/>
    <path d="M198 130L63 215H278L214 130" fill="#ffdfa0" stroke="none"/>
    <g v-for="(x,i) in [235,281,57]" :key="x" :transform="'translate('+x+' '+[137,166,204][i]+') scale('+[.43,.76,1.26][i]+')'">
     <path d="M0 0V-31"/><circle cy="-69" r="39" :fill="['#a9ddc7','#5cb896','#237c78'][i]"/>
    </g>
   </template>
   <template v-else-if="skill==='观察'||skill==='造型'||skill==='控笔'">
    <g v-for="(x,i) of [91,264]" :key="x" :transform="'translate('+x+' 117)'">
     <path d="M-64-21L-62-73L-20-47M20-47L61-73L66-19" fill="#ffac70"/>
     <ellipse rx="72" ry="57" fill="#ffdc85"/>
     <g :class="{change:i}"><ellipse v-for="u in [-28,28]" :key="u" :cx="u" cy="-7" rx="6" ry="9" fill="#473545"/>
     <path :d="i?'M-12 12Q0 30 12 12':'M-12 14H12'"/></g>
    </g>
   </template>
   <template v-else>
    <circle cx="180" cy="111" r="68" fill="#ffda6a"/>
    <path d="M161 63Q200 48 223 88" stroke="#fff1b0" stroke-width="14"/>
    <g class="spin" stroke="#e7704e" stroke-width="10"><path v-for="i in 12" :key="i" d="M180 27V11" :transform="'rotate('+30*i+' 180 111)'"/></g>
    <path d="M55 149Q17 139 36 109Q43 95 62 98Q82 51 113 92Q145 90 143 127Q141 149 118 149Z" fill="white" class="drift"/>
   </template>
  </svg>
  <strong>{{topic}}</strong><small>{{label}}</small>
 </div>
</template>
<style scoped>
.idea,.dreams{width:100%;height:100%;display:grid;align-content:center;justify-items:center;background:radial-gradient(ellipse at center,#fffdf6,#ffedc7);color:#304b55;text-align:center;gap:5px;overflow:hidden}
.idea svg{width:78%;max-height:37vh}.idea strong{font-size:clamp(16px,2.4vw,34px);color:#126e63}.idea small{font-size:clamp(12px,1.55vw,23px)}
.dreams{grid-template-columns:repeat(3,1fr);padding:4%;gap:4%;grid-template-rows:repeat(2,43%);background:radial-gradient(#fffdf6,#dbf6eb)}
.dreams button{display:grid;grid-template-rows:minmax(0,1fr) auto;justify-items:center;min-height:0;padding:.28em;gap:.1em;background:#fffdf3;color:#184653;width:100%;border-radius:1.3em;box-shadow:0 5px #7ebfae;border:3px solid white;font-size:clamp(14px,2vw,28px)}
.dreams button:nth-child(odd){background:#ffebba}.dreams button .dream-print{width:100%;height:100%;}.dreams button:hover{transform:translateY(-3px)}
.spin{transform-origin:180px 111px;animation:turn 21s linear infinite}.drift{animation:pass 5s infinite alternate ease-in-out}.hop,.change{animation:jump 1.7s ease-in-out infinite alternate}.change{animation-direction:alternate-reverse}
.paused *{animation-play-state:paused!important}
@keyframes turn{to{transform:rotate(360deg)}}@keyframes pass{to{transform:translateX(136px)}}@keyframes jump{to{transform:translateY(-18px)}}
@media(prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
