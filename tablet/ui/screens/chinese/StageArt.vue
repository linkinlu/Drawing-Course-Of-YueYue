<script setup lang="ts">
import {computed} from 'vue'
import LittleDuck from './LittleDuck.vue'
import a from '../../../../content/chinese/worldA.webp'
import b from '../../../../content/chinese/worldB.webp'
import c from '../../../../content/chinese/worldC.webp'
const props=defineProps<{episode:number;action?:string;line?:string;progress?:number;paused?:boolean}>()
const frame=computed(()=>props.action==='finale'?11:props.episode-2)
const x=computed(()=>frame.value%2?'99%':'1%')
const y=computed(()=>frame.value%4>1?'99%':'1%')
const cover=computed(()=>[a,b,c][Math.floor(frame.value/4)])
const scene=computed(()=>props.action||'')
const caught=computed(()=>scene.value==='tug'||scene.value==='wet')
const rainy=computed(()=>['rain','shelter'].includes(scene.value))
const opened=computed(()=>scene.value==='unbox'&&(!props.line?.includes('敲门')&&(props.line?.startsWith('小鸟')||Number(props.progress)>.32)))
</script>
<template>
 <div class="land" :class="[scene,{still:paused}]" :style="{backgroundImage:'url('+cover+')',backgroundPosition:x+' '+y}" aria-hidden="true">
  <div class="page-light"/>
  <template v-if="scene">
   <div v-if="rainy" class="drops"/>
   <svg class="theatre" viewBox="0 0 680 500">
    <defs>
     <linearGradient id="sand" x2="0" y2="1"><stop stop-color="#ffdf97"/><stop offset="1" stop-color="#eaa14f"/></linearGradient>
     <radialGradient id="light"><stop stop-color="#ffdf82"/><stop offset="1" stop-color="#ffcf63" stop-opacity="0"/></radialGradient>
     <g id="puff"><path d="M-87 19Q-102-15-63-23Q-49-81-6-46Q30-88 53-28C119-23 104 45 60 41H-55Q-82 42-87 19Z" fill="#fffdf2" stroke="#b2dcdf" stroke-width="6"/><path d="M-78 26Q-52 45-22 22Q0 48 31 25Q62 44 85 20" stroke="#cce6ef" fill="none" stroke-width="9"/></g>
     <g id="box" stroke="#8e4d27" stroke-width="5" stroke-linejoin="round">
      <rect x="-100" y="-52" width="200" height="126" rx="7" fill="url(#sand)"/>
      <rect x="-18" y="-52" width="36" height="126" fill="#da533a" stroke="none"/>
      <g class="lid"><path d="M0-65C-135-106-30-165 0-65C51-166 108-95 0-65Z" stroke="#c34139" fill="#fa9b79" stroke-width="12"/>
       <rect x="-109" y="-76" width="218" height="40" rx="6" fill="#ffdf91"/>
       <path d="M-19-74H19V-38H-19Z" fill="#dd523a" stroke="none"/></g>
      <g transform="translate(30 5) rotate(10)"><rect x="-37" y="-24" width="76" height="54" rx="6" fill="#579fa4" stroke="#fff1ca"/><path d="M-30 17V-6Q-10-26 1-4Q24-3 17 17Z" fill="white" stroke="none"/></g>
     </g>
     <g id="umbrella" stroke="#524357" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">
      <path d="M0-101V77Q0 125-31 108Q-44 99-38 85" fill="none"/>
      <path d="M-121-6Q-101-95 0-91Q99-94 121-6Q89-37 60-7Q31-33 0-6Q-35-36-60-7Q-99-33-121-6Z" fill="#64c7ec"/>
     </g>
     <g id="bluebird">
      <path d="M-37-7L-119-35L-106-1L-120 16L-55 34" fill="#5688c1" stroke="#28486a" stroke-width="5"/>
      <path d="M-99-4C-47-6-45-20-25-56C21-137 123-67 86 10C58 84-65 83-99-4Z" fill="#70c6df" stroke="#28486a" stroke-width="6"/>
      <path d="M-29 51Q-4-31 84-9Q72 54-29 51" fill="#fff7de"/>
      <path class="wing" d="M-3 2Q-9-63-79-68Q-81-27-53-5Q-45 16-3 2" fill="#4986c0" stroke="#28486a" stroke-width="4"/>
      <path d="M85-41L122-26L85-17Z" fill="#ffbb46" stroke="#b46732" stroke-width="4"/>
      <circle cx="54" cy="-49" r="10" fill="#3c3644"/><circle cx="58" cy="-52" r="4" fill="white"/>
      <ellipse cx="37" cy="-25" rx="13" ry="7" fill="#f7a695"/>
     </g>
     <g id="envelope"><rect x="-146" y="-85" width="292" height="170" rx="9" fill="#fff6d8" stroke="#aa6639" stroke-width="5"/><path d="M-144 76L0-25L144 76M-142-77L0 19L142-77" stroke="#b67950" stroke-width="5" fill="#ffe4ad"/><circle cy="13" r="26" fill="#d65c43"/><path d="M0 27C-43 0-6-14 0 5C7-13 38 2 0 27" fill="#ffe497"/></g>
     <g id="tree"><path d="M0 95V-36" stroke="#7c5730" stroke-width="15"/><path d="M0-111L-43-45H-24L-66 9H-37L-79 65H79L37 9H66L24-45H43Z" fill="#479979" stroke="#246050" stroke-width="5" stroke-linejoin="round"/></g>
     <g id="tag"><path d="M-43-78H43V86L0 57L-43 86Z" fill="#8ddbd7" stroke="#2c817a" stroke-width="4"/><use href="#puff" transform="translate(0 -14) scale(.42)"/></g>
    </defs>
    <g v-if="['cloud','drift','escape','fish','tug','wet','rain','shelter','trees','unbox'].includes(scene)" :class="{sail:scene==='escape',caught,unwrapped:opened}">
     <g v-if="['cloud','drift','escape','fish','tug','wet'].includes(scene)">
      <path v-if="scene!=='escape'" d="M348 271Q433 328 501 276" stroke="#cc4834" stroke-width="9" fill="none"/>
      <LittleDuck transform="translate(650 217) scale(-.87 .87)" :style="{animationPlayState:paused?'paused':'running'}"/>
     </g>
     <g v-if="opened" class="bookmark"><use href="#tag" transform="translate(351 154) rotate(8)"/></g>
     <use v-if="!opened" href="#box" transform="translate(350 320) rotate(-7)"/>
     <g v-else transform="translate(350 354)"><rect x="-100" y="-52" width="200" height="126" rx="7" fill="url(#sand)" stroke="#994c26" stroke-width="5"/><path stroke="#dd523a" stroke-width="36" d="M0-51V73"/><path class="loose" d="M-100-53L-161-133H30L100-53Z" fill="#ffdfa0" stroke="#975d2c" stroke-width="5"/></g>
    </g>
    <g v-if="['cloud','drift'].includes(scene)" class="clouds"><use href="#puff" transform="translate(279 141) scale(1.4)"/><path v-if="scene==='drift'" d="M291 236Q253 55 484 36Q461 201 291 236" fill="#a6ce66" stroke="#50854c" stroke-width="6"/></g>
    <g v-if="scene==='fish'||scene==='tug'" class="swim">
     <g transform="translate(156 343)"><path class="tail" d="M-51 0L-108-46L-101 45Z" fill="#f8ac46" stroke="#a74b31" stroke-width="5"/><ellipse rx="75" ry="46" fill="#ff9550" stroke="#ae5036" stroke-width="5"/><circle cx="32" cy="-10" r="8"/><path d="M-35-5Q-6-27 4 0Q-16 21-35-5" fill="#ffda72"/></g>
     <g class="bubbles" fill="#a2edffaa" stroke="white" stroke-width="4"><circle cx="202" cy="243" r="14"/><circle cx="162" cy="199" r="21"/><circle cx="214" cy="144" r="9"/></g>
    </g>
    <g v-if="rainy" class="tilt"><use href="#umbrella" transform="translate(343 218) scale(1.66)"/></g>
    <g v-if="scene==='wood'||scene==='grove'||scene==='trees'" class="grow">
     <use href="#tree" transform="translate(330 166)"/>
     <template v-if="scene!=='wood'"><use href="#tree" transform="translate(230 316)"/><use href="#tree" transform="translate(430 316)"/></template>
    </g>
    <g v-if="['lamp','sunset','moon','lit'].includes(scene)">
     <g v-if="scene==='moon'" class="rise"><circle cx="431" cy="98" r="124" fill="url(#light)"/><path d="M437 33A68 68 0 1 0 503 120Q422 129 437 33" fill="#ffefbc"/></g>
     <circle v-if="scene==='lit'" class="glimmer" cx="247" cy="272" r="236" fill="url(#light)"/>
     <g transform="translate(248 280)" stroke="#6a4134" stroke-width="8"><path d="M-26-65Q0-148 26-65" fill="none"/><rect x="-53" y="-61" width="106" height="130" rx="21" :fill="scene==='lit'?'#ffe38d':'#80a8b3'"/><path d="M-72-52L-23-83H23L72-52ZM-67 75H67V60H-67Z" fill="#da7541"/></g>
    </g>
    <g v-if="scene==='key'" class="keyturn" stroke="#885115" stroke-width="7" fill="#ffda57" transform="translate(317 231)"><path fill-rule="evenodd" d="M-42 0A62 62 0 1 1-42 30H154V79H126V50H103V76H73V30H-42ZM-73 15A29 29 0 1 0-131 15A29 29 0 1 0-73 15"/></g>
    <g v-if="['map','cross'].includes(scene)" transform="translate(343 247) rotate(-7)"><path d="M-181-95L-67-125L48-92L181-127V100L43 134L-68 105L-181 129Z" fill="#fff1c9" stroke="#976037" stroke-width="6"/><path d="M-60-115V109M44-85V126" stroke="#efd9a0" stroke-width="10"/><path d="M-143 92Q-50 20-120-5T20-23T115 62" class="route" stroke="#d46642" stroke-dasharray="11 10" stroke-width="9" fill="none"/><use href="#tree" transform="translate(-138 -46) scale(.36)"/><text x="97" y="80" font-size="72" fill="#7a4d32">?</text></g>
    <g v-if="['stamp','ticket','envelope','flip','finale'].includes(scene)" :key="scene" class="flyin">
     <g v-if="scene==='flip'" transform="translate(332 239) rotate(-5)">
      <g class="turn-note">
       <rect x="-198" y="-131" width="396" height="262" rx="12" fill="#fffae5" stroke="#b07a40" stroke-width="6"/>
       <path d="M-163-70H-51M-163-48H-19" stroke="#c8ad80" stroke-width="8" stroke-linecap="round"/>
       <circle cx="132" cy="-69" r="40" stroke="#147075" stroke-width="4" fill="#68b7af"/><use href="#puff" transform="translate(132 -69) scale(.34)"/>
       <text x="0" y="18" font-size="36" fill="#75402d" text-anchor="middle" font-family="KaiTi,serif">邮递员的附记</text>
       <path d="M-130 57H130M-130 86H94" stroke="#8397a5" stroke-width="7" stroke-linecap="round"/>
      </g>
     </g>
     <use v-else href="#envelope" transform="translate(318 279) rotate(-8)"/>
     <g v-if="scene==='stamp'||scene==='finale'" class="press"><circle cx="401" cy="208" r="54" fill="#308892"/><use href="#puff" transform="translate(401 208) scale(.46)"/></g>
    </g>
    <g v-if="['feather','arrival','ticket','drawing','finale'].includes(scene)" class="bird"><use href="#bluebird" transform="translate(286 157) scale(.86)"/></g>
    <g v-if="['drawing','paper','pair','visitors'].includes(scene)" class="flyin">
     <rect x="130" y="117" width="424" height="275" rx="9" fill="#fff9dc" stroke="#f4ce86" stroke-width="6"/>
     <g transform="translate(248 246) rotate(-10) scale(.72)"><use href="#umbrella"/><g fill="#fff5a6" font-size="57"><text x="-75" y="-31">✿</text><text x="20" y="-31">✿</text></g></g>
     <g transform="translate(432 246) rotate(12) scale(.72)"><use href="#umbrella"/><path d="M-50-80L-62-28M0-87V-21M50-80L62-28" stroke="#ede6ab" stroke-width="13"/></g>
    </g>
    <g v-if="['doors','knock'].includes(scene)" fill="none" stroke="#fff6b1" stroke-width="10" class="echo"><circle cx="320" cy="245" r="52"/><circle cx="320" cy="245" r="93"/></g>
    <g v-if="scene==='finale'" class="bookmark"><use href="#tag" transform="translate(513 217) rotate(22)"/></g>
   </svg>
   <i v-for="i in 10" :key="i" :style="{'--i':i}"/>
  </template>
 </div>
