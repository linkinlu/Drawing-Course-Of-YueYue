<script setup lang="ts">
import {computed,ref,watch,onMounted,onUnmounted,nextTick,shallowRef} from 'vue'
import {House,BookOpen,Images,Check,Expand,Shrink,ArrowRight,Scan,Lightbulb,RotateCw,Play,Pause,X,Pencil,Volume2,VolumeX} from 'lucide-vue-next'
import {dreamArt,forDream} from '../../../../content/lessons/dreamArt.ts'
import DreamPicture from '../../components/DreamPicture.vue'
import {ability,methods,reflection,support,type Observation} from '../../../domain/practice/growth.ts'
import SketchIdea from '../../components/SketchIdea.vue'
import {layerKey,voyage} from '../../../../content/lessons/voyage.ts'
import PaintLab from '../../components/PaintLab.vue'
import {originals} from '../../../domain/session/albums.ts'
import VoyageStage from '../../components/VoyageStage.vue'
import {catalog,packFor,type Lesson,type Mode} from '../../../../content/lessons/catalog.ts'
import {dialogue as lines,strokePrompt} from '../../../../content/common/dialogue.ts'
import {narrationDelay,practiceProgress} from '../../../domain/practice/ready.ts'
import {advance,collectPaper,savePaperPhoto,paperScenes,attempt,current,findArt,finish,newArt,pos,putArt,result,touch,uid,type Session,type Art,type Library,type Outcome} from '../../../domain/session/model.ts'
import {append,type Brush,type Stroke} from '../../../domain/drawing/paper.ts'
import {submit} from '../../../domain/practice/evaluate.ts'
import {useLesson,sequence} from '../../../runtime/playback/lesson.ts'
import {pencil} from '../../../domain/course/pencil.ts'
import {paths} from '../../../../content/lessons/paths.ts'
import StoryStage from '../../components/StoryStage.vue'
import type {useLibrary} from '../../../application/creation/library.ts'
import ModePicker from '../../components/ModePicker.vue'
import Photo from '../../components/Photo.vue'
import VoyageCard from '../../components/VoyageCard.vue'
import Board from '../../components/Board.vue'
import BaseArt from '../../components/BaseArt.vue'
import Trail from '../../components/Trail.vue'
import Tools from '../../components/Tools.vue'
import Actor from '../../components/Actor.vue'
import type {Role,Pose} from '../../../domain/course/acting.ts'
const props=defineProps<{lib:ReturnType<typeof useLibrary>;sid?:string;studio?:Art}>()
const emit=defineEmits<{leave:['home'|'gallery'];next:[Lesson,boolean];album:[number];mode:[Mode]}>()
const {book,state,edit,transact,blocking,flush}=props.lib
const session=computed(()=>book.value.sessions.find(s=>s.id===props.sid))
const dream=computed(()=>session.value?.lesson===60&&session.value.dream!==undefined?dreamArt[session.value.dream]:undefined)
const scene=computed(()=>{
 if(!session.value)return
 const step=current(session.value)
 return dream.value?forDream(step,dream.value):step
})
const paper=computed(()=>session.value?.mode==='paper')
const trip=computed(()=>voyage.find(t=>t.lesson===session.value?.lesson))
const previous=computed(()=>{
 const t=trip.value
 if(!t)return []
 if(dream.value){
   const i=dream.value.keys.indexOf(scene.value?.path||'')
   return dream.value.keys.slice(0,Math.max(0,i))
 }
 const k=t.layers.findIndex((_,i)=>scene.value?.path===layerKey(t.key,i))
 return Array.from({length:Math.max(0,k)},(_,i)=>layerKey(t.key,i))
})
const position=computed(()=>session.value?pos(session.value):undefined)
const finale=computed(()=>scene.value?.layout==='finale')
const scratch=computed(()=>scene.value?.layout==='warmup')
const story=computed(()=>scene.value?.layout==='story')
const painting=computed(()=>scene.value?.color)
const split=computed(()=>['split','reference'].includes(scene.value?.layout||''))
const reference=computed(()=>scene.value?.layout==='reference')
const guided=computed(()=>paper.value?undefined:scene.value?.rule)
const tries=computed(()=>guided.value?session.value?.attempts[guided.value]:undefined)
const last=computed(()=>session.value&&scene.value?.id===packFor(session.value.lesson).scenes.at(-1)?.id)
const sub=computed(()=>scene.value?.checkpoint&&!position.value?.part)
// A checkpoint invites a tap before its timed reveal.
// Replaying a character or taking the optional warm-up is never mandatory.
const choosing=computed(()=>story.value&&session.value?.lesson===60&&session.value.dream===undefined)
const continuous=computed(()=>story.value&&!sub.value&&!choosing.value)
const allowInk=computed(()=>!paper.value&&!story.value&&!finale.value)
const {progress,status,active:running,play,stop,pause,resume,muted,mute,say,silence,available,time,cue,frame}=useLesson()
const theatre=computed(()=>story.value||finale.value)
const demonstrating=ref(false),single=ref(-1),example=ref('')
const active=computed(()=>running.value&&demonstrating.value)
// Keep both papers in place until the pointer lifts, even when drawing
// interrupts the demonstration. Changing their size would cancel the stroke.
const holdLayout=ref(false)
const slip=computed(()=>scene.value?.layout==='free'&&(holdLayout.value||demonstrating.value&&(active.value||single.value>=0)))
const pass=ref(''),invited=ref(false)
let quietTimer=0
function suggest(){
 clearTimeout(quietTimer)
 if(!trip.value||!split.value||busy.value||running.value||modal.value||single.value>=0||pending.value||wide.value)return
 quietTimer=window.setTimeout(()=>{
   if(document.hidden||busy.value||running.value||modal.value||single.value>=0||blocking.value||bucket.value||erase.value)return
   if(level.value>=4&&!asked.value){if(!drawn.value)say(lines.ZA9008.text)}
   else if(assist.value)say(lines.UV26.text)
   else if(drawn.value)say(lines.UV24.text)
 },10500)
}
const advised=ref(false)
const wide=ref(false)
const brush=ref<Brush>('ink'),bucket=ref(false),failedSave=ref(false)
const scale=ref(1),busy=ref(false),erase=ref(false),size=ref(11),color=ref('#283549')
const board=ref<InstanceType<typeof Board>>(),feedback=ref(''),hint=ref(false),modal=ref('')
const workName=ref('')
const naming=computed(()=>!!session.value&&!paper.value&&session.value.lesson%10===0&&scene.value?.finalWork)
const warm=shallowRef(newArt(0,'热身'))
const art=computed(()=>scratch.value?warm.value:findArt(book.value,props.studio?.id||session.value?.draft)||props.studio)
const output=computed(()=>findArt(book.value,session.value?.result?.art))
const ops=computed(()=>art.value?.ops||[]),cursor=computed(()=>art.value?.cursor||0)
const drawn=computed(()=>ops.value.slice(0,cursor.value).filter(op=>op.kind==='draw'&&op.step===scene.value?.id).length)
const practice=computed(()=>{
 const step=scene.value
 if(!step)return
 return practiceProgress(step,ops.value.slice(0,cursor.value),paths[step.path||'']||[])
})
const guideStroke=computed(()=>strokes.value[practice.value?.guide??-1])
const lessonSkill=computed(()=>scene.value&&session.value?ability(session.value.lesson,scene.value):'观察')
const level=computed(()=>session.value&&scene.value?support(book.value,session.value,scene.value):1)
const openStudy=computed(()=>!!trip.value&&split.value)
const asked=computed(()=>hint.value||!!position.value?.helpCount)
const seeExample=computed(()=>!openStudy.value||!!dream.value&&paper.value||asked.value||level.value<3||active.value||partial.value||holdLayout.value)
const miniMap=computed(()=>openStudy.value&&!seeExample.value&&level.value===4)
const referencePane=computed(()=>!paper.value&&(slip.value||split.value&&(seeExample.value||miniMap.value)))
const assist=computed(()=>openStudy.value&&!active.value&&!partial.value&&(asked.value||level.value<=2)&&!!guideStroke.value)
const choiceLabel=computed(()=>dream.value?.title||'')
const strategy=computed(()=>scene.value?.finalWork?'自由创作':asked.value?'看示范':methods[level.value])
async function chooseDream(index:number){
 if(!guard()||!choosing.value)return
 stop();await update(s=>{s.dream=index;advance(s)})
}
function markHelp(){
 if(!session.value||!scene.value||theatre.value||blocking.value)return
 if(!position.value?.helpCount)edit(b=>{const s=b.sessions.find(x=>x.id===props.sid)!;pos(s).helpCount++;touch(b,s)})
 hint.value=true
}
function record(s:Session,result:Observation['result']){
 if(s.mode!=='tablet'||!scene.value||theatre.value||scratch.value||reference.value)return
 const observations=s.observations??={}
 observations[scene.value.id]={skill:lessonSkill.value,level:level.value,hint:advised.value||asked.value||!!tries.value?.help,result,at:Date.now()}
}
function inspectMarks(){
 if(!scene.value||!trip.value||!split.value)return
 return reflection(scene.value,ops.value.slice(0,cursor.value))
}
const pending=ref(false)
const rolling=computed(()=>continuous.value&&(running.value||pending.value||blocking.value))
const stepDuration=ref('0ms')
let stepTimer=0
function stay(){
 clearTimeout(stepTimer);pending.value=false
 clearTimeout(quietTimer)
}
function queueNext(delay:number){
 stay()
 if(document.hidden||modal.value||!scene.value||scene.value.finalWork)return
 const id=scene.value.id,part=position.value?.part,at=cursor.value
 stepDuration.value=delay+'ms'
 pending.value=true
 stepTimer=window.setTimeout(()=>{
   pending.value=false
   if(document.hidden||modal.value||blocking.value||busy.value||running.value||
      scene.value?.id!==id||position.value?.part!==part||cursor.value!==at||props.lib.error.value)return
   void proceed()
 },delay)
}
function afterInk(){
 if(busy.value||running.value||modal.value||document.hidden||!scene.value||scene.value.finalWork)return
 const observation=inspectMarks()
 if(practice.value?.ready&&!observation){
   queueNext(guided.value?1500:openStudy.value&&level.value>=4?4800:2600)
   return
 }
 const prompt=observation||practice.value?.prompt
 if(!prompt)return
 // A gentle hint, without recording a failed attempt for an unfinished line.
 clearTimeout(quietTimer)
 quietTimer=window.setTimeout(()=>{
   if(document.hidden||busy.value||running.value||blocking.value||modal.value||pending.value||erase.value)return
   advised.value=true
   if(!openStudy.value||level.value<=2)hint.value=true
   message(prompt)
 },observation?6500:3500)
}
function beginInk(){
 stay()
 if(active.value||single.value>=0){
   holdLayout.value=slip.value||split.value
   single.value=-1;demonstrating.value=false
 }
 stop()
}
function drawing(b:boolean){
 busy.value=b
 if(b)stay()
 else{holdLayout.value=false;suggest()}
}
const toolsOff=computed(()=>busy.value||blocking.value||single.value>=0||active.value||!!modal.value)
const carry=computed(()=>book.value.skills.short&&['H2','S1'].includes(guided.value||'')&&!tries.value)
const p3=computed(()=>!paper.value&&scene.value?.id==='3-03')
const caption=computed(()=>{
 const s=scene.value;if(!s)return []
 let ids=(paper.value?s.paperCues:s.cues).slice()

 if(paper.value&&ids[0]==='VB02')ids=['VB04']
 // These two old recordings ask for a button press before drawing.
 if(s.id==='2-07'||s.id==='3-04')ids=ids.filter(id=>id!=='B21'&&id!=='C10'&&id!=='C11')
 if(s.checkpoint)ids=sub.value?ids.slice(0,ids.indexOf(s.checkpoint)):ids.slice(ids.indexOf(s.checkpoint))
 if(session.value?.entry==='next'&&['2-01','3-01'].includes(s.id))ids[0]=s.id==='2-01'?'B01':'C01'
 if(s.id==='3-08')ids[0]=output.value?'C20':paper.value?'C21':'C22'
 if(paper.value&&story.value&&session.value){
   const scenes=packFor(session.value.lesson).scenes
   if(scenes[scenes.indexOf(s)+1]?.layout!=='story')ids.push('G03')
 }else if(s.id==='1-03')ids.push('G02')
 if(p3.value&&book.value.skills.short)ids.push('CH1')
 return ids
})
const path=computed(()=>{
 if(paper.value&&position.value?.part){
   if(scene.value?.id==='1-P3')return 'smile'
   if(scene.value?.id==='2-P1')return 'sides'
 }
 if(example.value)return example.value
 return scene.value?.id==='3-03'?'sideLines':scene.value?.path
})
// Keep each previous step visible while the child follows on paper.
const paperUnder=computed(()=>{
 const s=session.value,step=scene.value
 if(!s||!step||!paper.value)return []
 if(dream.value)return previous.value
 const rows=paperScenes(packFor(s.lesson))
 const under:string[]=[]
 for(const row of rows){
   if(row===step){
     if(row.path&&position.value?.part)under.push(row.path)
     break
   }
   if(row.layout==='story'||row.layout==='reference'||!row.path)continue
   under.push(row.path)
   if(row.id==='1-P3')under.push('smile')
   if(row.id==='2-P1')under.push('sides')
 }
 return under
})
const base=computed(()=>scratch.value||scene.value?.id==='3-03'?0:session.value?.lesson||art.value?.base||0)
const strokes=computed(()=>paths[path.value||'']||[])
const structure=computed(()=>strokes.value.map(row=>{
 const xs=row.map(p=>p[0]),ys=row.map(p=>p[1])
 const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys),b=Math.max(...ys)
 const a=row[0],z=row.at(-1)!
 // A straight or open gesture keeps its direction. Closed angular shapes
 // use a simple frame instead of giving away the contour.
 const w=r-l,h=b-t
 if(Math.hypot(z[0]-a[0],z[1]-a[1])>Math.max(w,h)*.7)return {line:true,x:a[0],y:a[1],x2:z[0],y2:z[1]}
 return {line:false,x:l,y:t,w,h,round:row.length>14?Math.max(w,h):14}
}))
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
 const group=paper.value?paperScenes(lesson):lesson.scenes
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
 if(!continuous.value)stay()
 clearTimeout(responseTimer)
 responding.value=true
 responseTimer=window.setTimeout(()=>responding.value=false,1300)
 if(!muted.value&&status.value!=='paused'){
   if(running.value||rolling.value)return
   if(theatre.value)say(actionHint.value||'')
   else listen()
 }
}
function seek(id:string){
 const start=caption.value.indexOf(id)
 if(start<0||!theatre.value||blocking.value||busy.value)return
 stay()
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
 if(!session.value)return lines.UV1.text
 if(paper.value&&!theatre.value)return lines.G04.text
 if(painting.value)return lines[caption.value[0]].text
 if(reference.value)return lines[caption.value.at(-1)!].text
 if(continuous.value)return shown.value?.text
 if(trip.value&&!last.value)return lines[caption.value.at(-1)!].text
 if(theatre.value){
   if(sub.value)return lines.GT8.text
   if(scene.value?.id==='3-09')return lines.GT7.text
   return last.value?lines.GT9.text:lines.GT10.text
 }
 return scene.value?.goal||({'1-06':lines.GT15.text,'1-07':lines.GT16.text,'2-05':lines.GT17.text,'2-06':lines.GT18.text,'2-07':lines.GT19.text,'2-08':lines.GT20.text,'3-X':lines.GT21.text,'3-04':lines.GT13.text,'3-05':lines.GT22.text,'3-06':lines.GT23.text,'3-07':lines.GT24.text} as Record<string,string>)[scene.value?.id||'']
})
const bubble=computed(()=>{
 if(status.value==='paused')return '停在这里，点我继续'
 if(feedback.value)return feedback.value
 if(theatre.value)return choosing.value?'选一个梦想':actionHint.value
 if(single.value>=0)return dream.value?shown.value?.text:active.value?movement.value:lines.GT25.text
 if(running.value)return shown.value?.text
 return actionHint.value
})
const manualAllowed=computed(()=>!theatre.value&&strokes.value.length>1)
const retry=computed(()=>!!tries.value?.allow&&!tries.value?.unsure&&!!feedback.value)
const sceneProgress=computed(()=>{
 if(!frame.value)return 1
 const i=caption.value.indexOf(frame.value.id)
 return i<0?0:(i+time.value)/Math.max(1,caption.value.length)
})
const collection=computed(()=>originals(book.value.works))
const memory=computed(()=>collection.value.get((session.value?.lesson||1)-1))
const completeBook=computed(()=>{
 if(!session.value||!output.value||!last.value)return
 const id=Math.floor((session.value.lesson-1)/3)
 if([1,2,3].every(i=>collection.value.has(id*3+i)))return id
})
const roleCue=computed(()=>frame.value?.id==='B05'?1:frame.value?.id==='B06'?2:Math.max(0,caption.value.indexOf(frame.value?.id)))
const drawNow=computed(()=>!!active.value&&frame.value?.from!==frame.value?.to)
const focus=computed(()=>feedback.value&&tries.value?.focus!=='unsure'?tries.value?.focus:undefined)
const visibleTip=computed(()=>tip.value?.phase==='走'?movement.value:tip.value?.phase)
const nextTitle=computed(()=>{
 if(!session.value||scene.value?.finalWork)return failedSave.value?'再试一次':'画好了'
 if(last.value)return '回首页'
 if(scene.value?.id==='1-02'&&sub.value)return '看看'
 if(continuous.value)return '继续'
 if(scene.value?.id==='3-08')return '讲完啦'
 if(guided.value)return '画好了'
 if(reference.value||scratch.value||p3.value)return '下一步'
 return '下一步'
})

