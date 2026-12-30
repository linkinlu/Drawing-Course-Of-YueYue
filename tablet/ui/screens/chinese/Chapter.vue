<script setup lang="ts">
import {ref,computed,onMounted} from 'vue'
import {House,ChevronRight,Pause,Play,Lightbulb,RotateCcw,Volume2,BookOpen} from 'lucide-vue-next'
import {prompts,dictate,strokeLine,wordLine,sampleWords,tips,textOf,type Chapter,type Speaker} from '../../../../content/chinese/season'
import {character} from '../../../../content/chinese/strokes'
import type {Clip} from '../../../../content/chinese/river'
import {plan,reviewFor,type RecordBook,titles} from './journey'
import Actor from '../../components/Actor.vue'
import type {Pose} from '../../../domain/course/acting'
import Mountain from './Mountain.vue'
import StageArt from './StageArt.vue'
import {guide,useSpeech} from './speech'
const props=defineProps<{chapter:Chapter;preview:boolean;record:RecordBook}>()
const emit=defineEmits<{leave:[];open:[n:number];save:[record:RecordBook]}>()
const {chapter,preview}=props,n=chapter.n
const data:RecordBook=JSON.parse(JSON.stringify(props.record))
const replay=n<=data.finished
const active=!replay&&!preview
const review=active?reviewFor(chapter,data):chapter.review
const route=plan(chapter,review)
const index=ref(active?Math.min(data.beat,route.length-1):0)
const beat=computed(()=>route[index.value])
const {speaker,caption,progress,playing,paused,blocked,speak,say,repeat,pause,stop}=useSpeech()
const cast:Speaker[]=['米粒','朵朵','糖糖']
const selection=ref<number[]>([]),tries=ref(0),help=ref<string[]>([]),locked=ref(false),done=ref(false)
const message=ref(''),opened=ref(false),firstChoices=ref<number[]>([])
const task=computed(()=>beat.value?.kind==='read'?beat.value:undefined)
const writing=computed(()=>beat.value?.kind==='write'?beat.value:undefined)
const action=computed(()=>beat.value?.kind==='story'?beat.value.action:'')
const progressLabel=computed(()=>writing.value?writing.value.mode==='review'?'听写小信使':writing.value.mode==='trace'?'观察笔顺':'藏起字再写':task.value?task.value.evidence?'找出证据':task.value.answer.length>1?'排一排':'读线索':'听故事')
const pageArt=computed(()=>n===6&&action.value==='lit'?7:n===8&&['stamp','feather'].includes(action.value)?9:n)
function save(){
 if(!active)return
 emit('save',{...data,ink:[...data.ink],answers:[...data.answers]})
}
function enter(){
 const b=beat.value
 selection.value=[];tries.value=0;help.value=[];locked.value=false;message.value='';opened.value=false;firstChoices.value=[]
 if(!b){
  stop();done.value=true
  if(active){
   data.finished=n;data.current=Math.min(12,n+1);data.beat=0;data.review='';save()
  }
  if(n!==12)say(prompts.earned)
  return
 }
 data.beat=index.value;data.review=review;save()
 if(b.kind==='story'){speak(b.cast,advance);return}
 if(b.kind==='read'){
  // Early episodes model the first sentence, never the sentence that supplies the answer.
  if(n<=4&&!b.evidence&&b.text.length>1&&b.answer.length===1&&!b.text[0].includes(b.options[b.answer[0]]))speak([guide(b.text[0]),guide(b.question)])
  else say(b.question)
  return
 }
 if(b.mode==='trace')speak([guide(tips[b.word]),guide(prompts.trace),guide(strokeLine(character(b.word).labels[0]))])
 else speak([...(b.mode==='recall'?[guide(prompts.recall)]:[]),guide(dictate(b.word))])
}
function advance(){
 index.value++
 // Once a character was independently recalled on a later day, a replay can omit tracing.
 const next=beat.value
 if(next?.kind==='write'&&next.mode==='trace'&&!preview&&data.ink.some(r=>r.word===next.word&&r.mode==='review'&&r.matched&&!r.hint))index.value++
 enter()
}
function choose(i:number){
 const b=task.value
 if(!b||paused.value||locked.value||selection.value.includes(i))return
 const j=selection.value.length
 if(firstChoices.value.length===j)firstChoices.value.push(i)
 if(b.answer[j]!==i){tries.value++;message.value='再想想';if(tries.value>=2)hint();else say(prompts.retry);return}
 selection.value.push(i);message.value=''
 if(selection.value.length===b.answer.length)resolve(false)
 else say(prompts.order)
}
function resolve(skipped:boolean){
 const b=task.value
 if(!b||locked.value)return
 locked.value=true;message.value=skipped?'一起看看':'找到啦'
 data.answers.push({episode:n,beat:index.value,choices:[...firstChoices.value],mistakes:tries.value,help:[...help.value],skipped})
 save()
 selection.value=[...b.answer]
 say(b.explain,advance)
}
function hint(){
 if(!task.value||locked.value)return
 opened.value=true;help.value.push('hint');say(task.value.hint)
}
function listen(value:string){
 if(locked.value||paused.value)return
 help.value.push(value);say(value)
}
function part(w:string,line:string){
 const clean=w.replace(/[^一-龥]/g,'')
 if(clean.length>1)listen(clean+'。')
 else if(sampleWords[clean])listen(wordLine(clean))
 else listen(line)
}
function stroke(no:number){
 if(writing.value)say(strokeLine(character(writing.value.word).labels[no]))
}
function cue(c:Clip){
 const w=writing.value
 if(w)say(c==='hint1'?tips[w.word]:c==='hint2'?prompts.first:c==='hint3'?prompts.full:prompts.stroke)
}
function finish(match:boolean,hint:number,ink:string[]){
 const w=writing.value
 if(!w||locked.value)return
 data.ink.push({word:w.word,mode:w.mode,hint,matched:match,ink,episode:n,date:Date.now()});save()
 if(w.mode==='trace')advance()
 else if(match){locked.value=true;say(prompts.success,advance)}
 else say(prompts.uncertain)
}
function skipWrite(){
 const w=writing.value
 if(!w)return
 if(!data.ink.some(x=>x.episode===n&&x.word===w.word&&x.mode===w.mode))data.ink.push({word:w.word,mode:w.mode,hint:3,matched:false,ink:[],episode:n,date:Date.now()})
 save();advance()
}
function pose(who:Speaker):Pose{
 if(who!==speaker.value)return 'listen'
 if(progress.value<.26)return 'special'
 if(progress.value<.67)return who==='朵朵'?'point':'glad'
 return 'rest'
}
function again(){
 if(blocked.value||locked.value||action.value||done.value)repeat()
 else if(task.value)say(task.value.question)
 else if(writing.value)say(writing.value.mode==='trace'?tips[writing.value.word]:dictate(writing.value.word))
}
onMounted(enter)
</script>
<template>
 <div class="hanzi season" :class="{halt:paused}">
  <StageArt :episode="pageArt" :action="action" :line="caption" :progress="progress" :paused="paused"/>
  <div class="skybar">
   <button @click="emit('leave')"><House/>{{preview?'退出预览':'首页'}}</button>
   <div class="stepbar">{{preview?'家长预览':replay?'回看':'第 '+n+' 集'}} · {{done?'线索手册':progressLabel}}
    <div><i v-for="(_,i) in route" :key="i" :class="{lit:i<=index}"/></div>
   </div>
   <div class="soundbar">
   <button v-if="!done||n!==12" aria-label="再听一次" @click="again"><Volume2/></button>
    <button v-if="playing" :aria-label="paused?'继续':'暂停'" @click="pause"><Play v-if="paused"/><Pause v-else/></button>
    <button v-if="action||locked" aria-label="跳过这段" @click="advance"><ChevronRight/></button>
   </div>
  </div>
  <div v-if="done" class="paperpopup conclusion">
   <div class="eyebrow">{{preview?'家长预览 · 不保存':n===12?'第一季 · 故事完结':'第 '+n+' 条线索'}}</div>
   <h2>{{n===12?'礼物到家啦！':chapter.title}}</h2>
   <p>{{chapter.clue}}</p>
   <button v-if="n<12" class="go" @click="emit('open',n+1)">下一集 · {{titles[n]}}<ChevronRight/></button>
   <button class="back" @click="emit('leave')"><BookOpen/>回到绘本</button>
   <button class="back" @click="emit('open',n)"><RotateCcw/>再看一次</button>
  </div>
  <template v-else-if="action">
   <div class="trio small">
    <Actor v-for="friend in cast" :key="friend" :role="friend" :pose="pose(friend)" :paused="paused" :class="{talking:friend===speaker}"/>
   </div>
   <div class="speech"><strong>{{speaker}}</strong><span aria-live="polite">{{caption}}</span></div>
  </template>
  <template v-else-if="task">
   <div :key="index" class="reader" :class="{long:task.text.length>=4,proof:task.evidence}">
    <div class="pages">
     <div class="eyebrow">{{n===12&&task.text[0].startsWith('那天')?'小鸟的信':chapter.title}}</div>
     <template v-for="(line,i) in task.text" :key="i">
      <div v-if="i===3&&n===12&&task.text[0].startsWith('那天')" class="eyebrow">邮递员的附记</div>
      <div class="reading" :class="{chosen:task.evidence&&selection.includes(i),suggest:task.evidence&&opened&&tries>=2&&task.answer[selection.length]===i}">
       <button class="hear" :aria-label="'听第'+(i+1)+'句'" @click="listen(line)"><Volume2/></button>
       <button v-if="task.evidence" class="sentence" @click="choose(i)">{{textOf(line)}}<b v-if="selection.includes(i)">{{selection.indexOf(i)+1}}</b></button>
       <div v-else><button v-for="(word,j) in line.match(/[一-龥]+[^一-龥 ]*/g)||[]" :key="j" class="term" :class="{active:playing&&caption===word+'。'}" @click="part(word,line)">{{word}}</button></div>
      </div>
     </template>
    </div>
    <div class="challenge">
     <div class="tasktitle">{{task.question}}</div>
     <div v-if="!task.evidence" class="answers">
      <div v-for="(option,i) in task.options" :key="i" :class="{chosen:selection.includes(i),suggest:opened&&tries>=2&&task.answer[selection.length]===i}">
       <button class="answer" @click="choose(i)"><b v-if="selection.includes(i)">{{selection.indexOf(i)+1}}</b>{{option}}</button>
       <button class="hear" :aria-label="'听选项'+(i+1)" @click="listen(option.length===1?wordLine(option):option+'。')"><Volume2/></button>
      </div>
     </div>
     <div v-else class="guide-note">点句子，找出依据</div>
     <div class="help">
      <span v-if="!locked&&task.answer.length>1">{{selection.length}} / {{task.answer.length}}</span>
      <button v-if="!locked" @click="hint"><Lightbulb/>提示</button>
      <button v-if="!locked&&(opened||tries>=2)" @click="resolve(true)">一起读<ChevronRight/></button>
      <span v-if="message" aria-live="polite">{{message}}</span>
     </div>
    </div>
   </div>
   <div class="speech short"><Actor role="朵朵" :pose="pose('朵朵')" :paused="paused"/><span>{{caption}}</span></div>
  </template>
  <template v-else-if="writing">
   <div class="writearea">
    <Mountain :key="index" :word="writing.word" :memory="writing.mode!=='trace'" :review="writing.mode==='review'" :locked="locked||paused" @step="stroke" @say="cue" @complete="finish" @skip="skipWrite"/>
   </div>
   <div class="speech short"><Actor role="朵朵" :pose="pose('朵朵')" :paused="paused"/>
    <span>{{writing.mode!=='trace'&&caption.includes(writing.word)?'听读音，自己试着写。点右上角可以再听一次。':caption}}</span>
   </div>
  </template>
  <button v-if="paused" class="curtain" @click="pause"><Play/>继续故事</button>
  <button v-if="blocked" class="blocked" @click="repeat"><Volume2/>点我继续听</button>
 </div>
