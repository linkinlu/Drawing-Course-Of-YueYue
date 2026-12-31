<script setup lang="ts">
import {dialogue as lines} from '../../../content/common/dialogue.ts'
import {useReader} from '../../runtime/playback/reader.ts'
import {watch,ref,computed,shallowRef,onMounted,onUnmounted} from 'vue'
import {House,X,Play,Trash2,Plus,Pencil,RefreshCw,Download,Check} from 'lucide-vue-next'
import {begin,detach,findArt,newArt,touch,completed,changeSurface,pos,resumeTablet,type Art,type Session} from '../../domain/session/model.ts'
import {catalog,packFor,lookup,chapterURLs,type Mode,type Lesson} from '../../../content/lessons/catalog.ts'
import {loadChapter,hasChapter} from '../../application/creation/chapter.ts'
import {inspect} from '../../domain/course/validate.ts'
import {libraryPort} from '../../adapters/preview/library.ts'
import {useLibrary} from '../../application/creation/library.ts'
import PictureRoom from '../screens/pictures/PictureRoom.vue'
import {pictureById} from '../../../content/pictures/catalog.ts'
import Home from '../screens/home/Home.vue'
import Ocean from '../components/Ocean.vue'
import Workspace from '../screens/classroom/Workspace.vue'
import Family from '../screens/family/Family.vue'
import GrowthBook from '../components/GrowthBook.vue'
import AlbumShelf from '../components/AlbumShelf.vue'
import Picture from '../components/Picture.vue'
const modeKey='mili.mode'
const mode=ref<Mode>('tablet')
try{if(localStorage.getItem(modeKey)==='paper')mode.value='paper'}catch{/* private session */}
function remember(value:Mode){
 mode.value=value
 try{localStorage.setItem(modeKey,value)}catch{/* still remembered until reload */}
}
const lib=useLibrary(libraryPort('family'))
const {book,ready,load,transact,error,dirty,flush,blocking}=lib
const locked=chapterURLs.length?[]:catalog.filter(p=>!inspect(p).playable).map(p=>p.lesson)
const fetching=ref<Lesson>(),loadFailed=ref(false)
let request:AbortController|undefined,retry:(()=>void)|undefined
function dismissLoad(){
 request?.abort()
 request=undefined;fetching.value=undefined;loadFailed.value=false
}
async function prepare(n:Lesson,again:()=>void){
 if(request)return false
 const controller=request=new AbortController()
 fetching.value=n;loadFailed.value=false;retry=again
 const timer=window.setTimeout(()=>controller.abort(),15000)
 try{
  await loadChapter(n,controller.signal)
  if(request!==controller)return false
  fetching.value=undefined
  return true
 }catch{
  if(request===controller)loadFailed.value=true
  return false
 }finally{
  clearTimeout(timer)
  if(request===controller)request=undefined
 }
}
onUnmounted(dismissLoad)
const initialPicture=ref('')
type Page='pictures'|'home'|'map'|'lesson'|'studio'|'gallery'
const page=ref<Page>('home'),modal=ref(''),lesson=ref<Lesson>(1),sid=ref(''),artId=ref('')
const studio=shallowRef<Art>()
const chosen=computed(()=>findArt(book.value,artId.value))
const resumes=computed(()=>book.value.sessions.filter(s=>s.lesson===lesson.value&&s.mode===mode.value&&!completed(s)))
const filter=ref('全部')
const groups=['全部','成长记','故事绘本','课堂','看图学画','自由创作','未完成']
const openChapter=ref<number>()
function openBook(n:number){
 navigate('gallery')
 openChapter.value=n
 filter.value='故事绘本'
}
const gallery=computed(()=>book.value.works)
const works=computed(()=>gallery.value.filter(a=>filter.value==='全部'||filter.value===(a.picture?'看图学画':a.kind==='free'?'自由创作':'课堂')||filter.value==='未完成'&&!a.finished))
function navigate(to:Page|'family'){
 if(to==='family'){modal.value='family';return}
 modal.value='';page.value=to
 if(to==='pictures')initialPicture.value=''
 if(to==='gallery'){filter.value='全部';openChapter.value=undefined}
 if(to==='studio')studio.value=newArt(0,'自由创作')
}
function choose(n:Lesson){
 if(blocking.value)return
 lesson.value=n
 if(resumes.value.length)modal.value='resume'
 else void start(n)
}
async function start(n:Lesson,entry:Session['entry']='direct'){
 if(locked.includes(n)){modal.value='missing';return}
 if(entry==='next'){
   const current=book.value.sessions.find(s=>s.lesson===n&&s.mode===mode.value&&!completed(s))
   if(current){await resume(current.id);return}
 }
 if(!hasChapter(n)&&!await prepare(n,()=>start(n,entry)))return
 const s=begin(n,mode.value,entry)
 if(await transact(b=>touch(b,s))){sid.value=s.id;navigate('lesson')}
}
async function switchMode(value:Mode){
 const src=book.value.sessions.find(s=>s.id===sid.value)
 if(!src||src.result||blocking.value||src.mode===value)return
 const old=book.value.sessions.find(s=>s.lesson===src.lesson&&s.mode===value&&!s.result&&!completed(s))
 if(old){await resume(old.id);return}
 const fresh=changeSurface(src,value)
 if(await transact(b=>touch(b,fresh))){
   remember(value)
   sid.value=fresh.id
 }
}
async function resume(id:string,tabletDraft=false){
 const src=book.value.sessions.find(x=>x.id===id)
 if(!src||completed(src)||locked.includes(src.lesson)||src.version!==packFor(src.lesson).version){modal.value='missing';return}
 if(!hasChapter(src.lesson)&&!await prepare(src.lesson,()=>resume(id,tabletDraft)))return
 if(await transact(b=>{
  const s=b.sessions.find(x=>x.id===id)!
  if(tabletDraft)resumeTablet(s)
  touch(b,s)
 })){remember(tabletDraft?'tablet':src.mode);sid.value=id;navigate('lesson')}
}
const picture=ref<InstanceType<typeof Picture>>()
const suggestions=['🌈 彩虹的旅行','⭐ 星星的秘密','🌸 花朵的梦','🐾 我的好朋友','🍰 甜甜的一天','🦕 恐龙的家']
const title=ref(''),renaming=ref(false),exporting=ref(false),exportError=ref(false)
const reader=useReader()
watch([page,modal,filter],([to,m,tab],[from])=>{
 reader.silence()
 if(to==='gallery'&&tab==='故事绘本'){
   if(openChapter.value===undefined&&gallery.value.some(a=>!a.picture&&a.kind!=='free'&&a.finished))reader.say(lines.VB01.text)
   return
 }
 const prompt=m==='resume'?'UV14':m==='view'?'UV13':!m&&to==='gallery'&&from!==to?(from==='studio'?'G14':'UV12'):''
 if(prompt)reader.say(lines[prompt].text)
})
watch(error,e=>{if(e&&ready.value)reader.say(lines.G15.text)})
function view(a:Art){
 artId.value=a.id;title.value=a.title;renaming.value=false;exportError.value=false;modal.value='view'
}
async function rename(){
 const name=title.value.trim(),id=artId.value
 if(!name||name.length>32||blocking.value)return
 if(await transact(b=>{
   b.works=b.works.map(a=>a.id===id?{...a,title:name,updated:Date.now(),rev:a.rev+1}:a)
 }))renaming.value=false
}
async function savePicture(){
 if(exporting.value||!picture.value||!chosen.value)return
 exporting.value=true;exportError.value=false
 const name=chosen.value.title.replace(/[<>:"/\\|?*]/g,'_')
 try{
   const photo=chosen.value.photo
   const url=photo||URL.createObjectURL(await picture.value.png())
   const link=document.createElement('a')
   link.href=url;link.download=name+(photo?'.jpg':'.png')
   document.body.appendChild(link);link.click();link.remove()
   if(!photo)window.setTimeout(()=>URL.revokeObjectURL(url),60000)
 }catch{exportError.value=true}
 finally{exporting.value=false}
}
async function edit(){
 let a=chosen.value!
 if(a.kind==='photo')return
 if(a.picture&&!a.finished&&(pictureById(a.picture)||book.value.pictures?.some(p=>p.id===a.picture))){
   remember('tablet')
   navigate('pictures')
   initialPicture.value=a.picture
   return
 }
 if(a.kind==='class'&&a.finished){
   a={...newArt(a.base,a.title+' · 新画'),ops:a.ops.slice(0,a.cursor),cursor:a.cursor,source:a.id}
 }else if(a.kind==='class'){
   const s=book.value.sessions.find(x=>x.id===a.session)!
   if(!completed(s)){await resume(s.id,true);return}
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
 <template v-if="ready">
  <Home v-if="page==='home'||page==='map'" :map="page==='map'" :mode="mode" :disabled="blocking" @mode="remember" :book="book" :locked="locked" @page="navigate" @open="choose" @resume="resume"/>
  <PictureRoom v-else-if="page==='pictures'" :lib="lib" :mode="mode" :initial="initialPicture" @mode="remember" @leave="navigate"/>
  <Workspace v-else-if="page==='lesson'||page==='studio'" :key="page==='lesson'?sid:studio!.id" :lib="lib" :sid="page==='lesson'?sid:undefined" :studio="page==='studio'?studio:undefined" @leave="navigate" @mode="switchMode" @album="openBook" @next="(n,alt)=>start(n,alt?'alternate':'next')"/>
  <template v-else>
    <header><button class="round" aria-label="回首页" @click="navigate('home')"><House/></button><div class="heading"><span>{{gallery.length}} 件</span>我的画廊</div>
     <div class="head-right"><button class="round" aria-label="新建画作" @click="navigate('studio')"><Plus/></button></div>
    </header>
    <div class="filters"><button v-for="name of groups" :key="name" :aria-pressed="name===filter" @click="openChapter=undefined;filter=name">{{name}}</button></div>
    <GrowthBook v-if="filter==='成长记'" :book="book" @view="view"/>
    <AlbumShelf v-else-if="filter==='故事绘本'" :works="gallery" :sessions="book.sessions" :start="openChapter" @map="navigate('map')" @close="openChapter=undefined"/>
    <div class="gallery" v-else-if="works.length">
      <button v-for="a in works" :key="a.id" @click="view(a)">
       <div><Picture :art="a" small/></div>
       <strong>{{a.title}}</strong><small>{{a.finished?(a.picture?(a.photo?'看图学画 · 纸上':'看图学画'):a.kind==='class'?'课堂原作':a.kind==='photo'?'纸上画':a.source?'再创作':'自由创作'):'未完成'}} · {{new Date(a.updated).toLocaleDateString()}}</small>
      </button>
    </div>
    <div v-else class="vacant"><h2>这里还没有画</h2><button class="action primary" @click="navigate('studio')"><Pencil/>去画一张</button></div>
  </template>
  <div v-if="fetching" class="shade">
   <section role="dialog" aria-live="polite">
    <h2>{{loadFailed?'这章还没准备好':'正在打开第 '+fetching+' 课…'}}</h2>
    <p v-if="loadFailed">请联网重试，或先画一节已离线保存的课。你的画稿还在。</p>
    <button v-if="loadFailed" class="primary" @click="retry?.()">重新加载</button>
    <button @click="dismissLoad">返回</button>
   </section>
  </div>
  <Family v-else-if="modal==='family'||modal==='transfer'" :lib="lib" :transfer="modal==='transfer'" @close="modal=''"/>
  <div v-else-if="modal" class="shade" @click.self="!blocking&&(modal='')">
    <section role="dialog">
     <button class="dismiss" aria-label="关闭" :disabled="blocking" @click="modal=''"><X/></button>
     <template v-if="modal==='resume'">
       <h2>{{packFor(lesson).title}} · {{mode==='paper'?'纸上画':'平板画'}}</h2>
       <p>{{packFor(lesson).objective}}</p>
       <button v-for="s of resumes" :key="s.id" :disabled="blocking" @click="resume(s.id)"><Play/>继续 · {{lookup(packFor(s.lesson),pos(s).scene)?.title||'查看进度'}}</button>
       <p>重新开始会保留之前的画和进度。</p>
       <button class="primary" :disabled="blocking" @click="start(lesson)"><Plus/>重新开始</button>
     </template>
     <template v-else-if="modal==='view'&&chosen">
       <form class="naming" v-if="renaming" @submit.prevent="rename">
        <input v-model="title" aria-label="作品名字" maxlength="32" placeholder="画叫什么名字？"/>
        <button class="primary" aria-label="保存名字" :disabled="blocking||!title.trim()"><Check/></button>
        <button type="button" aria-label="取消改名" @click="renaming=false"><X/></button>
        <div class="title-choices">
         <button v-for="item in suggestions" :key="item" type="button" :aria-pressed="title===item" @click="title=item">{{item}}</button>
        </div>
       </form>
       <button class="name" v-else aria-label="修改作品名字" @click="title=chosen.title.slice(0,32);renaming=true">{{chosen.title}} <Pencil/></button>
       <div class="art"><Picture ref="picture" :art="chosen"/></div>
       <p role="alert" v-if="exportError">图片没存好，请再试一次。</p>
       <button :disabled="exporting||blocking" @click="savePicture"><Download/>{{exporting?'正在保存':'保存图片'}}</button>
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
 <div class="notice" role="alert" v-if="error">{{error}} <button v-if="!ready||dirty()" @click="ready?flush():load()"><RefreshCw/>重试</button><button v-if="ready&&modal!=='family'&&modal!=='transfer'" @click="modal='transfer';error=''">保存备份</button><button v-if="ready" @click="error=''">知道了</button></div>
</main>
</template>
<style scoped>
.naming{display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:center;gap:.4em;padding-right:2em}
.naming button{width:auto;font-size:16px;min-height:44px;margin:0;padding:.45em .6em}
.title-choices{grid-column:1/-1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;margin-bottom:.65em}
.title-choices button{background:#ffefd6;color:#75451b;font-size:clamp(13px,2.5vw,16px)}
.title-choices button[aria-pressed=true]{box-shadow:inset 0 0 0 3px #098879;background:#e0fff4}
.naming input{width:100%;min-width:0;font:inherit;border:2px solid #8ad8c2;border-radius:15px;padding:.65em;color:#183957}
.gallery strong,.shade .name{overflow-wrap:anywhere;white-space:normal;max-width:100%}
.shade .name{background:transparent;max-width:88%;font-size:1.12em}
.shade .name svg{flex-shrink:0;color:#147e79}
</style>
