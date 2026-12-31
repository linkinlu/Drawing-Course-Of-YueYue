<script setup lang="ts">
import type {Dream} from '../../../content/lessons/dreamArt.ts'
defineProps<{art:Dream}>()
</script>
<template>
 <svg class="dream-print" viewBox="0 0 1000 750" role="img" :aria-label="art.title+'画法示例'" stroke-linecap="round" stroke-linejoin="round">
  <rect width="1000" height="750" rx="54" :fill="art.swatches[0]" :opacity="art.keys[0]==='dream-0-0'?1:.065"/>
  <g v-for="(layer,i) in art.layers" :key="i">
   <polyline v-for="(path,j) in layer" :key="j" :points="path.map(p=>p.join(',')).join(' ')"
    :fill="art.paints[i]?.[j]||'none'" :stroke="art.keys[0]==='dream-3-0'&&i===6&&j===0?'#ffd867':art.keys[0]==='dream-0-0'&&((i===4&&j===1)||(i===1&&j>=3)||(i===3&&!j))?'#fdf1b6':'#413450'" stroke-width="10"/>
  </g>
 </svg>
</template>
<style scoped>.dream-print{width:100%;height:100%;display:block;min-height:0}</style>
