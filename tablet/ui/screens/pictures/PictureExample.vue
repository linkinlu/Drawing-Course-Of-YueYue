<script setup lang="ts">
import {computed} from 'vue'
import type {PictureGuide} from '../../../../content/pictures/catalog.ts'
import Trail from '../../components/Trail.vue'

const props=defineProps<{guide:PictureGuide;step?:number;progress?:number;playing?:boolean;outline?:boolean}>()
const current=computed(()=>props.step===undefined?undefined:props.guide.steps[props.step])
const finished=computed(()=>!props.outline&&!current.value?.strokes.length)
const shown=computed(()=>{
 if(current.value?.strokes.length)return props.guide.steps.slice(0,props.step)
 if(!finished.value)return props.guide.steps
 return props.guide.steps.slice().sort((a,b)=>Number(!!b.behind)-Number(!!a.behind))
})
</script>
<template>
 <img v-if="guide.image&&finished" :src="guide.image" :alt="guide.title" class="example"/>
 <svg v-else viewBox="0 0 1000 750" class="example" :aria-label="guide.title" stroke-linecap="round" stroke-linejoin="round">
  <polygon v-if="finished&&guide.underpaint" :points="guide.underpaint.shape.map(p=>p.join(',')).join(' ')" :fill="guide.underpaint.fill"/>
  <path v-if="finished&&guide.id==='jewel-crown'" d="M270 590L174 212 351 351 500 131 649 351 826 212 730 590Z" fill="#ffcb50"/>
  <g v-for="(part,stepIndex) of shown" :key="stepIndex">
   <polyline v-for="(stroke,i) in part.strokes" :key="i" :points="stroke.map(p=>p.join(',')).join(' ')"
    :fill="finished?part.fills[i]||'none':'none'" :stroke="current?.strokes.length?'#688096':finished&&part.stroke?part.stroke:'#392c34'" :stroke-width="guide.image?6:finished?(guide.photoBox?18:15):10"/>
  </g>
  <Trail v-if="current?.strokes.length" :tracks="current.strokes" :fraction="progress??1" :playing="!!playing" still/>
 </svg>
</template>
<style scoped>
.example{display:block;height:100%;width:100%;min-height:0;object-fit:contain}
</style>
