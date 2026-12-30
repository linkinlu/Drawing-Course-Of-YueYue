<script lang="ts">
let welcomed=false
</script>
<script setup lang="ts">
import {useReader} from '../../../runtime/playback/reader.ts'
import {ref,computed,onMounted,onUnmounted,watch} from 'vue'
import {Volume2,VolumeX,Settings,Play,Map,Palette,ImagePlus,Images,House,ChevronLeft,ChevronRight,Check,Star} from 'lucide-vue-next'
import art from '../../../../content/art/home.webp'
import {catalog,packFor,type Mode,type Lesson} from '../../../../content/lessons/catalog.ts'
import {dialogue as lines} from '../../../../content/common/dialogue.ts'
import {completed,type Library} from '../../../domain/session/model.ts'
import {grades,studies} from '../../../../content/lessons/studies.ts'
import VoyageCard from '../../components/VoyageCard.vue'
import ModePicker from '../../components/ModePicker.vue'
import Picture from '../../components/Picture.vue'
const props=defineProps<{book:Library;mode:Mode;disabled:boolean;map:boolean;locked:number[]}>()
const emit=defineEmits<{open:[Lesson];mode:[Mode];page:['pictures'|'studio'|'gallery'|'map'|'home'|'family'];resume:[string]}>()
const done=(n:number)=>props.book.sessions.some(s=>s.lesson===n&&completed(s))
const recent=computed(()=>props.book.sessions.find(s=>s.mode===props.mode&&!completed(s)&&!props.locked.includes(s.lesson)))
const other=computed(()=>props.book.sessions.find(s=>s.mode!==props.mode&&!completed(s)&&!done(s.lesson)&&!props.locked.includes(s.lesson)))
const next=computed(()=>catalog.find(p=>!done(p.lesson)&&!props.locked.includes(p.lesson)))
const focus=computed(()=>recent.value?packFor(recent.value.lesson):other.value?packFor(other.value.lesson):next.value)
const chapter=ref(Math.floor(((focus.value?.lesson||1)-1)/10))
const selected=computed(()=>catalog.slice(10*chapter.value,10*chapter.value+10))
const pageTitle=computed(()=>focus.value?grades[Math.floor((focus.value.lesson-1)/10)]:'我的小画展')
const label=computed(()=>recent.value?'继续上课':!focus.value?'回顾课程':'开始第 '+focus.value.lesson+' 课')
function openChinese(){location.search='?chinese'}
function go(){
 clearNotice();reader.silence()
 if(recent.value)emit('resume',recent.value.id)
 else if(focus.value)emit('open',focus.value.lesson)
 else emit('page','map')
}
const say=ref('')
const reader=useReader()
const {available,muted}=reader
onMounted(()=>{
 if(!props.map&&!welcomed){
   welcomed=true
   reader.say((props.book.sessions.length?lines.UV15:lines.UI00).text)
 }
})
function sound(){
 if(muted.value||available.value)reader.mute()
 if(!muted.value)greet('UI00')
}
let timer=0
function clearNotice(){
 clearTimeout(timer)
 say.value=''
}
watch(()=>props.map,map=>{
 reader.silence();clearNotice()
 if(map){chapter.value=Math.floor(((focus.value?.lesson||1)-1)/10);reader.say(lines.UV15.text)}
})
watch(reader.reading,playing=>{if(!playing&&say.value&&!muted.value&&available.value)clearNotice()})
onUnmounted(()=>clearTimeout(timer))
function greet(id:string){
 reader.say(lines[id].text)
 say.value=lines[id].speaker+' · '+lines[id].text
 clearTimeout(timer);timer=window.setTimeout(clearNotice,reader.reading.value?12000:5000)
}
</script>
<template>
 <div v-if="!map" class="storybook">
  <button class="chinese-entry" @click="openChinese">学汉字</button>
  <ModePicker class="choose-mode" :mode="mode" :disabled="disabled" @select="emit('mode',$event)"/>
  <button class="round settings" aria-label="家长工具" @click="clearNotice();reader.silence();emit('page','family')"><Settings/></button>
  <button class="home-sound" :class="{round:available&&!muted}" :aria-label="muted?'打开声音':available?'关闭声音':'点我听声音'" @click="sound">
   <VolumeX v-if="muted"/><Volume2 v-else/><span v-if="!available||muted">{{muted?'打开声音':'点我听声音'}}</span>
  </button>
  <div class="cover">
   <div class="friends">
    <img :src="art" draggable="false" alt="朵朵老师、米粒和糖糖在海底画画"/>
    <button v-for="(name,i) in ['米粒','朵朵老师','糖糖']" :key="name" :aria-label="name" @click="greet(['UI02','UI01','UI03'][i])"/>
   </div>
   <div class="invite">
    <small><Star fill="#ffe17a"/>朵朵美术<Star fill="#ffe17a"/></small>
    <h1>{{pageTitle}}</h1>
    <div v-if="focus">第 {{focus.lesson}} 课 · {{focus.title}}</div>
    <div v-else>我的故事画册</div>
    <button class="primary" @click="go"><Play fill="currentColor"/>{{label}}</button>
   </div>
  </div>
  <div v-if="say" class="notice" @click="say=''">{{say}}</div>
  <nav><button @click="emit('page','map')"><Map/>全部课程</button><button @click="emit('page','pictures')"><ImagePlus/>看图学画</button><button @click="emit('page','studio')"><Palette/>自由画室</button><button @click="emit('page','gallery')"><Images/>我的画廊</button></nav>
 </div>
 <template v-else>
  <header><button class="round" aria-label="回首页" @click="emit('page','home')"><House/></button><div class="heading"><span>故事地图</span>第 {{chapter+1}} 站 · {{grades[chapter]}}</div><ModePicker class="compact map-mode" :mode="mode" :disabled="disabled" @select="emit('mode',$event)"/></header>
  <div class="routes">
   <div class="stops">
    <button v-for="(title,i) in grades" :key="title" :aria-pressed="chapter===i" @click="chapter=i">
      <span>{{i+1}}</span>{{title}}
    </button>
   </div>
   <div class="projects" :key="chapter">
    <button v-for="p of selected" :key="p.lesson" :class="{milestone:p.lesson%10===0}" :disabled="locked.includes(p.lesson)" @click="emit('open',p.lesson)">
     <div class="print">
      <Picture v-if="p.lesson<=3" :base="p.lesson"/><VoyageCard v-else :lesson="p.lesson"/>
      <span v-if="done(p.lesson)"><Check/></span>
      <small v-else-if="p.lesson%10===0"><Star fill="#ffdf73"/>小画展</small>
      <small v-else-if="recent?.lesson===p.lesson||next?.lesson===p.lesson">{{recent?.lesson===p.lesson?'续画':'推荐'}}</small>
     </div>
     <strong>{{p.lesson}} · {{p.title}}</strong>
     <em>{{locked.includes(p.lesson)?'请检查课包':p.lesson%10===0?'综合创作':studies[p.lesson-1].skill}} · {{p.lesson<4?'试一试':studies[p.lesson-1].steps[0].label}}</em>
    </button>
   </div>
  </div>
 </template>
