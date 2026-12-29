<script setup lang="ts">
import {computed} from 'vue'
import {poses,poseAt,type Role,type Pose} from '../../domain/course/acting.ts'
import teacher from '../../../content/art/duoduo.webp'
import cat from '../../../content/art/mili.webp'
import rabbit from '../../../content/art/tangtang.webp'
// Each hand-drawn pose occupies a 512-square cell. The outer viewport can
// scale freely. The inner viewport crops the atlas without stretching a pose.
const art={朵朵:teacher,米粒:cat,糖糖:rabbit}
const p=defineProps<{role:Role;cue?:string;time?:number;pose?:Pose;paused?:boolean}>()
const pose=computed(()=>p.pose||poseAt(p.role,p.cue||'',p.time||0))
const box=computed(()=>{
 const n=poses.indexOf(pose.value)
 return [n%3*512,Math.floor(n/3)*512,512,512].join(' ')
})
</script>
<template>
 <svg class="actor" viewBox="0 0 512 512" :data-role="role" :data-pose="pose" :aria-label="role" :class="{hold:paused}">
  <svg :key="role+pose" :viewBox="box" width="512" height="512" overflow="hidden" :class="'gesture '+pose">
   <image :href="art[role]" width="1536" height="1024"/>
  </svg>
 </svg>
</template>
<style scoped>
.actor{overflow:visible;pointer-events:none}
.gesture{transform-origin:50% 95%;animation:settle .35s ease-out}
.wave{animation:hello .68s ease-out}
.point{animation:lean .55s ease-out}
.glad{animation:cheer .62s ease-out}
.listen,.special{animation:peek .52s ease-out}
.hold .gesture{animation-play-state:paused}
@keyframes settle{from{transform:translateY(-6px)}}
@keyframes hello{0%,60%{transform:rotate(-3deg)}30%,80%{transform:rotate(3deg)}}
@keyframes cheer{0%,54%,100%{transform:translateY(0)}24%{transform:translateY(-23px)}74%{transform:translateY(-10px)}}
@keyframes lean{0%{transform:rotate(2deg)}60%{transform:rotate(-4deg)}}
@keyframes peek{0%{transform:translateY(8px)}55%{transform:rotate(4deg) translateY(-7px)}}
@media (prefers-reduced-motion:reduce){.gesture{animation:none}}
</style>
