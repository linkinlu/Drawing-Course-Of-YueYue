<script setup lang="ts">
import {computed,ref,onMounted,nextTick,shallowRef} from 'vue'
import {House,Images,Star,Check,Play,Volume2,VolumeX,ImagePlus,Trash2} from 'lucide-vue-next'
import type {Mode} from '../../../../content/lessons/catalog.ts'
import {pictures,pictureById,type PictureGuide} from '../../../../content/pictures/catalog.ts'
import {pictureSpeech} from '../../../../content/pictures/narration.ts'
import type {useLibrary} from '../../../application/creation/library.ts'
import {useReader} from '../../../runtime/playback/reader.ts'
import ModePicker from '../../components/ModePicker.vue'
import PictureExample from './PictureExample.vue'
import PictureDesk from './PictureDesk.vue'
import PictureImport from './PictureImport.vue'
import {localGroup,localGuide,type LocalPicture} from '../../../domain/practice/imported.ts'
const props=defineProps<{lib:ReturnType<typeof useLibrary>;mode:Mode;initial:string}>()
const emit=defineEmits<{mode:[Mode];leave:['home'|'gallery']}>()
const {book,blocking,transact}=props.lib
const local=computed(()=>book.value.pictures?.map(localGuide)||[])
const all=computed(()=>[...local.value,...pictures])
const active=shallowRef(pictureById(props.initial)||local.value.find(p=>p.id===props.initial))
const category=ref(active.value?.category===localGroup?localGroup:'全部')
const groups=['全部',localGroup,...new Set(pictures.map(p=>p.category))]
const filtered=computed(()=>all.value.filter(p=>category.value==='全部'||p.category===category.value))
const importing=ref(false),removing=shallowRef<PictureGuide>()
function startImport(){
 voice.silence()
 importing.value=true
}
async function add(item:LocalPicture){
 if(!await transact(b=>{b.pictures=[item,...b.pictures||[]]}))return
 importing.value=false
 category.value=localGroup
 if(list.value)list.value.scrollTop=0
 open(localGuide(item))
}
async function remove(){
 const target=removing.value
 if(!target)return
 if(await transact(b=>{
  b.pictures=b.pictures?.filter(p=>p.id!==target.id)
  b.sketches={...b.sketches}
  delete b.sketches['tablet/'+target.id]
  delete b.sketches['paper/'+target.id]
  // Existing works keep their gallery entry. Drafts without a guide
  // can still be opened in the free studio.
 }))removing.value=undefined
}
const voice=useReader()
const {muted}=voice
const marks=computed(()=>{
 const map=new Map<string,string>()
 for(const p of all.value){
   const current=book.value.sketches?.[props.mode+'/'+p.id]
   const other=book.value.sketches?.[(props.mode==='paper'?'tablet':'paper')+'/'+p.id]
   if(current&&!current.done)map.set(p.id,'接着画')
   else if(current?.done||other?.done)map.set(p.id,'画过啦')
 }
 return map
})
const list=ref<HTMLElement>()
let offset=0
function open(p:PictureGuide){
 voice.silence()
 offset=list.value?.scrollTop||0
 active.value=p
}
async function back(){
 active.value=undefined
 await nextTick()
 if(list.value)list.value.scrollTop=offset
}
function sound(){
 voice.mute()
 if(!muted.value)voice.say(pictureSpeech.PIC01)
}
onMounted(()=>{if(!active.value)voice.say(pictureSpeech.PIC01)})
</script>
<template>
 <PictureDesk v-if="active" :key="active.id+'/'+mode" :lib="lib" :guide="active" :mode="mode" @mode="emit('mode',$event)" @back="back" @gallery="emit('leave','gallery')"/>
 <template v-else>
  <header class="picture-head">
   <div class="left"><button class="round" aria-label="回首页" @click="emit('leave','home')"><House/></button>
    <button class="round" :aria-label="muted?'打开声音':'关闭声音'" @click="sound"><VolumeX v-if="muted"/><Volume2 v-else/></button></div>
   <div class="heading"><span><Images/></span>看图学画</div>
   <ModePicker class="compact" :mode="mode" :disabled="blocking" @select="emit('mode',$event)"/>
  </header>
  <div class="filters categories">
   <button class="primary" :disabled="blocking" @click="startImport"><ImagePlus/>导入图片</button>
   <button v-for="name of groups" :key="name" :aria-pressed="category===name" @click="category=name">{{name}}</button>
  </div>
  <div class="vacant" v-if="!filtered.length">
   <p>把喜欢的图片变成一张临摹卡吧！</p>
   <button class="action primary" :disabled="blocking" @click="startImport"><ImagePlus/>选图或拍照</button>
  </div>
  <div ref="list" class="cards" :class="{portraits:category==='萌友头像'}">
   <div v-for="p of filtered" :key="p.id" class="tile">
   <button class="card" @click="open(p)">
    <div class="print" :style="{backgroundColor:p.tint}">
     <PictureExample :guide="p"/>
     <span v-if="marks.has(p.id)" class="ribbon"><Play v-if="marks.get(p.id)==='接着画'"/><Check v-else/>{{marks.get(p.id)}}</span>
    </div>
    <div class="label"><strong>{{p.title}}</strong><span>{{p.steps.length}} 步</span></div>
    <div class="stars" :aria-label="'难度 '+p.level+' 星'"><Star v-for="i in 3" :key="i" :fill="i<=p.level?'#ffc744':'#eee8de'" :stroke="i<=p.level?'#df9133':'#ddd6cb'"/></div>
   </button>
   <button v-if="category===localGroup" class="remove round" :aria-label="'移除'+p.title" @click="removing=p"><Trash2/></button>
   </div>
  </div>
  <PictureImport v-if="importing" :number="local.length+1" :disabled="blocking" @close="importing=false" @save="add"/>
  <div v-if="removing" class="shade">
   <section role="dialog" aria-modal="true">
    <h2>移除《{{removing.title}}》？</h2>
    <p>参考图、线稿和临摹进度会被移除。画廊里的画会保留，草稿可以在自由画室接着画。</p>
    <button :disabled="blocking" @click="removing=undefined">留着</button>
    <button :disabled="blocking" @click="remove">确认移除</button>
   </section>
  </div>
 </template>
