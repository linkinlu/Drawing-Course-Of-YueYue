<script setup lang="ts">
import {computed,ref,watchPostEffect} from 'vue'
import type {Art} from '../../domain/session/model.ts'
import {drawInk} from '../../domain/drawing/render.ts'
import {ease} from '../../domain/course/pencil.ts'
import {voyage} from '../../../content/lessons/voyage.ts'
import VoyageCard from './VoyageCard.vue'
import Picture from './Picture.vue'
const p=defineProps<{art:Art;time:number}>()
const puppet=ref<HTMLElement>()
const motion=computed(()=>{
 if(p.art.base%10===0||p.art.base>=51)return 'exhibit'
 const a=voyage.find(a=>a.lesson===p.art.base)
 return a&&'motion' in a?a.motion:({4:'float',5:'float',6:'glow',7:'sway',8:'glow',9:'house',10:'jump',11:'portrait',12:'spark'} as Record<number,string>)[p.art.base]
})
const wings=computed(()=>motion.value==='wings')
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const clock=computed(()=>reduced?1:p.time)
const flight=computed(()=>{
 const t=clock.value,q=Math.sin(Math.PI*t),s=Math.sin(4*Math.PI*t)
 let x=0,y=0,a=0,k=1
 switch(motion.value){
   case 'wings':case 'fly':x=10*s;y=-12*q;a=6*s;break
   case 'coach':case 'ride':x=-20*(1-ease(t*1.65));y=-Math.abs(s)*1.5;a=2*s;break
   case 'run':x=-21*(1-ease(t*1.7));y=-7*Math.abs(s);a=s*6;break
   case 'launch':x=11*q;y=24*(1-ease(t*2))-16*q;a=q*14;k=.72+.28*ease(t);break
   case 'jump':case 'dance':case 'alien':y=-15*Math.abs(s);a=10*s;break
   case 'planet':case 'spin':a=34*s;k=1-.13*q;break
   case 'dress':case 'sway':case 'fairy':case 'fan':a=11*s;x=4*s;break
   case 'grow':case 'sun':k=.48+.52*ease(t*1.6);y=(1-k)*31;break
   case 'fall':y=-23*(1-t);x=8*s;a=17*s;break
   case 'float':x=9*s;y=-5*q;a=5*s;break
   case 'portrait':k=1+.05*q;a=4*s;break
 }
 return {transform:'translate('+x+'%,'+y+'%) rotate('+a+'deg) scale('+k+')'}
})
const wingAngle=computed(()=>Math.round(54*(Math.sin(clock.value*8*Math.PI)**2)))
// Render the unmodified ink once, including eraser cuts and flood fills.
// Only the scene transforms depend on the audio clock. Never change Art.
watchPostEffect(()=>{
 const parts=puppet.value?.querySelectorAll('canvas')
 if(p.art.photo||p.art.base<4||!parts?.length)return
 const paper=document.createElement('canvas')
 paper.width=1200;paper.height=900
 drawInk(paper,p.art.ops,p.art.cursor)
 for(const c of parts){
   const ctx=c.getContext('2d')!
   ctx.clearRect(0,0,c.width,c.height)
   ctx.drawImage(paper,-Number(c.dataset.start||0),0)
 }
})
const ranges=computed(()=>wings.value?[[0,560],[560,80],[640,560]]:[[0,1200]])
const flecks=computed(()=>{
 const kind=motion.value,t=clock.value
 return Array.from({length:20},(_,i)=>{
   const v=(i*.207+t*(kind==='rain'?2:1))%1
   let x=(i*317)%1000,y=760-v*820
   if(kind==='steam'){x=445+52*Math.cos(i)+18*Math.sin(12*v);y=278-257*v}
   if(kind==='rain')y=v*810-32
   if(kind==='launch'){x=500+65*Math.sin(i);y=490+v*267}
   if(kind==='rainbow'){x=158+692*v;y=515-362*Math.sin(Math.PI*v)+i%4*17}
   if(kind==='spark'||kind==='glow'||kind==='house'){x=500+Math.cos(i*4.2)*(100+v*345);y=333+Math.sin(i*4.2)*(115+v*240)}
   if(kind==='exhibit'){x=i%2?976:24;y=750-v*750}
   return {x,y,v}
 })
})
</script>
<template>
 <Picture v-if="art.photo||art.base<4" :art="art"/>
 <div v-else class="scene-ink" :aria-label="art.title">
  <div v-if="motion==='exhibit'" class="mat"/>
  <VoyageCard v-else :lesson="art.base" :time="clock" backdrop/>
  <div class="puppet" ref="puppet" :style="flight">
   <canvas v-for="([start,w],i) of ranges" :key="start" :data-start="start" :width="w" height="900"
    :style="{left:start/12+'%',width:w/12+'%',transformOrigin:i===0?'right center':'left center',transform:wings?'rotateY('+[wingAngle,0,-wingAngle][i]+'deg)':'none'}"/>
  </div>
  <svg class="flecks" viewBox="0 0 1000 750" aria-hidden="true">
   <g v-for="(f,i) of flecks" :key="i" :transform="'translate('+f.x+' '+f.y+')'" :opacity=".84*Math.sin(f.v*Math.PI)">
    <path v-if="motion==='rain'" d="M0 0l-12 32" stroke="#418ce4" stroke-width="6" stroke-linecap="round"/>
    <path v-else-if="motion==='steam'" d="M0 0q-28 -27 0 -60" stroke="#fff" stroke-width="10" fill="none"/>
    <path v-else d="M0 -16Q3 -3 15 0Q3 3 0 16Q-3 3 -15 0Q-3 -3 0 -16" :fill="['#ffe667','#ff9bac','#fff','#8ce5db'][i%4]"/>
   </g>
  </svg>
 </div>
</template>
<style scoped>
.mat{position:absolute;inset:0;background:#fffcf3}
.scene-ink,.puppet,.flecks{position:absolute;inset:0;width:100%;height:100%;overflow:hidden}
.scene-ink{pointer-events:none}
.puppet{perspective:900px;overflow:visible;filter:drop-shadow(2px 3px 0 #ffffffae) drop-shadow(0 5px 6px #25184324)}
.puppet canvas{position:absolute;inset-block:0;height:100%;backface-visibility:hidden}
</style>
