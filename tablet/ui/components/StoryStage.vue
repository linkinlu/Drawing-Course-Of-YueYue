<script setup lang="ts">
import {computed,ref,onUnmounted} from 'vue'
import {ease,clamp} from '../../domain/course/pencil.ts'
import type {Art,Outcome} from '../../domain/session/model.ts'
import Seascape from './Seascape.vue'
import BubbleBoat from './BubbleBoat.vue'
import Kitten from './Kitten.vue'
import Actor from './Actor.vue'
import {Hand} from 'lucide-vue-next'
import BaseArt from './BaseArt.vue'
import Trail from './Trail.vue'
import Picture from './Picture.vue'
const p=defineProps<{id:string;cue:string;time:number;index:number;progress:number;output?:Art;kind?:Outcome;paused:boolean}>()
const emit=defineEmits<{tap:[];seek:[id:string]}>()
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const still=ref(reduce.matches)
function motion(){still.value=reduce.matches}
reduce.addEventListener?.('change',motion)
onUnmounted(()=>reduce.removeEventListener?.('change',motion))
const f=computed(()=>still.value?1:p.time)
const t=computed(()=>p.index+f.value)
const drift=computed(()=>still.value?0:Math.sin(t.value*8))
const acting=computed(()=>({cue:p.cue,time:f.value,paused:p.paused}))
const targets=computed(()=>{
 switch(p.id){
   case '1-01':return [{label:'找找帽子里的船票',cue:'A02',x:48,y:30}]
   case '2-01':return [{label:'听听糖糖的心愿',cue:'B03',x:72,y:61}]
   case '3-01':return [{label:'小椅子留给谁',cue:'C03',x:69,y:72}]
   case '3-02':return [{label:'听糖糖猜小鱼',cue:'C04',x:18,y:51},{label:'听米粒猜恐龙',cue:'C05',x:82,y:51}]
   case '3-03':return [{label:'再看侧边两笔',cue:'C08',x:28,y:52},{label:'再看头顶两笔',cue:'C09',x:72,y:52}]
   case '3-09':return [{label:'回忆小胡须',cue:'C24',x:20,y:50},{label:'回忆糖针',cue:'C25',x:50,y:50},{label:'听老师说结局',cue:'C26',x:80,y:50}]
   default:return []
 }
})
const entry=computed(()=>ease(t.value*1.8))
const arrival=computed(()=>p.id==='1-01'||p.id==='2-01')
const intro=computed(()=>p.id==='1-03'||p.id==='2-03')
const ending=computed(()=>['1-08','2-09','3-08'].includes(p.id))
const door=computed(()=>p.id==='3-08'?(p.kind==='oral'?.11:1)*ease((t.value-.33)*1.8):0)
const knock=computed(()=>[.04,.19,.27].map(at=>clamp((t.value-at)*6)))
const tapLabel=computed(()=>({'1-02':'看看','2-02':'再看糖针','3-02':'再敲一次'} as Record<string,string>)[p.id])
const stageStyle=computed(()=>{
 const fly=ease(t.value-1)
 if(p.id==='3-08')return {clipPath:'inset(0 '+(50-door.value*50)+'%)'}
 return {transform:'translate('+(-31*fly)+'%,'+(4*(1-entry.value))+'%) scale('+(1-.32*fly)+')'}
})
</script>
<template>
<div class="theatre" :class="{frozen:paused}">
 <Seascape :deep="id[0]==='3'||(id==='2-09'&&index===2)" :t="t"/>
 <div v-if="ending&&output" class="masterpiece" :style="stageStyle"><Picture :art="output"/></div>
 <svg class="action-stage" viewBox="0 0 1000 650" :aria-label="id+' 故事插画'">
  <g v-if="arrival">
   <BubbleBoat :rabbit="id==='2-01'" :x="150+230*(1-entry)-80*ease(t-1)" :y="22+drift*8" width="675" height="600" :t="t" v-bind="acting"/>
   <g v-if="id==='1-01'" :transform="'translate('+(796-332*(1-ease((t-1.13)*2.1)))+' '+(183+12*drift)+') rotate(12) scale('+(ease((t-1.13)*3)*1.05)+')'" stroke="#754e38" stroke-width="7" stroke-linejoin="round">
    <path d="M-90 -36l-86 -33 22 62 -22 55 86 -25" fill="#fc9465"/>
    <rect x="-115" y="-73" width="231" height="150" rx="23" fill="#ffedb4"/>
    <path :d="'M-110 -65L0 '+(14-118*ease((t-1.31)*5))+' 110 -65'" fill="#ffcc70"/>
    <g :transform="'translate(0 '+(-82*ease((t-1.43)*3))+')'">
     <rect x="-85" y="-47" width="170" height="96" rx="10" fill="#fff9dc" stroke="#337779"/>
     <Kitten x="-72" y="-48" width="144" height="100"/>
    </g>
    <path d="M-111 -41L0 14 112 -41V60Q112 76 92 76H-91Q-111 76 -111 56Z" fill="#ffdb81"/>
    <path d="M0 -4C-31 -39 -63 1 0 44C63 1 31 -39 0 -4" fill="#ff7e72"/>
   </g>
   <g v-else :transform="'translate(783 '+(350+320*(1-ease((t-.36)*2))+7*drift)+') rotate(5)'">
    <BaseArt :base="2" x="-282" y="-210" width="564" height="423"/>
   </g>
  </g>
  <g v-else-if="id==='1-02'">
   <Actor role="米粒" v-bind="acting" :x="-22+10*drift" y="63" width="522" height="522"/>
   <g :transform="'translate('+(741+124*(1-entry))+' 315) rotate('+(5-4*entry)+')'">
    <rect x="-220" y="-205" width="440" height="410" rx="36" fill="#fffbeb" stroke="#f5b758" stroke-width="13"/>
    <rect x="-200" y="-185" width="400" height="370" rx="29" fill="none" stroke="#edb066" stroke-width="5" stroke-dasharray="14 13"/>
    <Kitten x="-290" y="-216" width="580" height="435"/>
    <g v-if="cue==='A05'" stroke="#019b8e" stroke-width="7" fill="none" stroke-dasharray="12 10">
      <circle v-for="v in [-1,1]" :key="v" :cx="v*146" cy="0" :r="55+drift*4"/>
    </g>
   </g>
  </g>
  <g v-else-if="intro" :transform="'translate(500 325) rotate('+(-9*(1-entry))+') scale('+(.68+.32*entry)+')'">
    <rect x="-419" y="-301" width="838" height="602" rx="45" stroke="#f8c272" stroke-width="11" fill="#fffcf1"/>
    <BaseArt :base="id==='1-03'?1:2" x="-400" y="-300" width="800" height="600"/>
    <g v-if="id==='1-03'" stroke="#2cb5a8" fill="none" stroke-width="7" stroke-linecap="round">
     <path v-for="v in [-1,1]" :key="v" :transform="'scale('+v+' 1) translate('+8*drift+' 0)'" d="M185 0h83m-26 -22 26 22 -26 22"/>
    </g>
    <ellipse v-else cx="0" cy="-54" rx="260" ry="133" stroke="#f5a34c" stroke-dasharray="16 16" stroke-width="7" fill="#fff2a0" :fill-opacity=".19+.11*drift"/>
  </g>
  <g v-else-if="id==='2-02'">
   <Actor role="米粒" v-bind="acting" :x="49+drift*5" :y="14+drift*7" width="371" height="371"/>
   <Actor role="糖糖" v-bind="acting" x="589" :y="17-drift*6" width="365" height="365"/>
   <ellipse cx="500" cy="464" rx="398" ry="154" fill="#84d9db" stroke="#2a737e" stroke-width="8"/>
   <ellipse cx="500" cy="443" rx="398" ry="151" fill="#fff8e3" stroke="#2a737e" stroke-width="8"/>
   <ellipse cx="500" cy="443" rx="336" ry="110" fill="#fffdf5" stroke="#fad493" stroke-width="9"/>
   <g v-for="(at,i) in [.27,.57,.74]" :key="i" :transform="'translate('+(320+180*i)+' '+(445-550*(1-clamp((t-1-at+.19)/.19)**2))+') rotate('+([0,-40,90][i]+(1-ease((t-1-at+.19)/.19))*130)+')'">
    <path d="M-49 0h98" stroke-linecap="round" stroke-width="33" :stroke="['#fa715b','#219d98','#9c6cd5'][i]"/>
    <path d="M-43 -6h63" stroke-linecap="round" stroke-width="7" stroke="#fff" opacity=".5"/>
    <circle v-if="!still&&Math.abs(t-at-1.08)<.08" :r="65+clamp((t-at-1)*6)*32" fill="none" stroke="#e4a050" stroke-width="6"/>
   </g>
  </g>
  <g v-else-if="id==='3-01'" :transform="'translate('+(35*(1-entry))+' 0)'">
   <g stroke="#664343" stroke-width="9" stroke-linejoin="round">
    <g :transform="'translate('+ease((t-.9)*1.6)*100+' 0)'">
     <path d="M496 578V447H635V312Q677 279 698 321V474H528V578M674 470V578" fill="#f8b451"/>
     <ellipse cx="589" cy="445" rx="93" ry="22" fill="#ff8f86"/>
    </g>
    <Actor role="糖糖" v-bind="acting" x="62" y="69" width="330" height="330"/>
    <Actor role="米粒" v-bind="acting" :x="378+ease((t-.9)*1.6)*100" y="61" width="335" height="335"/>
    <path d="M181 579V420H500V579" stroke-width="30" fill="none"/>
    <rect x="109" y="382" width="474" height="68" rx="28" fill="#ff9d73"/>
    <BaseArt :base="2" x="215" y="170" width="346" height="257"/>
   </g>
  </g>
  <g v-if="ending&&!output&&id!=='3-08'" :transform="'translate('+(-130*ease(t-1))+' 0)'">
   <rect x="245" y="155" width="510" height="322" rx="40" fill="#fff4cb" stroke="#efb662" stroke-width="10"/>
   <path v-if="id==='1-08'" d="M500 209l37 71 78 12 -57 57 14 78 -72 -37 -72 37 14 -78 -57 -57 78 -12Z" fill="#ffba4e"/>
   <BaseArt v-else :base="2" x="241" y="106" width="518" height="388"/>
  </g>
  <g v-if="ending&&id!=='3-08'&&index>0">
   <BubbleBoat v-if="cue!=='B27'" :x="885-310*ease(t-1)" :y="167+drift*6+(id==='2-09'?312*ease(f):0)" width="419" height="373" :t="t" :rabbit="id==='2-09'" v-bind="acting"/>
   <svg v-else x="570" y="115" width="373" height="417" viewBox="0 274 477 476"><BaseArt :base="3" width="1000" height="750"/></svg>
   <g v-if="id==='1-08'" :transform="'translate(660 '+(108-144*(1-ease(f*5+index-1)))+') rotate(6)'">
    <rect width="261" height="106" rx="16" fill="#fff6d0" stroke="#edb859" stroke-width="8"/>
    <g v-for="(at,i) in [.04,.19,.27]" :key="i" :transform="'translate('+(49+81*i)+' 53) scale('+ease((t-at-1)*13)+')'">
     <circle r="31" fill="#fff" stroke="#e67956" stroke-width="5"/>
     <path d="M0 -21l8 14 15 2 -12 11 3 15 -14 -7 -14 7 3 -15 -12 -11 15 -2Z" fill="#e67956"/>
    </g>
   </g>
  </g>
  <g v-if="id==='3-02'||id==='3-08'">
   <g v-for="v in [1,-1]" :key="v" :transform="'translate('+(500+v*470*door)+' 0) scale('+v+' 1)'">
    <path d="M1 538L0 133Q101 37 164 161Q275 103 303 236Q393 264 353 369Q407 443 302 500L85 561Z" stroke="#915577" fill="#ffb1ae" stroke-width="10"/>
    <path d="M164 162Q117 360 35 514M302 236Q251 372 65 525M357 367Q277 455 104 528" fill="none" stroke="#ffe6ce" stroke-width="23" stroke-linecap="round"/>
    <circle cx="44" cy="395" r="24" fill="#ffe47b" stroke="#985f5c" stroke-width="6"/>
   </g>
   <circle v-for="(n,i) in knock" :key="i" cx="504" cy="342" :r="45+n*197" fill="none" stroke="#fff" stroke-width="12" :opacity="n>0?1-n:0"/>
   <g v-if="id==='3-02'">
    <g v-for="(x,i) in [181,823]" :key="x" :transform="'translate('+x+' 208) scale('+(ease((t-.45-i*.76)*3))+')'" stroke="#347684" stroke-width="6" stroke-linejoin="round">
     <circle r="132" fill="#fffdf0"/><circle cx="-39" cy="152" r="15" fill="#fffdf0"/>
     <g v-if="i===0">
      <path d="M-51 9L-89 34V-38L-49 -19" fill="#ffad57"/>
      <ellipse cy="-7" rx="69" ry="49" fill="#ff8580"/>
      <path d="M-42 35v43h43v-19h-17V36m29 0v42h44V59H39V36" fill="#ffcc4e"/>
      <circle cx="32" cy="-17" r="8" fill="#30596a"/>
     </g>
     <g v-else>
      <path d="M-70 12l-16 -42 24 3 -9 -42 32 12 10 -30 21 27" fill="#ffb077"/>
      <path d="M-94 34Q-60 40 -58 -11Q-52 -98 43 -48Q60 -37 54 -5Q125 23 33 41L32 69H0L-2 48H-30V69H-60V50Z" fill="#89de98"/>
      <circle cx="21" cy="-22" r="7" fill="#30596a"/>
     </g>
    </g>
    <Actor role="糖糖" v-bind="acting" x="34" :y="355+drift*5" width="278" height="278"/>
    <Actor role="米粒" v-bind="acting" x="687" :y="353-drift*6" width="282" height="282"/>
   </g>
  </g>
  <g v-if="id==='3-03'">
   <rect v-for="x in [65,511]" :key="x" :x="x" y="123" width="425" height="412" rx="35" fill="#fffaf0" stroke="#fff" stroke-width="10"/>
   <Trail name="sideLines" :under="['cards']" y="-45" width="1000" height="750" :fraction="still?(index===0?0:index===1?.5:1):progress" :playing="index>0&&index<3&&(time<1||index===1)" :still="index>0"/>
  </g>
  <g v-if="id==='3-09'">
   <g v-for="i in 3" :key="i" :transform="'translate('+(i*299-98)+' '+(330-(index===i-1?24:0))+') rotate('+((i-2)*6)+')'">
    <rect x="-134" y="-151" width="268" height="302" rx="28" fill="#fffdf1" stroke="#ffd486" stroke-width="8"/>
    <Actor v-if="i===1" role="米粒" v-bind="acting" x="-129" y="-132" width="258" height="258"/>
    <svg v-else-if="i===2" x="-144" y="-113" width="288" height="216" viewBox="0 0 1000 750"><BaseArt :base="2"/><Trail name="sprinkles" :fraction="1" :playing="false" still/></svg>
    <Actor v-else role="朵朵" v-bind="acting" :pose="index===2?'wave':'special'" x="-127" y="-128" width="254" height="254"/>
   </g>
  </g>
 </svg>
 <button v-if="tapLabel&&cue!=='A05'" class="tap" :aria-label="tapLabel==='看看'?'点船票找不同':tapLabel" @click="emit('tap')"/>
 <button v-for="target in targets" :key="target.cue" class="target" :aria-label="target.label" :class="{guesser:id==='3-02'}" :style="{left:target.x+'%',top:target.y+'%'}" @click="emit('seek',target.cue)">
   <Hand v-if="time>=.96&&cue!==target.cue&&!paused&&id!=='3-02'" fill="#ffdd83" aria-hidden="true"/>
 </button>
</div>
</template>
<style scoped>
.theatre,.action-stage,.tap{position:absolute;inset:0;width:100%;height:100%}
.masterpiece{position:absolute;inset:6% 16%;border:6px solid white;border-radius:16px;background:white;box-shadow:0 7px 0 #18668a42}
.theatre .masterpiece :deep(.picture){position:relative;width:100%;height:100%;animation:none}
.target{position:absolute;min-height:40px;min-width:48px;width:29%;height:50%;margin:-0.1% 0 0;translate:-50% -50%;border-radius:42%;align-items:end;justify-content:end}
.target.guesser{height:87%}
.target svg{color:#64462f;filter:drop-shadow(1px 2px white);animation:hintTap 1.3s ease 2}
@keyframes hintTap{50%{transform:translateY(-9px)}}
@media (min-aspect-ratio:2/1){.target{width:24%}}
</style>
