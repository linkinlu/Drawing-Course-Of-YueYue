<script setup lang="ts">
import {computed,ref,watch,onMounted,onUnmounted,nextTick,shallowRef} from 'vue'
import {House,Check,Expand,Shrink,ArrowRight,Scan,Lightbulb,RotateCw,Play,Pause,Tablet,FileImage,X,Pencil,Volume2,VolumeX} from 'lucide-vue-next'
import {packFor,type Mode,type Lesson} from '../../../../content/lessons/catalog.ts'
import {dialogue as lines,strokePrompt,turnPrompt} from '../../../../content/common/dialogue.ts'
import {advance,attempt,current,findArt,finish,newArt,pos,putArt,result,switchMode,touch,uid,type Session,type Art,type Library,type Outcome} from '../../../domain/session/model.ts'
import {append,type Stroke} from '../../../domain/drawing/paper.ts'
import {submit} from '../../../domain/practice/evaluate.ts'
import {useLesson,sequence} from '../../../runtime/playback/lesson.ts'
import {pencil} from '../../../domain/course/pencil.ts'
import {paths} from '../../../../content/lessons/paths.ts'
import StoryStage from '../../components/StoryStage.vue'
import type {useLibrary} from '../../../application/creation/library.ts'
import Board from '../../components/Board.vue'
import BaseArt from '../../components/BaseArt.vue'
import Picture from '../../components/Picture.vue'
import Trail from '../../components/Trail.vue'
import Tools from '../../components/Tools.vue'
import Photo from '../../components/Photo.vue'
import Actor from '../../components/Actor.vue'
import type {Role,Pose} from '../../../domain/course/acting.ts'
const props=defineProps<{lib:ReturnType<typeof useLibrary>;sid?:string;studio?:Art}>()
const emit=defineEmits<{leave:['home'|'gallery'];next:[Lesson,Mode,boolean]}>()
const {book,state,edit,transact,blocking,flush}=props.lib
const session=computed(()=>book.value.sessions.find(s=>s.id===props.sid))
const scene=computed(()=>session.value?current(session.value):undefined)
const position=computed(()=>session.value?pos(session.value):undefined)
const mode=computed(()=>session.value?.mode||'tablet')
const paper=computed(()=>mode.value==='paper')
const finale=computed(()=>scene.value?.layout==='finale')
const scratch=computed(()=>scene.value?.layout==='warmup')
const story=computed(()=>scene.value?.layout==='story')
const prep=computed(()=>scene.value?.layout==='prep')
const split=computed(()=>!paper.value&&['split','reference'].includes(scene.value?.layout||''))
const reference=computed(()=>scene.value?.layout==='reference')
const guided=computed(()=>!paper.value?scene.value?.rule:undefined)
const tries=computed(()=>guided.value?session.value?.attempts[guided.value]:undefined)
const last=computed(()=>session.value&&scene.value===packFor(session.value.lesson).scenes.at(-1))
const sub=computed(()=>scene.value?.checkpoint&&!position.value?.part)
const allowInk=computed(()=>!paper.value&&!story.value&&!reference.value&&!finale.value&&!prep.value)
const {progress,status,active:running,play,stop,pause,resume,muted,mute,say,silence,available,index,time,cue,frame}=useLesson()
const theatre=computed(()=>story.value||finale.value)
const demonstrating=ref(false),single=ref(-1),example=ref('')
const active=computed(()=>running.value&&demonstrating.value)
const slip=computed(()=>!paper.value&&scene.value?.layout==='free'&&demonstrating.value&&(active.value||single.value>=0))
const pass=ref('')
const wide=ref(false)
const scale=ref(1),busy=ref(false),erase=ref(false),size=ref(11),color=ref('#283549')
const board=ref<InstanceType<typeof Board>>(),feedback=ref(''),hint=ref(false),modal=ref('')
const warm=shallowRef(newArt(0,'热身'))
const art=computed(()=>scratch.value?warm.value:findArt(book.value,props.studio?.id||session.value?.draft)||props.studio)
const output=computed(()=>findArt(book.value,session.value?.result?.art))
const ops=computed(()=>art.value?.ops||[]),cursor=computed(()=>art.value?.cursor||0)
const toolsOff=computed(()=>busy.value||blocking.value||single.value>=0||active.value||!!modal.value)
const carry=computed(()=>book.value.skills.short&&['H2','S1'].includes(guided.value||'')&&!tries.value)
const p3=computed(()=>scene.value?.id==='3-03'&&!paper.value)
const caption=computed(()=>{
 const s=scene.value;if(!s)return []
 let ids=(paper.value?s.paperCues:s.cues).slice()
 if(s.checkpoint)ids=sub.value?ids.slice(0,ids.indexOf(s.checkpoint)):ids.slice(ids.indexOf(s.checkpoint))
 if(session.value?.entry==='next'&&['2-01','3-01'].includes(s.id))ids[0]=s.id==='2-01'?'B01':'C01'
 if(s.id==='3-08')ids[0]=output.value?'C20':paper.value?'C21':'C22'
 if(s.id==='1-03')ids.push(paper.value?'G03':'G02')
 if(p3.value&&book.value.skills.short)ids.push('CH1')
 return ids
})
const path=computed(()=>{
 if(position.value?.part&&scene.value?.id==='1-P3')return 'smile'
 if(position.value?.part&&scene.value?.id==='2-P1')return 'sides'
 if(example.value)return example.value
 return scene.value?.id==='3-03'?'sideLines':scene.value?.path
})
const under=computed(()=>{
 const all:Record<string,string[]>={'1-P2':['face'],'1-P3':['face','ears'],'2-P2':['rim','sides'],'2-P3':['rim','sides','bottom'],'3-P2':['desk']}
 if(paper.value&&scene.value?.id==='1-05')return ['H1']
 if(position.value?.part&&scene.value?.id==='1-P3')return ['face','ears','eyes']
 if(position.value?.part&&scene.value?.id==='2-P1')return ['rim']
 return all[scene.value?.id||'']||[]
})
const base=computed(()=>prep.value||scratch.value||scene.value?.id==='3-03'?0:session.value?.lesson||art.value?.base||0)
const strokes=computed(()=>paths[path.value||'']||[])
const partial=computed(()=>single.value>=0&&!active.value)
const fraction=computed(()=>partial.value?(single.value+.99999)/strokes.value.length:progress.value)
const tip=computed(()=>strokes.value.length?pencil(strokes.value,fraction.value):null)
const shown=computed(()=>cue.value||lines[caption.value.at(-1)||''])
const speaker=computed<Role>(()=>feedback.value||single.value>=0||!running.value&&!theatre.value?'朵朵':(shown.value?.speaker as Role)||'朵朵')
// The speaker remains identified in the subtitle. Keep a listening partner
// beside the stage instead of showing a duplicate of the animal speaking.
const host=computed<Role>(()=>!theatre.value?speaker.value:scene.value?.id==='3-09'?'糖糖':'朵朵')
const chapter=computed(()=>{
 const s=session.value
 if(!s)return ''
 const lesson=packFor(s.lesson)
 const group=prep.value?lesson.prep:lesson.scenes
 const i=group.findIndex(a=>a.id===scene.value?.id)
 return i<0?'':(i+1)+' / '+group.length
})
const responding=ref(false)
let responseTimer=0
const expression=computed<Pose|undefined>(()=>{
 if(status.value==='paused'||busy.value)return 'rest'
 if(responding.value)return 'glad'
 if(theatre.value&&host.value!==speaker.value&&running.value){
   if(time.value<.32)return 'rest'
   if(['A02','B04','C05','A22','B27'].includes(frame.value?.id||''))return time.value<.72?'listen':'glad'
   return time.value<.7?'special':'rest'
 }
 if(feedback.value)return focus.value?'point':'special'
 if(drawNow.value&&speaker.value==='朵朵')return 'point'
 if(last.value&&!running.value)return 'glad'
 if(!running.value)return 'rest'
 return undefined
})
function respond(){
 if(busy.value||blocking.value||modal.value)return
 clearTimeout(responseTimer)
 responding.value=true
 responseTimer=window.setTimeout(()=>responding.value=false,1300)
 if(!muted.value&&status.value!=='paused'){
   if(theatre.value)say(actionHint.value||'')
   else listen()
 }
}
function seek(id:string){
 const start=caption.value.indexOf(id)
 if(start<0||!theatre.value||blocking.value||busy.value)return
 play(sequence(caption.value,scene.value?.id==='3-03'?path.value:undefined),false,'',start)
}
const movement=computed(()=>{
 const id=path.value||'',i=tip.value?.index||0
 const verbs:Record<string,string[]>={
  H1:['向右拉一小段'],H2:['往右上方走'],S1:['轻轻划一下'],left:['往左拉','向左上方走'],face:['绕一个大圈'],
  ears:['上山，再下山','再画一座小山'],eyes:['左眼睛','右眼睛','小鼻子'],smile:['画个小弯','再添一个弯'],
  sprinkles:['横着画','斜着画','竖着画'],groups:['画一根','靠近一点','隔远一点'],sides:['向右下方','向左下方'],
  desk:['桌面','左边的腿','右边的腿'],gift:['小方块','小山包'],waves:['斜着画'],fins:['往右上方','往右下方'],
  rim:['从左到右'],bottom:['连起来'],icing:['绕过小山包'],friend:['绕一圈'],warm:['走一小段']
 }
 return verbs[id]?.[i]||verbs[id]?.[0]||'跟着笔尖走'
})
const actionHint=computed(()=>{
 if(theatre.value){
   const invite:Record<string,string>={
    '1-01':lines.GT1.text,
    '2-01':lines.GT2.text,
    '3-01':lines.GT3.text,
    '3-02':lines.GT4.text,
    '3-03':p3.value?lines.GT5.text:lines.GT6.text,
    '3-09':lines.GT7.text
   }
   if(invite[scene.value!.id])return invite[scene.value!.id]
   return sub.value?lines.GT8.text:last.value?lines.GT9.text:scene.value?.id==='3-08'?lines.GT10.text:scene.value?.id==='2-02'?lines.GT11.text:lines.GT12.text
 }
 if(paper.value)return reference.value?lines.GT13.text:lines.GT14.text
 return scene.value?.goal||({'1-06':lines.GT15.text,'1-07':lines.GT16.text,'2-05':lines.GT17.text,'2-06':lines.GT18.text,'2-07':lines.GT19.text,'2-08':lines.GT20.text,'3-X':lines.GT21.text,'3-04':lines.GT13.text,'3-05':lines.GT22.text,'3-06':lines.GT23.text,'3-07':lines.GT24.text} as Record<string,string>)[scene.value?.id||'']
})
const bubble=computed(()=>{
 if(status.value==='paused')return '停在这里，点我继续'
 if(feedback.value)return feedback.value
 if(theatre.value)return actionHint.value
 if(single.value>=0)return active.value?movement.value:lines.GT25.text
 if(running.value)return shown.value?.text
 return actionHint.value
})
const manualAllowed=computed(()=>!theatre.value&&strokes.value.length>1)
const retry=computed(()=>!!tries.value?.allow&&!tries.value?.unsure&&!!feedback.value)
const roleCue=computed(()=>frame.value?.id==='B05'?1:frame.value?.id==='B06'?2:index.value)
const drawNow=computed(()=>!!active.value&&frame.value?.from!==frame.value?.to)
const focus=computed(()=>feedback.value&&tries.value?.focus!=='unsure'?tries.value?.focus:undefined)
const visibleTip=computed(()=>tip.value?.phase==='走'?movement.value:tip.value?.phase)
const nextTitle=computed(()=>{
 if(!session.value||scene.value?.finalWork)return '画好了'
 if(last.value)return '回首页'
 if(scene.value?.id==='1-02'&&sub.value)return '看看'
 if(scene.value?.id==='3-02')return '去看看'
 if(scene.value?.id==='3-08')return '讲完啦'
 if(guided.value)return '画好了'
 if(reference.value||scratch.value||p3.value)return '我来画'
 return '下一步'
})