</template>
<style scoped src="./chinese.css"></style>
<style scoped>
.reader{position:absolute;inset:14% 4% 18%;display:grid;grid-template-columns:1.32fr 1fr;gap:1.8vw;align-items:center}
.pages,.challenge{background:#fffdf1fa;border-radius:28px;padding:clamp(13px,2.6vmin,36px);box-shadow:0 7px 0 #67572d48;max-height:66vh;overflow:auto;border:3px solid #fff9df}
.pages{background:linear-gradient(100deg,#fbebc7 0%,#fffdf2 5%,#fffdf3 100%)}
.pages .eyebrow{font-size:.87em;margin:.36em .5em .7em;border-bottom:2px dashed #ead9b2;padding-bottom:.5em}
.reading{display:flex;align-items:center;gap:.2em;padding:.17em 0;color:#223d4b;line-height:1.55;font:700 clamp(22px,3.9vmin,46px)/1.55 KaiTi,STKaiti,serif;border-radius:14px}
.long .reading{font-size:clamp(19px,3.1vmin,34px)}
.reader .hear,.reader .term,.reader .sentence,.reader .answer{background:none;box-shadow:none;min-width:0;padding:0;border-radius:9px}
.reader .term{display:inline-block;min-height:1.46em;padding:0 .04em}
.reader .term:hover,.reader .term.active{background:#ffe1a1}
.reader .hear{color:#13796e;font-size:19px;width:44px;flex:none;min-height:44px}
.reader .sentence,.reader .answer{flex:1;text-align:left;justify-content:flex-start;padding:0 .28em}
.reader .sentence{display:block}
.reader .sentence:hover{background:#f6e7ad}
.tasktitle{font-size:clamp(18px,2.9vmin,34px);line-height:1.48}
.answers{display:grid;gap:1.4vh;margin:2vh 0}
.answers>div{display:flex;background:#fbe9bb;border-radius:18px;padding:4px 9px;font-size:clamp(19px,3.2vmin,36px);font-family:KaiTi,STKaiti,serif}
.reader .chosen{background:#b5efce;color:#145149}
.reader .suggest{outline:4px solid #e9a02f}
.reader b{display:inline-grid;place-content:center;background:#167866;color:white;border-radius:50%;width:1.5em;height:1.5em;font-size:.72em;margin-right:.3em}
.help{display:flex;align-items:center;flex-wrap:wrap;gap:8px;color:#0c7165;font-size:.9em;margin-top:1.5vh}
.help button{background:#d6efe1;padding:.4em .72em}
.guide-note{color:var(--green);padding-top:1em}
.conclusion p{font-size:1.15em}
@media(max-aspect-ratio:1/1){
 .reader{inset:10% 3% 15%;display:flex;flex-direction:column;justify-content:center;gap:1.7vh}
 .pages,.challenge{width:100%;padding:12px;flex:0 1 auto;min-height:0}
 .answers{grid-template-columns:repeat(2,1fr);gap:6px;margin:8px 0}
 .answers>div{padding:2px;font-size:clamp(16px,3.1vw,24px)}
 .reading,.long .reading{font-size:clamp(17px,3.6vw,29px);padding:0}
 .help{margin-top:6px}.pages .eyebrow{margin:.2em;padding:0}
}
@media(max-height:580px) and (orientation:landscape){.reader{inset:15% 2% 17%;gap:1vw}.pages,.challenge{padding:10px}.reading,.long .reading,.answers>div,.tasktitle{font-size:17px}.answers{gap:4px;margin:4px 0}.answers>div{padding:0}.help{margin-top:4px}}
</style>