</template>
<style scoped>
.left{display:flex;gap:1vw}.picture-head .mode-picker{justify-self:end}
.picture-head .heading span{display:flex}
.web .categories{gap:.65vw;margin-top:2vh;flex-shrink:0}
.tile{position:relative;min-width:0}
.tile .card{width:100%}
.tile .remove{position:absolute;right:6%;top:6%;color:#a94941}
.label strong{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.categories button{padding:.62em .95em;min-height:40px}
.cards{display:grid;overflow:auto;grid-template-columns:repeat(3,minmax(0,1fr));padding:2vh 2vw 5vh;gap:2vw;align-content:start;overscroll-behavior:contain}
.card{position:relative;display:block;border-radius:clamp(16px,2vw,30px);padding:clamp(8px,1vw,16px);background:#fffdf6;box-shadow:0 5px #35768155,0 12px 20px #28507716;text-align:left}
.print{position:relative;aspect-ratio:4/3;overflow:hidden;border-radius:inherit;background-image:radial-gradient(#ffffff85 1.5px,transparent 2px);background-size:18px 18px}
.print .example{background:#ffffffa1;border-radius:49% 51% 42% 58%/52% 41% 59% 48%;transform:scale(.91)}
.ribbon{position:absolute;top:6%;left:5%;display:flex;align-items:center;gap:.28em;background:#146f69;color:white;border-radius:3em;padding:.4em .75em;font-size:.86em}
.label{display:flex;justify-content:space-between;align-items:center;margin:.55em .22em .2em;gap:.4em}.label strong{font-size:1.28em}.label span{color:#23736c;white-space:nowrap}
.stars{display:flex;gap:.16em;margin:0 .26em .34em;font-size:.78em}
@media(max-aspect-ratio:1/1){.cards{grid-template-columns:repeat(2,minmax(0,1fr));gap:3vw}.label strong{font-size:1em}.categories button{padding:.4em .7em}}
@media(min-width:670px){.cards.portraits{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:550px){.picture-head .heading span{display:none}.picture-head .heading{padding:.55em;font-size:15px}.ribbon{font-size:11px}}
</style>