</template>
<style scoped>
.land{position:absolute;inset:0;z-index:-1;background-repeat:no-repeat;background-size:204% 204%;overflow:hidden;pointer-events:none}
.page-light{position:absolute;inset:0;background:linear-gradient(#15323533,transparent 25%,transparent 75%,#0b433734)}
.theatre{position:absolute;width:63%;height:72%;left:33%;top:12%;filter:drop-shadow(0 7px 4px #4d362f44);overflow:visible}
.drops{position:absolute;inset:-15%;background:repeating-linear-gradient(transparent 0 21px,#f3ffffac 21px 45px,transparent 45px 92px) 0 0/2px 100%;mask-image:repeating-linear-gradient(90deg,#000 0 2px,transparent 2px 38px);animation:rain .85s linear infinite;transform:skew(-15deg)}
.land i{position:absolute;left:calc(9% * var(--i));top:48%;width:12px;height:7px;background:#fff2aa;border-radius:100% 0;animation:float 17s linear infinite;animation-delay:calc(-3.4s * var(--i))}
.finale i{background:#ffd280;width:14px;animation-duration:4s}
.clouds{animation:drift 6s ease-in-out infinite alternate}
.sail{animation:drift 2s ease-in-out infinite alternate}
.sail>g{animation:slip 2s ease-in-out infinite alternate}
.turn-note{animation:flipPage 1.2s ease-out both}
@keyframes flipPage{from{transform:scaleX(-.05) rotate(15deg)}to{transform:scaleX(1)}}
@keyframes slip{from{transform:translateX(20px)}to{transform:translateX(-164px) translateY(90px)}}
.caught,.swim,.bird{animation:swim 3s ease-in-out infinite alternate}
.bubbles,.rise,.bookmark{animation:rise 1.6s ease-out both}
.bubbles{animation:rise 2s infinite}
.tilt{transform-origin:50% 53%;animation:tilt 1.9s infinite alternate}
.shelter .tilt{animation-direction:alternate-reverse}
.grow,.flyin,.press{transform-origin:50% 50%;animation:pop .74s both}
.press{animation-delay:1.9s}
.glimmer,.echo{transform-origin:50% 50%;animation:pop 1.8s infinite alternate}
.echo{animation-duration:.65s}
.keyturn{transform-origin:0 0;animation:key 1.9s infinite alternate}
.route{animation:line 2s linear infinite}
.wing,.tail{transform-origin:0 0;animation:flap .38s infinite alternate}
.still *{animation-play-state:paused!important}
@keyframes line{to{stroke-dashoffset:-84}}
@keyframes key{from{transform:translate(310px,220px) rotate(-32deg)}to{transform:translate(310px,220px) rotate(32deg)}}
@keyframes flap{to{transform:rotate(-42deg)}}
@keyframes float{from{transform:translateY(-55vh)}to{transform:translate(8vw,55vh) rotate(550deg)}}
@keyframes pop{from{opacity:0;transform:scale(.52)}70%{transform:scale(1.06)}to{opacity:1;transform:scale(1)}}
@keyframes tilt{from{transform:rotate(-25deg)}to{transform:rotate(15deg)}}
@keyframes drift{from{transform:translateX(-60px)}to{transform:translateX(134px)}}
@keyframes swim{from{transform:translate(-32px,6px)}to{transform:translate(58px,-16px)}}
@keyframes rise{from{opacity:0;transform:translateY(152px)}to{opacity:1;transform:translateY(0)}}
@keyframes rain{to{background-position:0 184px}}
@media(orientation:portrait){.land{background-size:auto 204%}.theatre{width:95%;height:53%;left:4%;top:9%}}
@media(prefers-reduced-motion:reduce){.land *{animation:none}}
</style>