let cooldown=0
function guard(){
 if(busy.value||blocking.value||Date.now()<cooldown)return false
 cooldown=Date.now()+230;return true
}
let noticeTimer=0
function message(id:string){
 clearTimeout(noticeTimer)
 if(!active.value)stop()
 feedback.value=lines[id]?.text||id
 say(feedback.value)
 if(['G08','G19'].includes(id))noticeTimer=window.setTimeout(()=>feedback.value='',4900)
}
function show(ids:string[],draw=false,slow=false,one?:number){
 clearTimeout(noticeTimer)
 feedback.value='';demonstrating.value=draw;single.value=one??-1
 if(draw&&!split.value)board.value?.reset()
 const plan=sequence(ids,draw||scene.value?.id==='3-03'?path.value:undefined,one)
 if(pass.value){plan.unshift(...sequence([pass.value]));pass.value=''}
 const description=one===undefined?'':strokePrompt(one,strokes.value[one])
 play(plan,slow,description)
}
function replay(slow=false){
 if(busy.value||modal.value)return
 example.value=''
 const draw=!!path.value&&!theatre.value&&!reference.value
 if(reference.value&&scene.value?.id==='2-07')show(caption.value,true,slow)
 else show(caption.value,draw,slow)
}
function study(n:number){
 if(busy.value||n<0||n>=strokes.value.length)return
 show(caption.value.slice(0,1),true,true,n)
}
function myTurn(){
 stop();single.value=-1;demonstrating.value=false
 if(tries.value?.feedback)feedback.value=tries.value.feedback==='unsure'?lines.GT26.text:tries.value.count===2?lines.GT27.text:lines[tries.value.feedback]?.text
 if(!reference.value)say(feedback.value||actionHint.value||'')
}
watch(status,(v,old)=>{
 if(v==='idle'&&old==='playing'&&frame.value&&single.value<0&&demonstrating.value){
   if(!paper.value&&guided.value&&!tries.value?.count)say(turnPrompt(actionHint.value!))
   else if(tries.value?.count===2||tries.value?.allow){
     feedback.value=tries.value.count===2?lines.GT27.text:lines.GT28.text
     say(feedback.value)
   }
 }
})
function tapStage(){
 if(scene.value?.id==='1-02')void proceed()
 else if(scene.value?.id==='2-02')show(['B05','B06'])
 else replay()
}
function retryHere(){
 feedback.value='';hint.value=true;erase.value=false
 board.value?.reset();say(actionHint.value||'')
}
function listen(){
 if(muted.value)mute()
 if(status.value==='paused'){resume();return}
 if(single.value>=0&&active.value){study(single.value);return}
 say(theatre.value?shown.value.text:bubble.value||'')
}
function toggle(){mute();if(!muted.value&&status.value!=='paused')listen()}
function reset(){
 wide.value=false
 clearTimeout(responseTimer);responding.value=false
 clearTimeout(noticeTimer);stop();board.value?.reset();hint.value=false;feedback.value='';erase.value=false;modal.value=''
 single.value=-1;demonstrating.value=false;example.value=''
 warm.value=newArt(0,'热身')
 if(!scene.value)return
 const t=tries.value
 if(t?.feedback){message(t.feedback==='unsure'?lines.GT29.text:t.feedback);return}
 const id=scene.value.id
 if(theatre.value||!t&&(prep.value||guided.value||split.value&&!reference.value||scratch.value||paper.value&&scene.value.layout==='large'||['1-06','1-07','2-07'].includes(id)))replay()
 else show(caption.value)
}
watch(modal,v=>{
 if(!v){silence();return}
 stop()
 say(v==='photo'?lines.G09.text:v==='prep'?lines.GT31.text:v==='preview'?lines.GT32.text:session.value?.lesson===3?lines.CH7.text:lines.GT33.text)
})
watch(()=>[scene.value?.id,mode.value,position.value?.part].join('/'),reset,{flush:'post'})
function hide(){if(document.hidden){board.value?.cancel();pause();void flush()}}
onMounted(()=>{reset();document.addEventListener('visibilitychange',hide,true)})
onUnmounted(()=>{clearTimeout(responseTimer);clearTimeout(noticeTimer);document.removeEventListener('visibilitychange',hide,true)})
function update(fn:(s:Session,b:Library)=>void){
 const before=session.value!,id=current(before).id
 return transact(b=>{
  const s=b.sessions.find(x=>x.id===before.id)!
  if(current(s).id!==id||s.finished)throw Error('步骤变更')
  fn(s,b);touch(b,s)
 })
}
function setArt(a:Art){
 if(scratch.value){warm.value=a;return}
 edit(b=>{
   putArt(b,{...a,finished:false})
   if(session.value){
    const s=b.sessions.find(x=>x.id===props.sid)!
    s.draft=a.id
    const tries=guided.value&&s.attempts[guided.value]
    if(tries){tries.unsure=false;tries.feedback='';delete tries.focus}
    touch(b,s)
   }
 })
}
function commit(op:Stroke){
 const s=session.value
 if(!allowInk.value||single.value>=0||active.value||blocking.value||modal.value||(!cursor.value&&op.kind==='erase'))return
 const a=art.value||newArt(s!.lesson,packFor(s!.lesson).artwork,s!.id)
 const history=append(a.ops,a.cursor,{...op,id:uid(),step:scene.value?.id})
 if(running.value)stop()
 feedback.value='';silence()
 setArt({...a,ops:history,cursor:history.length})
 if(scratch.value&&op.kind==='draw'&&op.segments.flat().length===1)message('CH2')
}
function move(by:number){
 if(art.value&&!toolsOff.value){feedback.value='';silence();setArt({...art.value,cursor:cursor.value+by})}
}
async function help(){
 if(!guard()||active.value)return
 const s=scene.value!
 const ok=await update(session=>{
   const p=pos(session);p.helpCount++
   if(guided.value){
    const a=attempt(session,guided.value);a.help=true;a.allow=true
   }
 })
 if(!ok)return
 hint.value=true;example.value=''
 let cue=s.help
 if(s.id==='2-05')example.value='diagonal'
 if(s.id==='3-05'&&position.value!.helpCount>1){cue='CH4';example.value='hide'}
 if(s.id==='3-07')example.value='present'
 if(s.id==='1-07')example.value='dots'
 if(guided.value==='S1'&&book.value.skills.short&&position.value!.helpCount===1)cue='BH5'
 if(paper.value&&s.rule)cue=s.rule==='S1'?'BH11':'AH9'
 show(cue?[cue]:caption.value,true,true)
}
async function decide(action:'submit'|'skip'|'self'){
 let code=''
 if(await update((s,b)=>{code=submit(b,s,action);if(['AH7','AH8','BH7'].includes(code))pass.value=code})){
   await nextTick()
   if(code==='AH5'||code==='BH4'){hint.value=true;show([code],true,true)}
   else if(code&&!['AH7','AH8','BH7'].includes(code)){
     if(tries.value?.focus)board.value?.reset()
     message(code==='unsure'?lines.GT30.text:code)
   }
 }else{pass.value=''
 }
}
async function proceed(action:'submit'|'skip'|'self'='submit',useWarm=false){
 if(!guard()||active.value)return
 if(!session.value||scene.value?.finalWork){
   if(paper.value)modal.value='photo'
   else if(!art.value||!cursor.value||!board.value?.hasInk())modal.value='empty'
   else modal.value='preview'
   return
 }
 if(last.value){await leave('home',true);return}
 if(guided.value){await decide(action);return}
 await update(s=>advance(s,useWarm))
}
async function confirm(kind:Outcome,photo?:string){
 if(blocking.value)return
 if(!session.value){
   if(await transact(b=>putArt(b,{...art.value!,finished:true})))emit('leave','gallery')
   return
 }
 if(await update((s,b)=>result(b,s,kind,photo)))modal.value=''
}
async function leave(dest:'home'|'gallery',end=false){
 if(busy.value||blocking.value)return
 stop()
 if(end){if(!await update(s=>finish(s)))return}
 else if(!await flush())return
 emit('leave',dest)
}
async function another(){
 const s=session.value!
 if(!guard()||!await update(st=>finish(st)))return
 emit('next',s.lesson===3?3:(s.lesson+1) as Lesson,s.mode,s.lesson===3)
}
async function changeMode(withPrep=false){
 if(!await update(s=>switchMode(s,withPrep)))return
 modal.value=''
}
function switchAsk(){
 if(!guard())return
 stop()
 if(!paper.value&&!session.value!.positions.paper&&!story.value)modal.value='prep'
 else void changeMode()
}
</script>
<template>
<header v-show="!wide">
 <button class="round" aria-label="回首页" :disabled="busy||blocking" @click="leave('home',!!last)"><House/></button>
 <div class="heading"><span>{{session?'第 '+session.lesson+' 课':'画室'}}</span>{{scene?.title||'自由创作'}}<small v-if="chapter" class="chapter">{{chapter}}</small></div>
 <div class="head-right">
  <span v-if="session&&!available&&!muted" class="sub-only">仅字幕</span>
  <span class="saved" role="status">{{state}}</span>
  <button class="round" v-if="session" :aria-label="muted?'打开声音':'关闭声音'" @click="toggle"><VolumeX v-if="muted"/><Volume2 v-else/></button>
  <button v-if="session&&!finale" class="round" :disabled="busy||blocking" :aria-label="paper?'切到平板':'切到纸上'" @click="switchAsk"><Tablet v-if="paper"/><FileImage v-else/></button>
 </div>
