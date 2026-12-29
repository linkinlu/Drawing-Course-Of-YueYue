<script setup lang="ts">
import lagoon from '../../../content/art/lagoon.webp'
import harbor from '../../../content/art/harbor.webp'
defineProps<{deep:boolean;t:number}>()
</script>
<template>
<img class="panorama" :src="deep?lagoon:harbor" alt="" draggable="false"/>
<svg class="panorama" viewBox="0 0 1000 650" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
 <g v-if="deep">
   <path d="M-20 12Q500 155 1020 12" fill="none" stroke="#317084" stroke-width="7"/>
   <path v-for="i in 9" :key="i" :transform="'translate('+(100*i)+' '+(83-2.7*(i-5)**2)+') rotate('+((5-i)*3)+')'" d="M-33 0H33L0 63Z" :fill="['#f99b93','#ffeea0','#fff9ec'][i%3]"/>
 </g>
 <g v-for="i in 14" :key="i" :transform="'translate('+((i*271)%1000+8*Math.sin(t+i))+' '+(640-((i*127+t*43)%700))+') scale('+(.32+(i%4)/4)+')'">
  <circle r="23" fill="#fff" fill-opacity=".17" stroke="#fff" stroke-width="3" stroke-opacity=".8"/>
  <path d="M-13 -7Q-11 -12 -3 -14" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
 </g>
</svg>
</template>
<style scoped>.panorama{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}</style>
