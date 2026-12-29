<script setup lang="ts">
import Kitten from './Kitten.vue'
defineProps<{wiggle?:number;lift?:number}>()
</script>
<template>
<svg viewBox="0 0 1000 750" aria-label="米粒">
 <Kitten :lift="lift"/>
 <g stroke="#503b38" stroke-linecap="round" stroke-width="11">
  <path :transform="'rotate('+(wiggle||0)+' 680 374)'" d="M698 373L869 363M687 337L826 268M692 416L822 463"/>
  <path :transform="'rotate('+(-(wiggle||0))+' 320 374)'" d="M302 373L131 363M313 337L174 268M308 416L178 463"/>
 </g>
</svg>
</template>
