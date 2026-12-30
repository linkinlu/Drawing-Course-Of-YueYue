<script setup lang="ts">
import LittleDuck from './LittleDuck.vue'
import background from '../../../../content/chinese/river.webp'
defineProps<{duck:boolean;bird:boolean;gift:boolean;closeup:boolean;running:boolean;pause:boolean}>()
</script>
<template>
 <div class="valley" :class="{pause,zoom:closeup}" aria-hidden="true">
  <img :src="background" alt="" draggable="false"/>
  <div class="glitter"/>
  <div class="seeds"><i v-for="n in 9" :key="n" :style="{'--n':n}"/></div>
  <svg v-if="bird" class="bird" viewBox="0 0 140 110">
   <path fill="#467998" d="M94 51l41-16-13 22 12 11-48 3"/>
   <path fill="#65bce0" stroke="#276386" stroke-width="3" d="M15 47C13 9 63 2 77 29Q93 53 119 53C99 113 11 103 15 47Z"/>
   <path fill="#fff5dd" d="M18 48Q60 39 91 80Q34 107 18 48"/>
   <circle cx="35" cy="36" r="6" fill="#263d50"/><path d="M17 39L0 49 18 54" fill="#ef9932"/>
   <path class="wing" d="M65 58Q68 16 111 15Q114 49 90 60Z" fill="#336e9b"/>
  </svg>
  <div v-if="duck" class="duck" :class="{running,near:closeup}">
   <svg viewBox="0 0 200 168">
    <LittleDuck/>
   </svg>
  </div>
  <div v-if="gift" class="parcel" :class="{running,near:closeup}">
   <svg viewBox="0 0 180 145">
    <g class="bob" stroke-linejoin="round">
     <path d="M89 43C46 18 55 3 73 10Q85 15 89 43C96 6 139 0 118 25Q105 37 89 43Z" stroke="#b94736" fill="none" stroke-width="8"/>
     <path d="M26 48L144 37 158 111 40 128Z" fill="#f6b65b" stroke="#945531" stroke-width="4"/>
     <path d="M18 44L149 30 153 54 22 68Z" fill="#ffdc8f" stroke="#985133" stroke-width="4"/>
     <path d="M77 38L99 35 112 116 91 119Z" fill="#d95139"/>
     <path d="M40 84Q18 78 5 61M155 85L179 76" stroke="#d95139" fill="none" stroke-width="6"/>
     <g transform="rotate(8 103 75)"><rect x="82" y="55" width="57" height="48" rx="5" fill="#65acae" stroke="#fff2da" stroke-width="4"/>
      <path d="M86 90V70Q100 59 105 77Q122 76 119 90Z" fill="#fffdf3"/>
     </g>
    </g>
   </svg>
  </div>
 </div>
</template>
<style scoped>
.valley,.valley>img{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.valley{overflow:hidden;z-index:-1;background:#bde7de}
.valley>img{object-fit:fill;transition:transform 1.5s ease;transform-origin:62% 90%}
.valley.zoom>img{transform:scale(3.3)}
.glitter{position:absolute;top:68%;height:19%;width:100%;background:radial-gradient(ellipse at center,#ffffffe6 0%,transparent 55%) 0 0/74px 4px;mask-image:linear-gradient(95deg,transparent,#000,transparent 54%);animation:ripples 7s linear infinite;opacity:.34}
.seeds i{position:absolute;left:calc(11% * var(--n));top:50%;width:13px;height:8px;border-radius:100% 0;background:#fff4ba;animation:drift 13s infinite linear;animation-delay:calc(-2.5s * var(--n))}
.duck,.parcel,.bird{position:absolute;transition:left 2s,top 2s,width 1s;animation:enter .7s both}
.duck{left:34%;top:59%;width:min(14vw,21vh)}.parcel{left:56%;top:62%;width:min(10vw,17vh)}
.duck.running{left:53%}.parcel.running{left:70%}
.parcel.near{left:50%;top:26%;width:min(33vw,48vh)}.duck.near{left:33%;top:34%;width:min(22vw,32vh)}
.bird{width:11%;left:35%;top:16%;animation:fly 6s ease-in-out infinite alternate}
.wing{transform-origin:65px 58px;animation:flap .42s infinite alternate}
.bob{animation:bob 1.65s ease-in-out infinite alternate;transform-origin:center}
.pause *{animation-play-state:paused!important}
@keyframes bob{to{transform:translateY(4px) rotate(4deg)}}
@keyframes enter{from{opacity:0;transform:translateY(14px)}}
@keyframes flap{to{transform:rotate(70deg)}}
@keyframes fly{to{transform:translate(-18vw,5vh)}}
@keyframes ripples{to{background-position:148px 8px}}
@keyframes drift{from{transform:translate(-5vw,-55vh)}to{transform:translate(15vw,46vh) rotate(540deg);opacity:0}}
@media(orientation:portrait){.valley>img{object-fit:cover}.duck{width:22vw;left:20%}.parcel{width:18vw}.parcel.near{left:44%;top:27%;width:50vw}.duck.near{left:8%;width:36vw}}
@media(prefers-reduced-motion:reduce){.valley *{animation:none!important;transition:none!important}}
</style>