</header>
<div class="workspace live" :class="{drawing:allowInk,wide,practicing:allowInk&&split&&!active&&!partial}">
 <div class="desk">
  <div class="board-frame" :class="{split:split||slip}">
   <div class="reference" v-if="split||slip" @click="!active&&!running&&message('G08')">
    <svg viewBox="0 0 1000 750" class="sample">
     <BaseArt :base="scene?.id==='3-04'?0:session?.lesson||0"/>
     <Trail :name="path" :fraction="fraction" :playing="active||partial" still/>
    </svg><b>老师示范</b>
   </div>
   <div class="work" :data-scene="scene?.id">
    <StoryStage v-if="theatre" :id="scene!.id" :cue="frame?.id||caption.at(-1)!" :time="frame?time:1" :index="frame?roleCue:caption.length-1" :progress="progress" :output="output" :kind="session?.result?.kind" :paused="status==='paused'" @tap="tapStage" @seek="seek"/>
    <Board v-else ref="board" :ops="ops" :cursor="cursor" :size="size" :color="color" :erase="erase" :guide="false" :demo="false" :progress="0" :help="false" :show-ink="!paper&&!story" :locked="!allowInk||!!modal||blocking||active||single>=0" @busy="busy=$event" @commit="commit" @scaled="scale=$event">
     <template #base><BaseArt :base="base"/></template>
     <template #guide>
      <Trail v-if="!split&&!slip&&(!paper||scene?.layout!=='free'||active||partial)" :name="paper&&scene?.id==='3-04'?undefined:path" :under="under" :fraction="fraction" :playing="active||partial" :guide="!!guided" :boost="hint||!!focus||(tries?.count||0)>1" :focus="focus" :still="paper||prep" :faded="!!tries?.count&&!active&&!hint&&!feedback"/>
      <svg v-if="scene?.id==='3-04'&&frame?.id==='C12'&&running" viewBox="0 0 1000 750"><circle :cx="time<.5?503:728" :cy="time<.5?508:194" r="89" stroke="#ffba54" stroke-width="8" stroke-dasharray="13 12" fill="#ffeb82" fill-opacity=".32"/></svg>
     </template>
    </Board>
    <b v-if="!wide&&!theatre&&(paper||scratch||slip||split&&!allowInk)">{{paper?'纸上跟画':scratch?'热身纸':'我来画'}}</b>
    <button v-if="scale>1&&!theatre" class="mini fit" aria-label="恢复整页" :disabled="busy" @click="board?.reset()"><Scan/>{{Math.round(scale*100)}}%</button>
   </div>
   <div v-if="drawNow&&tip" class="stroke-cue" :class="{left:split||slip}">
    <span v-if="strokes.length>1">{{tip.index+1}} / {{strokes.length}}</span>{{visibleTip}}
   </div>
  </div>
  <div v-if="theatre" class="line-strip">
   <strong>{{speaker}}</strong><span aria-live="polite">{{shown?.text}}</span>
   <div class="beats" aria-hidden="true"><i v-for="(_,i) in caption" :key="i" :class="{lit:roleCue===i}"/></div>
  </div>
  <Tools v-else-if="allowInk" v-model:erase="erase" v-model:color="color" :cursor="cursor" :total="ops.length" :locked="toolsOff" @move="move">
    <button class="expand-sheet" :aria-label="wide?'收起画纸':'放大画纸'" :aria-pressed="wide" :disabled="toolsOff" @click="wide=!wide"><Shrink v-if="wide"/><Expand v-else/><span>{{wide?'返回':'放大'}}</span></button>
  </Tools>
  <div class="directions" v-else>{{shown?.text}}</div>
 </div>
 <aside v-if="session">
  <button class="teacher cast" :aria-label="'和'+host+'打招呼'" @click="respond">
   <Actor :role="host" :cue="frame?.id" :time="time" :pose="expression" :paused="status==='paused'"/>
   <span>{{host==='朵朵'?'朵朵老师':host}}</span>
  </button>
  <button class="bubble" aria-live="polite" :aria-label="status==='paused'?'点我继续':available?'再听一次':'重试播放配音'" @click="listen()">
   <Volume2 v-if="available&&!muted"/>{{bubble}}
  </button>
  <div v-if="theatre" class="strip-controls">
    <button v-if="running" class="action" :aria-label="status==='playing'?'暂停故事':'继续故事'" @click="status==='playing'?pause():resume()"><Pause v-if="status==='playing'"/><Play v-else/></button>
    <button class="action" @click="replay()"><RotateCw/>再看一遍</button>
  </div>
  <template v-if="single>=0">
    <div class="strip-controls">
     <button class="action" aria-label="上一笔" :disabled="single===0" @click="study(single-1)">‹</button>
     <button class="action" @click="study(single)"><RotateCw/>第 {{single+1}} 笔</button>
     <button class="action" aria-label="下一笔" :disabled="single>=strokes.length-1" @click="study(single+1)">›</button>
    </div>
    <button v-if="active" class="action" @click="status==='paused'?resume():pause()">{{status==='playing'?'暂停':'继续'}}</button>
    <button v-else-if="single+1<strokes.length" class="action" @click="study(single+1)">看下一笔</button>
    <button class="action primary" @click="myTurn">我来画</button>
  </template>
  <template v-else-if="active">
    <button class="action" @click="status==='paused'?resume():pause()"><Pause v-if="status==='playing'"/><Play v-else/>{{status==='playing'?'暂停':'继续'}}</button>
    <button class="action" @click="replay(hint)"><RotateCw/>再看一遍</button>
    <button v-if="manualAllowed" class="action" @click="study(0)">一笔一笔看</button>
    <button class="action primary" @click="myTurn">我来画</button>
  </template>
  <template v-else>
   <button v-if="retry" class="action" :disabled="toolsOff" @click="retryHere"><Pencil/>再试一次</button>
   <button v-else-if="path&&!theatre" class="action" :disabled="toolsOff" @click="replay()"><RotateCw/>再看一遍</button>
   <button v-if="manualAllowed&&!reference" class="action" :disabled="toolsOff" @click="study(0)">一笔一笔看</button>
   <button v-if="scene?.help||prep" class="action" :disabled="toolsOff" @click="help"><Lightbulb fill="#ffdf74"/>{{carry?'慢慢看':'帮帮我'}}</button>
   <button class="action" v-if="p3" :disabled="toolsOff" @click="proceed('submit',true)">试一笔</button>
   <button class="action" v-if="tries?.unsure" :disabled="toolsOff" @click="proceed('self')">自己确认</button>
   <button class="action" v-if="tries?.allow&&!tries.unsure" :disabled="toolsOff" @click="proceed('skip')">先往下看</button>
   <button v-if="last" class="action" :disabled="toolsOff" @click="another">{{session.lesson===3?'再画一个结局':'下一课'}}</button>
   <button v-if="last" class="action" :disabled="toolsOff" @click="leave('gallery',true)">我的画廊</button>
   <button class="action primary" :disabled="toolsOff" @click="proceed()"><Check v-if="nextTitle==='画好了'"/><ArrowRight v-else/>{{nextTitle}}</button>
  </template>
 </aside>
 <aside v-else>
  <div class="teacher"><Actor role="朵朵" pose="wave"/><span>朵朵老师</span></div>
  <div class="bubble">选一个笔尖吧</div>
  <button v-for="(n,i) of [6,11,24]" :key="n" class="action brush" :aria-pressed="!erase&&size===n" :disabled="toolsOff" @click="erase=false;size=n"><i :style="{width:n+'px',background:color}"/>{{['细笔','画笔','粗笔'][i]}}</button>
  <button class="action primary" :disabled="toolsOff" @click="proceed()"><Check/>画好了</button>
 </aside>