</template>
<style scoped>
.routes{display:flex;flex:1;min-height:0;flex-direction:column;padding:1.5vh 3vw 3vh;gap:2vh}
.stops{display:flex;justify-content:center;gap:1vw;flex-wrap:wrap}
.stops button{display:flex;align-items:center;gap:.45em;font-size:clamp(13px,1.38vw,24px);padding:.5em .8em;border-radius:22px;background:#fffbee;box-shadow:0 4px #235c7036;color:#204956}
.stops button[aria-pressed=true]{background:#106c68;color:white}
.stops span,.print span{background:#ffe08d;display:grid;place-items:center;width:1.65em;height:1.65em;border-radius:50%;color:#734a2d}
.projects{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));grid-auto-rows:minmax(155px,1fr);flex:1;gap:2.4vh 1.6vw;min-height:0;overflow:auto;padding:.7vh .5vw 1.4vh}
.projects button{border:4px solid #fffdf6;border-radius:22px;background:#fffdf5;box-shadow:0 5px #18767169;padding:.4em .4em .6em;display:flex;flex-direction:column;align-items:center;gap:.32em;min-width:0;color:#244758;font-size:clamp(14px,1.42vw,26px)}
.projects .milestone{border-color:#ffba42;background:#fff2d2;box-shadow:0 5px #cc873b}
.print{width:100%;flex:1;min-height:0;position:relative;border-radius:14px;overflow:hidden;background:#f6e6c7}
.print :deep(.trip-card),.print :deep(.picture){position:absolute;inset:0}
.print small,.print span{position:absolute;top:.44em;left:.44em;display:flex;align-items:center;justify-content:center;background:#126e65;color:white}
.print small{padding:.22em .55em;border-radius:14px;font-size:.75em;gap:.3em}
.print .lucide{width:1em;height:1em}
.milestone small{background:#934c25}
.projects strong{line-height:1.25}.projects em{font-size:.77em;color:#406b70;font-style:normal}
@media(max-aspect-ratio:1/1){.projects{grid-template-columns:repeat(3,minmax(0,1fr));grid-auto-rows:minmax(170px,1fr)}.stops button{width:30%;justify-content:center;padding:.4em .2em}.routes{padding:1vh 1.4vw}}
@media(max-width:560px){.projects{grid-template-columns:repeat(2,minmax(0,1fr))}.stops button{font-size:12px}}

.chinese-entry{position:absolute;z-index:3;right:calc(3.5vw + max(50px,8vh));top:2.5vh;min-height:44px;padding:0 1em;background:#fff9df;border-radius:25px;color:#136d65;box-shadow:0 3px #196b7950}
@media(max-width:720px){.chinese-entry{right:2.5vw;top:calc(3vh + 54px)}}
.choose-mode{position:absolute;z-index:3;top:2vh;left:50%;transform:translateX(-50%)}
.map-mode{justify-self:end}
@media(max-aspect-ratio:1/1){.storybook .invite{top:calc(6vh + 26px);height:37%}.heading span{display:none}}
@media(max-height:530px) and (orientation:landscape){.storybook .invite{top:15%;height:82%;gap:1.6vh}}
.storybook{position:relative;flex:1;margin:max(-28px,min(-10px,-2.5vh)) -3vw max(-42px,min(-14px,-3.5vh));display:flex;flex-direction:column;isolation:isolate}
.home-sound{position:absolute;left:2.5vw;top:2.5vh;z-index:2}
.home-sound:not(.round){background:#fff9df;color:#154562;min-height:44px;border-radius:24px;padding:0 14px;box-shadow:0 3px #196b7950;font-size:clamp(14px,1.6vw,20px)}
.settings{position:absolute;right:2.5vw;top:2.5vh;z-index:2}
.cover{flex:1;position:relative;min-height:0}
.friends{position:absolute;width:min(57vw,92vh);height:100%;left:0;bottom:0;overflow:hidden;mask-image:linear-gradient(90deg,#000 88%,transparent)}
.friends img{height:147%;width:181%;object-fit:fill;position:absolute;top:0;left:0;pointer-events:none;mask-image:radial-gradient(ellipse 11% 13% at 55% 19%,transparent 35%,#000 63%),linear-gradient(#000 59%,transparent 68%);mask-composite:intersect;-webkit-mask-composite:source-in}
.friends button{position:absolute;left:1%;bottom:10%;width:32%;height:52%;border-radius:50%}
.friends button:nth-of-type(2){left:32%;bottom:36%}.friends button:last-child{left:64%}
.invite{position:absolute;right:2%;top:9%;width:48%;height:90%;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#123653;font-size:clamp(20px,2.6vw,55px);font-weight:900;gap:3.2vh}
.invite small{font-size:.58em;display:flex;align-items:center;gap:.65em;letter-spacing:.25em;color:#126462}
.invite small svg{width:1em;color:#fffce5}
h1{font-size:1.98em;letter-spacing:.01em;line-height:1.12;margin:0;text-shadow:0 4px #fffbdf,0 0 20px #fffeeb;font-weight:1000}
.invite button{font-size:1.07em;margin-top:1.2vh;letter-spacing:.08em;border-radius:3em;padding:.54em 1.28em;box-shadow:0 6px 0 #da8b1e,0 13px 20px #10445439!important}
nav{display:flex;justify-content:center;background:#fff3db;gap:1.8vw;position:relative;padding:4.5vh 3.5vw 5vh;border-radius:48% 46% 0 0/10% 10% 0 0;box-shadow:0 -6px #ffffff88}
nav button{flex:1;min-height:15vh;font-size:2.45vw;font-weight:900;gap:1vw;border:4px solid #fff7e6;border-radius:2.7vw;background:#c7f3d4;box-shadow:0 5px 0 #c5ad8990, inset 0 -5px #ffffff47}
nav button:nth-child(2){background:#ffd5b9}nav button:nth-child(3){background:#c6e8ff}nav button:nth-child(3) svg{color:#3376a4;fill:#f7f4df}nav button:last-child{background:#e1d4f8}
nav svg{width:2.25em;height:2.25em;stroke-width:1.7;fill:#fff8cb;transform:rotate(-9deg);color:#1c8986}
nav button:nth-child(2) svg{color:#b75a2a;fill:#ffed92}nav button:last-child svg{color:#7362b5;fill:#fff7d8}
.chapters{display:flex;justify-content:center;gap:1vw;margin-top:1.8vh}
.chapters button{gap:.4em;padding:.5em .85em;color:#25526a;background:#fffaf1;border-radius:2em;font-size:clamp(13px,1.75vw,26px);font-weight:800;min-height:44px}
.chapters .turn{min-width:44px;flex:0 0 44px;padding:0}
.chapters button:not(.turn){padding:.45em .58em;font-size:clamp(11px,1.6vw,24px)}
.chapters span{font-size:1.38em}
.chapters button[aria-pressed=true]{background:#ffdf73;box-shadow:0 4px #e89929}
@media(max-width:640px){.chapters button{flex-direction:column;flex:1;padding:4px 2px}}
.journey{flex:1;min-height:0;display:flex;gap:3%;align-items:center;justify-content:center;overflow:auto;padding:3vh 1vw 5vh}
.journey button{background:#fffdf6;flex-direction:column;width:min(30%,49vh);aspect-ratio:1/1.12;border-radius:2.5vw;box-shadow:0 7px #26759150;padding:1.2vw;gap:2vh;font-size:clamp(16px,2vw,38px);font-weight:800}
.journey button:nth-child(2){margin-top:8vh}
.journey strong,.journey small{display:flex;align-items:center}
.journey small{color:#097467;background:#daf4eb;font-size:.68em;border-radius:2em;padding:.4em 1em;gap:6px}
.journey .picture{flex:1;min-height:0;border-radius:1.3vw}
@media(max-aspect-ratio:1/1){
 .friends{width:100%;height:55%;mask-image:none;bottom:0}
 .friends img{width:181%;height:147%}
 .invite{width:100%;top:0;right:0;height:47%;gap:1.3vh;font-size:min(4.6vw,3.5vh)}
 .invite small{display:none}
 nav{padding:3vh 2vw}nav button{min-height:11vh;flex-direction:column;font-size:3.4vw;border-radius:4vw;border-width:2px}
 .journey{flex-direction:column;justify-content:flex-start;gap:2vh}
 .journey button{flex-direction:row;width:94%;aspect-ratio:3/1;min-height:18vh;border-radius:24px;padding:2vw;position:relative;gap:0}
 .journey button:nth-child(2){margin:0}.journey .picture{flex:none;width:40%}.journey small{position:absolute;top:15%;left:43%}.journey strong{margin-top:8%}
}
@media (orientation:landscape) and (max-height:540px){.storybook{margin:-6px -2vw -10px}}
@media(max-aspect-ratio:1/1){
.friends{mask-image:linear-gradient(transparent,#000 10%)}
}
</style>