let cooldown=0
function guard(){
 stay()
 if(busy.value||blocking.value||Date.now()<cooldown)return false
 cooldown=Date.now()+230;return true
}
let noticeTimer=0
function message(id:string){
 stay()
 clearTimeout(noticeTimer)
 if(!active.value)stop()
 feedback.value=lines[id]?.text||id
 say(feedback.value)
 if(['G08','G19'].includes(id))noticeTimer=window.setTimeout(()=>feedback.value='',4900)
}
function show(ids:string[],draw=false,slow=false,one?:number){
 stay()
 clearTimeout(noticeTimer)
 feedback.value='';demonstrating.value=draw;single.value=one??-1
 if(draw&&!split.value)board.value?.reset()
 const plan=sequence(ids,draw||scene.value?.id==='3-03'?path.value:undefined,one)
 if(guided.value==='H2'&&book.value.skills.slant&&!tries.value&&!slow)plan.unshift(...sequence(['UV17']))
 if(pass.value){plan.unshift(...sequence([pass.value]));pass.value=''}
 const description=one===undefined||dream.value?'':strokePrompt(one,strokes.value[one])
 play(plan,slow,description)
}
function replay(slow=false){
 if(busy.value||modal.value)return
 example.value=''
 const draw=!!path.value&&!theatre.value&&(!reference.value||paper.value)
 if(reference.value&&scene.value?.id==='2-07')show(caption.value,true,slow)
 else show(caption.value,draw,slow)
}
function study(n:number){
 if(busy.value||n<0||n>=strokes.value.length)return
 if(openStudy.value)markHelp()
 show(dream.value?caption.value:caption.value.slice(0,1),true,true,n)
}
function myTurn(){
 stop();single.value=-1;demonstrating.value=false
 if(reference.value){void proceed();return}
 if(tries.value?.feedback)feedback.value=tries.value.feedback==='unsure'?lines.GT26.text:tries.value.count===2?lines.GT27.text:lines[tries.value.feedback]?.text
 if(!reference.value&&!dream.value)say(feedback.value||actionHint.value||'')
 suggest()
}
watch(status,(v,old)=>{
 if(v!=='idle'||old!=='playing'||!frame.value)return
 if(single.value>=0){if(single.value===0)say(lines.UV28.text);return}
 if(completeBook.value!==undefined){say(lines[session.value!.lesson===catalog.length?'VB10':'VB05'].text);return}
 if(last.value&&session.value!.lesson<catalog.length&&output.value){say(lines.UV27.text);return}
 // Only a naturally completed playback reaches here. stop() clears frame.
 // Let the child consider the optional warm-up without requiring a choice.
 if(choosing.value)return
 const delay=scene.value&&narrationDelay(scene.value,position.value?.part??0)
 if(delay!==undefined){queueNext(delay);return}
 if(paper.value&&!theatre.value){
   if(scene.value?.finalWork)say(lines.G04.text)
   return
 }
 if(scene.value?.finalWork){say(lines.UV11.text);return}
 if(painting.value)return
 if(demonstrating.value){
   if(trip.value){say(lines[level.value===3&&!asked.value?'ZA9007':'UV10'].text);suggest();return}
   if(guided.value&&!tries.value?.count)say(actionHint.value!)
   else if(tries.value?.count===2||tries.value?.allow){
     feedback.value=tries.value.count===2?lines.GT27.text:lines.GT28.text
     say(feedback.value)
   }else if(actionHint.value)say(actionHint.value)
 }else if(openStudy.value)suggest()
 else if(!finale.value&&actionHint.value&&!trip.value)say(actionHint.value)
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
 stay()
 if(muted.value)mute()
 if(status.value==='paused'){resume();return}
 if(single.value>=0){study(single.value);return}
 if(dream.value&&openStudy.value){replay();return}
 if(openStudy.value&&!asked.value&&level.value>=4){show(caption.value);return}
 if(running.value){replay(hint.value);return}
 say(theatre.value?shown.value.text:bubble.value||'')
}
function toggle(){mute();if(!muted.value&&status.value!=='paused'&&!(continuous.value&&pending.value))listen()}
function toolTip(id:string){
 clearTimeout(quietTimer)
 if(running.value&&!active.value)stop()
 if(guided.value&&tries.value?.feedback){say(lines[id].text);return}
 message(id)
 noticeTimer=window.setTimeout(()=>feedback.value='',5200)
}
function pickColor(value:string){
 if(blocking.value||busy.value)return
 stay()
 color.value=value;erase.value=false
}
function reset(){
 stay();holdLayout.value=false;invited.value=false
 wide.value=false;bucket.value=false;failedSave.value=false
 clearTimeout(responseTimer);responding.value=false
 clearTimeout(noticeTimer);stop();board.value?.reset();hint.value=false;feedback.value='';erase.value=false;modal.value=''
 single.value=-1;demonstrating.value=false;example.value=''
 warm.value=newArt(0,'热身')
 workName.value='';advised.value=false
 if(!scene.value){say(lines.UV1.text);return}
 if(dream.value&&openStudy.value){replay();return}
 if(openStudy.value&&!asked.value&&level.value>=4){show(caption.value);return}
 if(paper.value){replay();return}
 if(painting.value){
   const {swatches,mode}=painting.value
   if(mode==='wash')brush.value='water'
   const used=ops.value.slice(0,cursor.value).filter(o=>o.step===scene.value?.id&&o.kind!=='erase')
   color.value=used.at(-1)?.color||swatches[0]
   size.value=24
 }
 const t=tries.value
 if(t?.feedback){message(t.feedback==='unsure'?lines.GT29.text:t.feedback);return}
 const id=scene.value.id
 if(drawn.value&&['2-08','3-05'].includes(id))return
 if(theatre.value||!t&&(guided.value||split.value&&!reference.value||scratch.value||['1-06','1-07','2-07'].includes(id)))replay()
 else show(caption.value)
}
watch(modal,v=>{
 if(!v){if(!running.value)silence();return}
 stay();failedSave.value=false
 stop()
 say(session.value?.lesson===3?lines.CH7.text:lines.GT33.text)
})
watch(()=>[scene.value?.id,position.value?.part].join('/'),reset,{flush:'post'})
function hide(){if(document.hidden){board.value?.cancel();stay();pause();void flush()}}
onMounted(()=>{reset();document.addEventListener('visibilitychange',hide,true)})
onUnmounted(()=>{stay();clearTimeout(responseTimer);clearTimeout(noticeTimer);document.removeEventListener('visibilitychange',hide,true)})
function update(fn:(s:Session,b:Library)=>void){
 const before=session.value!,id=current(before).id
 return transact(b=>{
  const s=b.sessions.find(x=>x.id===before.id)!
  if(current(s).id!==id||s.finished)throw Error('步骤变更')
  fn(s,b);touch(b,s)
 })
}
function setArt(a:Art,fromReference=false){
 if(scratch.value){warm.value=a;return}
 edit(b=>{
   putArt(b,{...a,finished:false})
   if(session.value){
    const s=b.sessions.find(x=>x.id===props.sid)!
    if(fromReference)advance(s)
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
 const a=art.value||newArt(s!.lesson,dream.value?.title||packFor(s!.lesson).artwork,s!.id)
 const fromReference=reference.value&&op.kind==='draw'
 const step=fromReference?packFor(s!.lesson).scenes[packFor(s!.lesson).scenes.indexOf(scene.value!)+1]:scene.value
 const history=append(a.ops,a.cursor,{...op,id:uid(),step:step?.id})
 if(running.value)stop()
 feedback.value='';silence()
 setArt({...a,ops:history,cursor:history.length},fromReference)
 if(step&&(op.kind==='draw'||step.color&&op.kind==='fill')&&!step.finalWork){
   // The first stroke can change a reference scene into a drawing scene.
   // Wait until its reset and the pointer release have both finished.
   void nextTick(()=>{
     if(scene.value?.id===step.id&&ops.value[cursor.value-1]?.id===history.at(-1)?.id)afterInk()
   })
 }
 if(scratch.value&&op.kind==='draw'&&op.segments.flat().length===1)message('CH2')
}
function move(by:number){
 stay()
 if(art.value&&!toolsOff.value){
   feedback.value='';silence();setArt({...art.value,cursor:cursor.value+by})
   if(by>0&&ops.value[cursor.value-1]?.kind!=='erase')afterInk()
 }
}
async function help(){
 if(!guard()||active.value)return
 if(painting.value){markHelp();show(caption.value,false,true);return}
 if(scene.value?.finalWork&&trip.value){markHelp();show(dream.value?caption.value:['ZA9021']);return}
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
 show(dream.value?caption.value:cue?[cue]:caption.value,true,true)
}
async function decide(action:'submit'|'skip'|'self'){
 let code=''
 if(await update((s,b)=>{code=submit(b,s,action);if(current(s).id!==scene.value?.id)record(s,action==='skip'?'later':action==='self'?'self':'observed');if(['AH7','AH8','BH7'].includes(code))pass.value=code})){
   await nextTick()
   if(code==='AH5'||code==='BH4'){hint.value=true;show([code],true,true)}
   else if(code&&!['AH7','AH8','BH7'].includes(code)){
     if(tries.value?.focus)board.value?.reset()
     message(code==='unsure'?lines.GT30.text:code)
   }
 }else{pass.value=''
 }
}
async function switchMode(mode:Mode){
 if(blocking.value||busy.value||modal.value||session.value?.result)return
 stay();stop()
 if(await flush())emit('mode',mode)
}
function savePaper(photo:string){
 return update((s,b)=>savePaperPhoto(b,s,photo))
}
async function proceed(action:'submit'|'skip'|'self'='submit',useWarm=false){
 if(!guard()||choosing.value||(active.value&&!paper.value))return
 if(paper.value&&!theatre.value){
   stop();single.value=-1
   if(scene.value?.finalWork)await update((s,b)=>collectPaper(b,s))
   else await update(s=>advance(s))
   return
 }
 if(!session.value||scene.value?.finalWork){
   if(!art.value||!cursor.value||!board.value?.hasInk())modal.value='empty'
   else await confirm('drawing')
   return
 }
 if(last.value){await leave('home',true);return}
 if(guided.value){await decide(action);return}
 if(trip.value&&split.value&&!drawn.value&&!invited.value&&!dream.value){
   invited.value=true;advised.value=true;if(level.value<=2)hint.value=true;message('UV25');return
 }
 await update(s=>{
   record(s,practice.value?.ready&&!inspectMarks()?'observed':drawn.value?'self':'later')
   advance(s,useWarm)
 })
}
async function confirm(kind:Exclude<Outcome,'photo'|'paper_only'>){
 if(blocking.value)return
 if(!session.value){
   if(await transact(b=>putArt(b,{...art.value!,finished:true})))emit('leave','gallery')
   else failedSave.value=true
   return
 }
 if(kind==='drawing')pass.value='G14'
 if(await update((s,b)=>{
   record(s,kind==='drawing'&&drawn.value?'self':'later')
   const draft=findArt(b,s.draft)
   if(kind==='drawing'&&naming.value&&draft&&workName.value.trim())draft.title=workName.value.trim()
   result(b,s,kind)
 }))modal.value=''
 else{pass.value='';failedSave.value=true}
}
async function leave(dest:'home'|'gallery',end=false){
 if(busy.value||blocking.value)return
 stay()
 stop()
 if(end){if(!await update(s=>finish(s)))return}
 else if(!await flush())return
 if(end&&dest==='gallery'&&completeBook.value!==undefined)emit('album',completeBook.value)
 else emit('leave',dest)
}
async function another(alt=false){
 const s=session.value!
 if(!guard()||!await update(st=>finish(st)))return
 emit('next',alt?3:catalog[s.lesson].lesson,alt)
}
</script>
<template>
<header v-show="!wide" @pointerdown.capture="!continuous&&stay()">
 <div class="class-left">
  <button class="round" aria-label="回首页" :disabled="busy||blocking" @click="leave('home',!!last)"><House/></button>
  <ModePicker v-if="session&&!finale" class="compact" :mode="session.mode" :disabled="busy||blocking" @select="switchMode"/>
 </div>
 <div class="heading"><span>{{session?'第 '+session.lesson+' 课':'画室'}}</span>{{scene?.title||'自由创作'}}<small v-if="openStudy&&!wide" class="method">{{choiceLabel||strategy}}</small><small v-if="chapter" class="chapter">{{chapter}}</small></div>
 <div class="head-right">
  <span v-if="session&&!available&&!muted" class="sub-only">仅字幕</span>
  <span v-if="!paper||story" class="saved" role="status">{{state}}</span>
  <button class="round" :aria-label="muted?'打开声音':'关闭声音'" @click="toggle"><VolumeX v-if="muted"/><Volume2 v-else/></button>
  <Photo v-if="paper&&!story" :disabled="blocking||busy" :playing="status==='playing'" :save="savePaper" @pause="stay();pause()" @resume="resume"/>
 </div>
</header>
<div class="workspace live" :class="{drawing:allowInk,wide,practicing:allowInk&&split&&!active&&!partial&&!holdLayout}">
 <div class="desk">
  <div class="board-frame" :class="{split:referencePane}">
   <PaintLab v-if="painting&&!wide" :task="painting" :fraction="running?time:1" :locked="toolsOff" :color="color" @pick="pickColor"/>
   <div class="reference" v-if="referencePane" @click="!active&&!running&&(miniMap?help():message('G08'))">
    <svg v-if="miniMap" class="sample" viewBox="0 0 1000 750"><g fill="#5baf9933" stroke="#1c8679" stroke-width="9" stroke-dasharray="16 15"><template v-for="(shape,i) in structure" :key="i">
      <line v-if="shape.line" :x1="shape.x" :y1="shape.y" :x2="shape.x2" :y2="shape.y2"/>
      <rect v-else :x="shape.x" :y="shape.y" :width="shape.w" :height="shape.h" :rx="shape.round"/>
     </template></g></svg>
    <svg v-else viewBox="0 0 1000 750" class="sample">
     <BaseArt :base="scene?.id==='3-04'?0:session?.lesson||0"/>
     <Trail :under="previous" :name="path" :fraction="fraction" :playing="active||partial" still/>
    </svg><b>{{miniMap?'看看位置':choiceLabel||'老师示范'}}</b>
   </div>
   <div class="work" :data-scene="scene?.id">
    <SketchIdea v-if="choosing" pick topic="未来的我" skill="想象" :disabled="blocking" @choose="chooseDream"/>
    <VoyageStage v-else-if="theatre&&trip" :dream="dream" :lesson="trip.lesson" :progress="sceneProgress" :previous="memory" :role="speaker" :time="frame?time:1" :output="output" :finished="finale" :paused="status==='paused'" @click="replay()"/>
    <StoryStage v-else-if="theatre" :id="scene!.id" :cue="frame?.id||caption.at(-1)!" :time="frame?time:1" :index="frame?roleCue:caption.length-1" :progress="progress" :output="output" :kind="session?.result?.kind" :paused="status==='paused'" @tap="tapStage" @seek="seek"/>
    <template v-else-if="paper">
     <SketchIdea v-if="openStudy&&!seeExample" :skill="lessonSkill" :topic="scene!.title" :paused="status==='paused'"/>
     <DreamPicture v-else-if="dream&&!path" :art="dream"/>
     <VoyageCard v-else-if="trip&&!path" :lesson="trip.lesson"/>
     <svg v-else viewBox="0 0 1000 750" class="paper-example" aria-label="纸上跟画示范">
      <Trail :under="paperUnder" :name="path" :fraction="fraction" :playing="active||partial" still/>
     </svg>
    </template>
    <Board v-else ref="board" :brush="brush" :fill="bucket&&!guided&&!scratch" @tip="toolTip" :ops="ops" :cursor="cursor" :size="size" :color="color" :erase="erase" :guide="false" :demo="false" :progress="0" :help="false" show-ink :locked="!allowInk||!!modal||blocking" @input="beginInk" @busy="drawing" @commit="commit" @scaled="scale=$event">
     <template #base><BaseArt :base="base"/></template>
     <template #guide>
      <svg v-if="assist&&guideStroke" viewBox="0 0 1000 750" fill="none" opacity=".5">
       <polyline v-if="level===1||asked" :points="guideStroke.map(p=>p.join(',')).join(' ')" stroke="#0a9b95" stroke-width="6" stroke-linecap="round" stroke-dasharray="6 15"/>
       <circle :cx="guideStroke[0][0]" :cy="guideStroke[0][1]" r="16" fill="#0a9b95"/>
      </svg>
      <Trail v-if="!split&&!slip" :name="path" :fraction="fraction" :playing="active||partial" :guide="!!guided" :boost="hint||!!focus||(tries?.count||0)>1" :focus="focus" :faded="!!tries?.count&&!active&&!hint&&!feedback"/>
      <svg v-if="scene?.id==='3-04'&&frame?.id==='C12'&&running" viewBox="0 0 1000 750"><circle :cx="time<.5?503:728" :cy="time<.5?508:194" r="89" stroke="#ffba54" stroke-width="8" stroke-dasharray="13 12" fill="#ffeb82" fill-opacity=".32"/></svg>
     </template>
    </Board>
    <b v-if="!paper&&!wide&&!theatre&&(scratch||slip||split&&active)">{{scratch?'热身纸':'直接画'}}</b>
    <span v-if="wide&&feedback" class="ink-notice" role="status">{{feedback}}</span>
    <button v-if="wide&&pending" class="mini wide-step hold-step" @click="stay"><Pause/>再画一会</button>
    <button v-else-if="wide&&(scene?.finalWork||!session)" class="mini wide-step primary" :disabled="toolsOff" @click="proceed()"><Check/>画好了</button>
    <button v-if="scale>1&&!theatre" class="mini fit" aria-label="恢复整页" :disabled="busy" @click="board?.reset()"><Scan/>{{Math.round(scale*100)}}%</button>
   </div>
   <div v-if="drawNow&&tip" class="stroke-cue" :class="{left:!paper&&(split||slip)}">
    <span v-if="strokes.length>1">{{tip.index+1}} / {{strokes.length}}</span>{{visibleTip}}
   </div>
  </div>
  <div v-if="theatre" class="line-strip">
   <strong>{{speaker}}</strong><span aria-live="polite">{{shown?.text}}</span>
   <div class="beats" aria-hidden="true"><i v-for="(_,i) in caption" :key="i" :class="{lit:roleCue===i}"/></div>
  </div>
  <Tools v-else-if="allowInk" v-model:brush="brush" v-model:size="size" v-model:fill="bucket" :can-fill="!guided&&!scratch&&!reference" @tip="toolTip" @interact="stay" v-model:erase="erase" v-model:color="color" :cursor="cursor" :total="ops.length" :locked="toolsOff" @move="move">
    <button class="expand-sheet" :aria-label="wide?'收起画纸':'放大画纸'" :aria-pressed="wide" :disabled="toolsOff" @click="wide=!wide"><Shrink v-if="wide"/><Expand v-else/><span>{{wide?'返回':'放大'}}</span></button>
  </Tools>
  <div class="directions" v-else>{{running?shown?.text:'在纸上画，画好后点黄色的对勾'}}</div>
 </div>
 <aside v-if="session">
  <button class="teacher cast" :aria-label="'和'+host+'打招呼'" @click="respond">
   <Actor :role="host" :cue="frame?.id" :time="time" :pose="expression" :paused="status==='paused'"/>
   <span>{{host==='朵朵'?'朵朵老师':host}}</span>
  </button>
  <button v-if="rolling" class="bubble" :disabled="blocking" @click="pending?stay():status==='paused'?resume():pause()">
   <Play v-if="status==='paused'"/><Pause v-else/>{{status==='paused'?'继续故事':'暂停故事'}}
  </button>
  <button v-else-if="pending" class="bubble hold-step" aria-live="polite" @click="stay"><Pause/>{{sub?'再想一想':reference?'再看一会':'再画一会'}}</button>
  <button v-else class="bubble" aria-live="polite" :aria-label="status==='paused'?'点我继续':available?'再听一次':'重试播放配音'" @click="listen()">
   <Volume2 v-if="available&&!muted"/>{{bubble}}
  </button>
  <div v-if="theatre" class="strip-controls">
    <button v-if="running&&!rolling" class="action" :aria-label="status==='playing'?'暂停故事':'继续故事'" @click="status==='playing'?pause():resume()"><Pause v-if="status==='playing'"/><Play v-else/></button>
    <button class="action" :disabled="blocking" @click="replay()"><RotateCw/>再看一遍</button>
    <button v-if="rolling" class="action" aria-label="跳过这一段" :disabled="blocking" @click="proceed()"><ArrowRight/></button>
  </div>
  <template v-if="paper&&!theatre">
    <button v-if="running" class="action" @click="status==='paused'?resume():pause()"><Pause v-if="status==='playing'"/><Play v-else/>{{status==='playing'?'暂停':'继续'}}</button>
    <button class="action" :disabled="blocking" @click="markHelp();replay(true)"><RotateCw/>慢慢看</button>
    <div v-if="single>=0" class="strip-controls">
     <button class="action" aria-label="上一笔" :disabled="!single" @click="study(single-1)">‹</button>
     <button class="action" @click="study(single)">第 {{single+1}} 笔</button>
     <button class="action" aria-label="下一笔" :disabled="single+1>=strokes.length" @click="study(single+1)">›</button>
    </div>
    <button v-else-if="manualAllowed&&(session.lesson!==60||seeExample)" class="action" @click="study(0)"><Pencil/>一笔一笔看</button>
    <button class="action primary" :disabled="blocking" @click="proceed()"><Check/>画好了</button>
  </template>
  <template v-else-if="single>=0">
    <div class="strip-controls">
     <button class="action" aria-label="上一笔" :disabled="single===0" @click="study(single-1)">‹</button>
     <button class="action" @click="study(single)"><RotateCw/>第 {{single+1}} 笔</button>
     <button class="action" aria-label="下一笔" :disabled="single>=strokes.length-1" @click="study(single+1)">›</button>
    </div>
    <button v-if="active" class="action" @click="status==='paused'?resume():pause()">{{status==='playing'?'暂停':'继续'}}</button>
    <button v-else-if="single+1<strokes.length" class="action" @click="study(single+1)">看下一笔</button>
    <button class="action primary" @click="myTurn"><Pencil/>我来画</button>
  </template>
  <template v-else-if="active">
    <button class="action" @click="status==='paused'?resume():pause()"><Pause v-if="status==='playing'"/><Play v-else/>{{status==='playing'?'暂停':'继续'}}</button>
    <button class="action" @click="replay(hint)"><RotateCw/>再看一遍</button>
    <button v-if="manualAllowed" class="action" @click="study(0)"><Pencil/>一笔一笔看</button>
    <button class="action primary" @click="myTurn"><Pencil/>我来画</button>
  </template>
  <template v-else>
   <input v-if="naming" v-model="workName" class="work-name" aria-label="给画起名字" maxlength="20" placeholder="给画起名（选填）" @keydown.enter="($event.target as HTMLInputElement).blur()"/>
   <button v-if="retry" class="action" :disabled="toolsOff" @click="retryHere"><Pencil/>再试一次</button>
   <button v-else-if="(path||painting)&&!theatre&&(!openStudy||seeExample)" class="action" :disabled="toolsOff" @click="markHelp();replay()"><RotateCw/>再看一遍</button>
   <button v-if="manualAllowed&&!reference" class="action" :disabled="toolsOff" @click="study(0)"><Pencil/>一笔一笔看</button>
   <button v-if="scene?.help" class="action" :disabled="toolsOff" @click="help"><Lightbulb fill="#ffdf74"/>{{carry?'慢慢看':dream&&split?'看示范':'帮帮我'}}</button>
   <button class="action" v-if="p3" :disabled="toolsOff" @click="proceed('submit',true)">试一笔</button>
   <button class="action" v-if="tries?.unsure" :disabled="toolsOff" @click="proceed('self')">自己确认</button>
   <button class="action" v-if="tries?.allow&&!tries.unsure" :disabled="toolsOff" @click="proceed('skip')">先往下看</button>
   <button v-if="last&&session.lesson===3" class="action" :disabled="toolsOff" @click="another(true)">再画一个结局</button>
   <button v-if="last&&session.lesson<catalog.length" class="action" :disabled="toolsOff" @click="another()"><ArrowRight/>下一课</button>
   <button v-if="last" class="action" :disabled="toolsOff" @click="leave('gallery',true)"><template v-if="completeBook!==undefined"><BookOpen/>翻开绘本</template><template v-else><Images/>我的画廊</template></button>
   <button v-if="!rolling&&!choosing" class="action primary" :disabled="toolsOff" @click="proceed()"><Check v-if="nextTitle==='画好了'"/><House v-else-if="last"/><ArrowRight v-else/>{{nextTitle}}</button>
  </template>
 </aside>
 <aside v-else>
  <div class="teacher"><Actor role="朵朵" pose="wave"/><span>朵朵老师</span></div>
  <button class="bubble" @click="listen()"><Volume2/>{{feedback||lines.UV1.text}}</button>
  <button v-for="(n,i) of [6,11,24]" :key="n" class="action brush" :aria-pressed="!erase&&!bucket&&size===n" :disabled="toolsOff" @click="erase=false;bucket=false;size=n"><i :style="{width:n+'px',background:color}"/>{{['细笔','画笔','粗笔'][i]}}</button>
  <button class="action primary" :disabled="toolsOff" @click="proceed()"><Check/>{{failedSave?'再试一次':'画好了'}}</button>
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
 </section>
</div>
</template>
<style scoped>
.work-name{width:100%;border:2px solid #64baab;background:#fffdf7;padding:.68em .4em;border-radius:16px;text-align:center;font-size:clamp(13px,1.3vw,20px);color:#175858;box-sizing:border-box}
.method{font-size:.62em;color:#126e63;background:#d9f4e5;border-radius:20px;padding:.36em .65em;white-space:nowrap}
.live aside{overflow:auto}
@media(max-width:700px){.method{display:none}}
.class-left{display:flex;gap:1vw;align-items:center}
.paper-example{display:block;width:100%;height:100%;max-width:100%}
@media(max-width:700px){.heading .chapter,.head-right .sub-only{display:none}.heading{min-width:0;overflow:hidden;white-space:nowrap;font-size:clamp(12px,2.8vw,17px);padding:.35em}.heading span{flex:none}}
.live .hold-step{position:relative;overflow:hidden;color:#11695d;background:#e4fff0}
.live .wide-step{position:absolute;top:auto;right:10px;bottom:10px;z-index:2;min-height:44px;padding:0 16px;border-radius:24px}
.hold-step::after{content:"";position:absolute;inset:auto 0 0;height:5px;background:#28b698;transform-origin:left;animation:passing v-bind('stepDuration') linear forwards}
@keyframes passing{from{transform:scaleX(0)}to{transform:scaleX(1)}}
</style>