</div>
<div v-if="modal" class="shade">
 <section role="dialog">
  <button class="dismiss" aria-label="关闭" :disabled="blocking" @click="modal=''"><X/></button>
  <template v-if="modal==='empty'">
    <h2>还想添一笔吗？</h2>
    <button @click="modal=''"><Pencil/>回去画</button>
    <button v-if="session?.lesson===3" @click="confirm('oral')">先讲故事</button>
    <button v-else-if="session" @click="confirm('no_art')">直接看结尾</button>
    <button @click="leave('home')">回首页</button>
  </template>
  <template v-if="modal==='preview'">
   <h2>{{art?.title}}</h2>
   <div class="art"><Picture :art="art"/></div>
   <button class="primary" :disabled="blocking" @click="confirm('drawing')"><Check/>收藏作品</button>
   <button :disabled="blocking" @click="modal=''">接着画</button>
  </template>
  <template v-if="modal==='prep'">
    <h2>纸上有底图了吗？</h2><button @click="changeMode(true)">从白纸开始</button><button @click="changeMode()">从这一步开始</button>
  </template>
  <Photo @tip="id=>say(lines[id].text)" v-if="modal==='photo'" :disabled="blocking" @confirm="src=>confirm(src?'photo':'paper_only',src)"/>
 </section>
</div>
</template>
