<script setup lang="ts">
import {useReader} from '../../runtime/playback/reader.ts'
import {lines} from '../../../content/common/lines.ts'
import {ref,computed,watch,shallowRef,onMounted,onUnmounted} from 'vue'
import {House,X,Tablet,FileImage,Play,Trash2,Plus,Pencil,RefreshCw} from 'lucide-vue-next'
import {begin,detach,findArt,newArt,touch,current,type Art,type Session} from '../../domain/session/model.ts'
import {catalog,packFor,type Lesson,type Mode} from '../../../content/lessons/catalog.ts'
import {inspect} from '../../domain/course/validate.ts'
import {libraryPort} from '../../adapters/preview/library.ts'
import {useLibrary} from '../../application/creation/library.ts'
import Home from '../screens/home/Home.vue'
import Ocean from '../components/Ocean.vue'
import Workspace from '../screens/classroom/Workspace.vue'
import Family from '../screens/family/Family.vue'
import Picture from '../components/Picture.vue'
const sandbox=location.hash==='#restore'
const lib=useLibrary(libraryPort(sandbox?'check':'family'))
const {book,ready,load,transact,error,dirty,flush,blocking}=lib
const locked=catalog.filter(p=>!inspect(p).playable).map(p=>p.lesson)
type Page='home'|'map'|'lesson'|'studio'|'gallery'
const page=ref<Page>('home'),modal=ref(''),lesson=ref<Lesson>(1),sid=ref(''),artId=ref('')
const studio=shallowRef<Art>()
const chosen=computed(()=>findArt(book.value,artId.value))
const resumes=computed(()=>book.value.sessions.filter(s=>s.lesson===lesson.value&&!s.finished))
const filter=ref('全部')
const groups=['全部','课堂','自由创作','纸上作品','未完成']
const works=computed(()=>book.value.works.filter(a=>filter.value==='全部'||filter.value===groups[({class:1,free:2,photo:3})[a.kind]]||filter.value==='未完成'&&!a.finished))
function navigate(to:Page|'family'){
 if(to==='family'){modal.value='family';return}
 modal.value='';page.value=to
 if(to==='gallery')filter.value='全部'
 if(to==='studio')studio.value=newArt(0,'自由创作')
}
const choice=useReader()
watch(modal,m=>m==='mode'?choice.say(lines.G01.text):choice.silence())
function choose(n:Lesson){lesson.value=n;modal.value='mode'}
async function start(n:Lesson,mode:Mode,entry:Session['entry']='direct'){
 if(locked.includes(n)){modal.value='missing';return}
 const s=begin(n,mode,entry)
 if(await transact(b=>touch(b,s))){sid.value=s.id;navigate('lesson')}
}
async function resume(id:string,tablet=false){
 const src=book.value.sessions.find(x=>x.id===id)
 if(!src||src.finished||locked.includes(src.lesson)||src.version!==packFor(src.lesson).version){modal.value='missing';return}
 if(await transact(b=>{
  const s=b.sessions.find(x=>x.id===id)!
  if(tablet&&!s.result&&s.positions.tablet)s.mode='tablet'
  touch(b,s)
 })){sid.value=id;navigate('lesson')}
}
function view(a:Art){artId.value=a.id;modal.value='view'}
async function edit(){
 let a=chosen.value!
 if(a.kind==='photo')return
 if(a.kind==='class'&&a.finished){
   a={...newArt(a.base,a.title+' · 新画'),ops:a.ops.slice(0,a.cursor),cursor:a.cursor,source:a.id}
 }else if(a.kind==='class'){
   const s=book.value.sessions.find(x=>x.id===a.session)!
   if(!s.finished){await resume(s.id,true);return}
   if(!await transact(b=>detach(b,a.id)))return
   a=findArt(book.value,a.id)!
 }
 navigate('studio');studio.value=a
}
async function remove(){
 if(await transact(b=>{
   const a=findArt(b,artId.value)!
   if(!a.source||a.kind!=='free'||b.works.some(w=>w.source===a.id))throw Error()
   b.works=b.works.filter(w=>w.id!==a.id)
 }))modal.value=''
}
function unload(e:BeforeUnloadEvent){if(dirty()||blocking.value){e.preventDefault();e.returnValue=''}}
onMounted(()=>{window.addEventListener('beforeunload',unload);void load()})
onUnmounted(()=>window.removeEventListener('beforeunload',unload))
</script>
<template>
<main class="web" :aria-busy="blocking">
 <Ocean/>
 <span class="area-tag" v-if="sandbox">独立恢复区</span>
 <template v-if="ready">
  <Home v-if="page==='home'||page==='map'" :map="page==='map'" :book="book" :locked="locked" @page="navigate" @open="choose" @resume="resume"/>
  <Workspace v-else-if="page==='lesson'||page==='studio'" :key="page==='lesson'?sid:studio!.id" :lib="lib" :sid="page==='lesson'?sid:undefined" :studio="page==='studio'?studio:undefined" @leave="navigate" @next="(n,m,alt)=>start(n,m,alt?'alternate':'next')"/>
  <template v-else>
    <header><button class="round" aria-label="回首页" @click="navigate('home')"><House/></button><div class="heading"><span>{{book.works.length}} 件</span>我的画廊</div>
     <div class="head-right"><button class="round" aria-label="新建画作" @click="navigate('studio')"><Plus/></button></div>
    </header>
    <div class="filters"><button v-for="name of groups" :key="name" :aria-pressed="name===filter" @click="filter=name">{{name}}</button></div>
    <div class="gallery" v-if="works.length">
      <button v-for="a in works" :key="a.id" @click="view(a)">
       <div><Picture :art="a" small/></div>
       <strong>{{a.title}}</strong><small>{{a.finished?(a.kind==='class'?'课堂原作':a.source?'再创作':a.photo?'纸上作品':'自由创作'):'未完成'}} · {{new Date(a.updated).toLocaleDateString()}}</small>
      </button>
    </div>
    <div v-else class="vacant"><h2>这里还没有画</h2><button class="action primary" @click="navigate('studio')"><Pencil/>去画一张</button></div>
  </template>
  <Family v-if="modal==='family'" :lib="lib" :sandbox="sandbox" @close="modal=''"/>
  <div v-else-if="modal" class="shade" @click.self="!blocking&&(modal='')">
    <section role="dialog">
     <button class="dismiss" aria-label="关闭" :disabled="blocking" @click="modal=''"><X/></button>
     <template v-if="modal==='mode'">
       <h2>{{packFor(lesson).title}}</h2>
       <p>{{packFor(lesson).objective}}</p>
       <button v-for="s of resumes" :key="s.id" :disabled="blocking" @click="resume(s.id)"><Play/>继续 · {{current(s)?.title||'查看进度'}} · {{s.mode==='paper'?'纸上':'平板'}}</button>
       <p>{{resumes.length?'另开一张画纸，之前的进度会保留。':'今天想在哪里画？'}}</p>
       <button class="primary" :disabled="blocking" @click="start(lesson,'tablet')"><Tablet/>平板上画</button>
       <button :disabled="blocking" @click="start(lesson,'paper')"><FileImage/>纸上跟画</button>
     </template>
     <template v-else-if="modal==='view'&&chosen">
       <h2>{{chosen.title}}</h2><div class="art"><Picture :art="chosen"/></div>
       <p v-if="chosen.source">来自《{{findArt(book,chosen.source)?.title}}》 · 原作已保留</p>
       <button v-if="chosen.kind!=='photo'" :disabled="blocking" @click="edit"><Pencil/>{{chosen.kind==='class'&&chosen.finished?'接着创作':'继续画'}}</button>
       <button v-if="chosen.source" @click="modal='remove'"><Trash2/>移除副本</button>
     </template>
     <template v-else-if="modal==='remove'">
       <h2>移除这张副本？</h2><p>课堂原作会保留。副本移除后无法撤销。</p>
       <button @click="modal='view'">留着</button><button :disabled="blocking" @click="remove">确认移除</button>
     </template>
     <template v-else><h2>这节课暂时打不开</h2><p>课程文件缺失或版本不一致。原画已保留，可以先看其他课。</p></template>
    </section>
  </div>
 </template>
 <div class="notice" role="alert" v-if="error">{{error}} <button v-if="!ready||dirty()" @click="ready?flush():load()"><RefreshCw/>重试</button><button v-if="ready&&modal!=='family'" @click="modal='family';error=''">导出</button><button v-if="ready" @click="error=''">知道了</button></div>
</main>
</template>
