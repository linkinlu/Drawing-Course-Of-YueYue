<script setup lang="ts">
import Actor from './Actor.vue'
defineProps<{rabbit:boolean;t:number;cue:string;time:number;paused:boolean}>()
</script>
<template>
<svg viewBox="0 0 640 570">
 <circle cx="320" cy="266" r="250" fill="#edffff" fill-opacity=".38" stroke="#fff" stroke-width="8"/>
 <path d="M131 187Q180 78 277 65" stroke="white" fill="none" stroke-width="21" stroke-linecap="round" opacity=".9"/>
 <path d="M537 155v235" stroke="#624043" stroke-width="12"/>
 <path d="M536 159l-99 -43 19 45 -36 34 116 10Z" fill="#ff7a60" stroke="#713e41" stroke-width="6"/>
 <Actor :role="rabbit?'糖糖':'米粒'" :cue="cue" :time="time" :paused="paused" x="140" :y="39+Math.sin(t*7)*4" width="360" height="360"/>
 <g stroke="#624043" stroke-width="8" stroke-linejoin="round">
  <path d="M39 370Q320 424 602 370Q547 588 166 523Q72 500 39 370" fill="#ff8667"/>
  <path d="M43 386Q315 430 600 386Q596 424 579 435Q322 494 62 432Z" fill="#ffd45e" stroke="none"/>
  <path d="M39 370Q320 412 602 370" stroke="#624043" fill="none" stroke-width="42" stroke-linecap="round"/>
  <path d="M39 370Q320 412 602 370" stroke="#fff7db" fill="none" stroke-width="26" stroke-linecap="round"/>
  <g v-for="x in [198,320,442]" :key="x"><circle :cx="x" cy="458" r="34" fill="#fff6ca"/><circle :cx="x" cy="458" r="18" fill="#3ab7c2" stroke-width="5"/></g>
 </g>
 <path d="M10 510Q76 544 155 523Q217 558 306 527Q392 571 458 520Q541 539 631 492L612 533Q540 557 467 548Q378 592 292 552Q213 575 151 550Q75 565 10 510" fill="#fff"/>
</svg>
</template>
