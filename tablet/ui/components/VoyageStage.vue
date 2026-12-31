<script setup lang="ts">
import type {Role} from '../../domain/course/acting.ts'
import type {Art} from '../../domain/session/model.ts'
import DreamPicture from './DreamPicture.vue'
import type {Dream} from '../../../content/lessons/dreamArt.ts'
import InkStage from './InkStage.vue'
import Actor from './Actor.vue'
import Picture from './Picture.vue'
import VoyageCard from './VoyageCard.vue'
defineProps<{lesson:number;dream?:Dream;time:number;progress:number;previous?:Art;role:Role;output?:Art;paused:boolean;finished:boolean}>()
</script>
<template>
 <button class="travel" aria-label="再听一次故事">
  <div class="page">
   <InkStage v-if="finished&&output" :art="output" :time="progress"/>
   <DreamPicture v-else-if="dream" :art="dream"/>
   <VoyageCard v-else :lesson="lesson" :time="progress"/>
   <div class="memory" v-if="!finished&&previous&&progress<.52" :style="{opacity:Math.min(1,(.52-progress)*8),transform:'rotate(-8deg) translateY('+(-8*progress)+'%)'}"><Picture :art="previous" small/></div>
  </div>
  <Actor v-for="who in (['米粒','糖糖'] as const)" :key="who" :role="who" :paused="paused" :class="{right:who==='糖糖',speaking:role===who}"
   :pose="role===who?(time<.26?'wave':time<.68?'point':'glad'):time<.44?'listen':time<.76?'special':'glad'"/>
 </button>
</template>
<style scoped>
.travel{position:relative;display:grid;place-items:center;width:100%;height:100%;background:radial-gradient(#ffdfa5 1.5px,transparent 2px) 0 0/18px 18px,#fff3d9;container-type:size;overflow:hidden}
.memory{position:absolute;top:5%;left:4%;width:24%;aspect-ratio:4/3;border:6px solid white;border-bottom-width:13px;box-shadow:0 6px 16px #46214138;pointer-events:none}
.page{position:relative;width:76%;width:min(79cqw,115cqh);aspect-ratio:4/3;border:7px solid #fffdf5;border-radius:5%;box-shadow:0 5px #c7805750,0 15px 36px #8a503323;overflow:hidden}
.travel .actor{position:absolute;bottom:0;left:-4%;width:25%;height:auto;filter:drop-shadow(0 6px 2px #65442222)}
.travel .actor.right{left:auto;right:-4%}.travel .actor.speaking{width:30%}
</style>
